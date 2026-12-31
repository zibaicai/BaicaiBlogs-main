# 云服务器使用手册

> 适用范围：本项目新服务器初始化、生产部署、日常运维、安全加固、备份恢复和事件响应。
> 目标系统：Ubuntu 24.04 LTS（其他版本按实际调整）。
> 本文使用占位符：
>
> ```text
> <SERVER_IP>      ECS 公网 IP
> <DOMAIN>         站点域名
> <BUCKET>         OSS bucket
> <ACCOUNT_ID>     阿里云账号 ID
> <DB_PASSWORD>    数据库密码，禁止写在命令行历史
> ```

---

## 0. 使用原则

新服务器不是“把旧服务器复制一遍”。

必须做到：

```text
代码从 Git 重新构建
密钥全部重新生成
数据库从可信备份恢复
上传文件单独校验
不复制旧服务器的环境变量
不复制旧服务器的 AccessKey
不复制可疑二进制和未审计脚本
```

如果旧服务器曾经被 root 入侵：

```text
不克隆整盘
不复制 /etc/baicai/backend.env
不复制旧 AccessKey
不复制旧 JAR 中的密钥
只从 Git 取代码，从可信备份取数据
```

### 五条红线

```text
1. 不创建 root AccessKey
2. 不把 AccessKey、JWT_SECRET、数据库密码写进 Git、聊天、截图或日志
3. 不向公网开放 3001 / 8080 / 3306 / 33060
4. 不共享 root SSH 私钥
5. 不用 PowerUserAccess、AdministratorAccess 给应用服务
```

---

## 1. 目标拓扑

```text
<DOMAIN>
  └─ Nginx :443
      ├─ /            → C 端 Next.js 127.0.0.1:3001
      └─ /api/        → Spring Boot 127.0.0.1:8080

admin.<DOMAIN>
  └─ Nginx :443
      ├─ /            → /var/www/admin（Vite 静态 SPA）
      └─ /api/        → Spring Boot 127.0.0.1:8080

MySQL
  127.0.0.1:3306，仅本机

OSS
  公网资源 bucket + 私有归档 bucket

systemd
  baicai-public    Next.js C 端
  baicai-backend   Spring Boot
  nginx
  mysql
  ssh
  fail2ban / auditd / 监控 agent
```

对外端口只允许：

```text
22/tcp   SSH，尽量限制管理 IP
80/tcp   HTTP，重定向 HTTPS
443/tcp  HTTPS
```

禁止公网：

```text
3000
3001
3002
8080
8082
3306
33060
6379
9000
```

---

## 2. 云账号准备（先做）

### 2.1 主账号安全

```text
1. 主账号开启 MFA
2. 修改主账号密码
3. 检查主账号登录日志
4. 不创建 root AccessKey
5. 不把 root AccessKey 给 CLI、脚本、服务器
6. 检查 RAM 用户、角色、AccessKey
```

如果发现 root AccessKey：

```text
先禁用，查 ActionTrail
确认没有业务使用后删除
不创建新的 root AccessKey
```

### 2.2 RAM 架构

推荐：

```text
人：
  会计/管理员用独立 RAM 用户，开 MFA

程序：
  每个应用独立 RAM 用户或 ECS 实例 RAM 角色
```

应用最小权限示例：

```json
{
  "Version": "1",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "oss:GetObject",
        "oss:GetObjectAcl",
        "oss:GetObjectMeta",
        "oss:PutObject",
        "oss:PutObjectAcl",
        "oss:DeleteObject",
        "oss:ListObjects",
        "oss:ListParts",
        "oss:AbortMultipartUpload"
      ],
      "Resource": [
        "acs:oss:*:<ACCOUNT_ID>:<BUCKET>",
        "acs:oss:*:<ACCOUNT_ID>:<BUCKET>/*"
      ]
    }
  ]
}
```

禁止：

```text
AdministratorAccess
PowerUserAccess
AliyunOSSFullAccess
AliyunECSFullAccess
AliyunRAMFullAccess
```

如果程序运行在 ECS 上，优先使用 **ECS 实例 RAM 角色**：

```text
ECS → 实例 → RAM 角色 → 绑定最小权限角色
```

这样不需要在服务器保存长期 AccessKey。

### 2.3 ActionTrail

新账号上线前开启：

```text
操作审计 ActionTrail
→ 创建跟踪
→ 记录所有地域
→ 投递到专用 OSS bucket
→ 保留长期日志
→ 开启 OSS 访问日志
```

至少确认：

```text
AccessKey 使用
RAM 修改
ECS 创建/删除
安全组修改
OSS 策略修改
DNS 修改
短信发送
```

### 2.4 安全组

云控制台安全组只允许：

```text
22  仅管理 IP / 跳板机
80  公网
443 公网
```

如果使用 Workbench / 云助手，优先通过控制台操作，减少 SSH 暴露。

### 2.5 ECS 快照

正式上线前：

```text
创建系统盘快照
命名：before-production-YYYYMMDD
```

每次升级、改 Nginx、改 systemd、升级依赖前先快照。

### 2.6 计费和资源

定期检查：

```text
ECS 实例
云盘
快照
弹性公网 IP
OSS 存储量
短信
函数计算 / ECI
账单
```

防止长期 AccessKey 被用于创建未知资源。

---

## 3. 新服务器初始化

### 3.1 首次登录

优先使用阿里云 Workbench / VNC，不要一上来就开放密码 SSH。

登录后确认：

```bash
whoami
hostnamectl
df -h
free -m
ip a
```

### 3.2 基础更新

```bash
apt update
apt full-upgrade -y
```

注意：

```text
needrestart 可能重启 sshd / 数据库 / Java
如果只有单一 SSH 通道，先确认有 Workbench / VNC
不要在不可恢复的远程操作中运行可能中断 SSH 的更新
```

检查：

```bash
systemctl restart ssh
sshd -T | grep -E 'passwordauthentication|permitrootlogin|pubkeyauthentication'
```

### 3.3 时区、时间同步

```bash
timedatectl set-timezone Asia/Shanghai
timedatectl
systemctl enable --now chrony
```

### 3.4 内存和 Swap

2GB 内存的实例建议至少 2GB Swap。

```bash
swapon --show
free -m
```

Java 内存必须限制：

```text
-Xms256m
-Xmx768m
-XX:MaxMetaspaceSize=256m
-XX:+ExitOnOutOfMemoryError
```

监控 OOM 和磁盘写满。

### 3.5 安装基础软件

按项目实际安装：

```bash
apt install -y \
  curl ca-certificates git nginx mysql-server \
  openjdk-17-jre-headless fail2ban ufw auditd \
  chrony unattended-upgrades jq
```

Node.js、pnpm、Maven 只在构建机需要，生产机尽量只保留运行所需版本。

### 3.6 安装包注意

```bash
apt list --upgradable
systemctl --failed
df -h
```

不要在只有一条 SSH 连接时安装可能触发 `needrestart` 重启 `sshd` 的包。

---

## 4. 账号、SSH 和权限

### 4.1 账户规划

```text
root                仅 Console / 故障处理，不共享私钥
baicai-deploy       部署用户，无 sudo 或仅有受控 sudo
baicai-backend      后端运行用户
baicaiweb           C 端运行用户
www-data            Nginx / 静态文件
mysql               MySQL
```

应用用户不得登录 shell：

```bash
useradd --system --home /opt/... --shell /usr/sbin/nologin baicai-backend
useradd --system --home /opt/... --shell /usr/sbin/nologin baicaiweb
```

### 4.2 SSH 必须使用密钥

`/etc/ssh/sshd_config.d/10-hardening.conf`：

```text
PermitRootLogin prohibit-password
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
AllowAgentForwarding no
X11Forwarding no
```

检查：

```bash
sshd -t
systemctl reload ssh
```

不要：

```text
重新开启 PasswordAuthentication
把 root 密码登录恢复
把部署私钥复制到 root authorized_keys
把 root 私钥发给其他会话
```

### 4.3 SSH 用户和密钥

部署用户：

```bash
useradd -m -s /bin/bash baicai-deploy
install -d -m 700 -o baicai-deploy -g baicai-deploy /home/baicai-deploy/.ssh
# 只把公钥写入 authorized_keys
chmod 600 /home/baicai-deploy/.ssh/authorized_keys
chmod 700 /home/baicai-deploy/.ssh
```

服务器上禁止：

```text
root 私钥放在项目目录
私钥提交到 Git
多个会话共享 root 私钥
```

### 4.4 sudo

如果部署脚本必须改 `/opt`、重启服务，不要让部署用户拥有：

```text
ALL=(ALL) NOPASSWD: ALL
```

推荐：

```text
/usr/local/sbin/deploy-* 脚本由 root 所有
部署用户只允许 sudo 执行该脚本
```

---

## 5. 目录与权限

```text
/opt/BaicaiBlogs-main/                 构建源码（可选）
/opt/baicai-public/releases/<ts>/       C 端 release
/opt/baicai-public/current             软链
/opt/my-blog-backend-1.0.0.jar          后端 JAR
/var/www/admin/                        管理端静态产物
/etc/baicai/backend.env                 生产密钥，600
/etc/systemd/system/                    unit
/etc/nginx/sites-available/             Nginx 配置
/root/backup/                           手工备份，700
```

权限：

```text
backend.env           600 root:root
后端 JAR              640 root:baicai-backend
C 端 release          baicaiweb:baicaiweb
管理端静态目录          www-data:www-data
备份目录               700，备份文件 600
release 历史目录       只读，禁止随意删除
```

不要把备份放在：

```text
/var/www
/opt/baicai-public/current
Git 仓库
```

---

## 6. 密钥与配置

### 6.1 生产环境文件

```text
/etc/baicai/backend.env
```

示例字段：

```text
DB_URL
DB_USERNAME
DB_PASSWORD
JWT_SECRET
OSS_ENDPOINT
OSS_ACCESS_KEY_ID
OSS_ACCESS_KEY_SECRET
OSS_BUCKET
OSS_PUBLIC_URL_PREFIX
OSS_ARCHIVE_BUCKET
OSS_ARCHIVE_DIR
TURNSTILE_SITE_KEY
TURNSTILE_SECRET
```

规则：

```text
文件 600
不打印
不提交 Git
不写入 Release 产物
不发送到聊天
不写入系统日志
不在 shell 历史中留下明文
```

生成 JWT secret：

```bash
openssl rand -base64 48
```

登录系统只读取环境变量：

```text
JWT_SECRET
```

不得在 `application.yml`、`application-prod.yml` 中写真实值。

### 6.2 密钥轮换

任何曾经出现在以下位置的 Secret 都视为已泄露：

```text
Git 历史
截图
聊天
日志
构建产物
旧服务器
公开仓库
```

处理方式：

```text
轮换
不是只删除文件
不是只清理 Git 历史
```

轮换后必须重启相关服务并验证。

---

## 7. MySQL

### 7.1 安装和监听

```bash
apt install -y mysql-server
```

要求：

```text
bind-address = 127.0.0.1
3306 不监听公网
33060 不监听公网
```

检查：

```bash
ss -tlnp | grep -E '3306|33060'
```

### 7.2 应用账号

创建数据库和应用账号：

```sql
CREATE DATABASE blogs CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'baicai_app'@'localhost'
IDENTIFIED BY '<强随机密码>';

GRANT SELECT, INSERT, UPDATE, DELETE
ON blogs.* TO 'baicai_app'@'localhost';

FLUSH PRIVILEGES;
```

应用不得使用 MySQL root。

### 7.3 JPA

生产：

```text
spring.jpa.hibernate.ddl-auto=validate
```

DDL 由 DBA/运维单独执行。

禁止在生产使用：

```text
ddl-auto=update
ddl-auto=create
ddl-auto=create-drop
```

### 7.4 备份

每日备份至少保留 14 天：

```bash
mysqldump --single-transaction --routines --triggers \
  --defaults-extra-file=/root/.my.cnf \
  blogs | gzip > /root/backup/mysql-$(date +%Y%m%d-%H%M).sql.gz
```

要求：

```text
备份文件 600
每日至少一份
关键发布前额外备份
定期异地/OSS 私有 bucket 保存
定期做恢复演练
```

不要把密码放进命令行历史。

---

## 8. OSS

### 8.1 Bucket 规划

```text
公开资源 bucket：
  封面、头像、文章图片、公开相册

私有资源 bucket：
  内部存档、私有相册、原始快照
  ACL private
  禁止 public-read
```

禁止把内部存档放到公开 bucket。

### 8.2 CORS

允许：

```text
https://<DOMAIN>
https://admin.<DOMAIN>
```

方法：

```text
GET, PUT, HEAD, POST
```

允许 Headers：

```text
*
```

Expose Headers：

```text
ETag
x-oss-request-id
```

预签名 URL 必须使用 HTTPS，避免混合内容。

### 8.3 访问密钥

使用 RAM 用户或 ECS 实例角色。

禁止：

```text
root AccessKey
在服务器上保存主账号 AK
把 OSS Key 给其他应用共用
给 PowerUserAccess
```

### 8.4 日志

上线前开启：

```text
OSS 访问日志
ActionTrail 数据事件（需要时）
```

否则出现异常读取时无法回溯。

---

## 9. Nginx 与 HTTPS

### 9.1 配置边界

```text
www:
  /api/      → 127.0.0.1:8080
  /_next/    → 127.0.0.1:3001
  /          → 127.0.0.1:3001

admin:
  /api/      → 127.0.0.1:8080
  /          → /var/www/admin + SPA fallback
```

管理端 SPA 必须有：

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

不要用仓库里的示例整文件覆盖生产配置：

```text
生产配置可能包含 SSL / ACME / 其他站点 include
只做最小修改
```

### 9.2 修改前

```bash
cp -a /etc/nginx/sites-available/<site> /root/backup/<site>.<ts>
nginx -t
systemctl reload nginx
```

### 9.3 HTTPS

```text
80 重定向 443
证书由 ACME / 云证书管理
到期前自动续期
监控证书剩余天数
```

### 9.4 请求限制

```nginx
client_max_body_size 10m;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
```

不要向公网暴露后端端口。

---

## 10. systemd 服务

### 10.1 后端

```ini
[Unit]
Description=BaicaiBlogs Spring Boot Backend
After=network.target mysql.service

[Service]
Type=simple
User=baicai-backend
Group=baicai-backend
EnvironmentFile=/etc/baicai/backend.env
ExecStart=/usr/bin/java \
  -Xms256m -Xmx768m \
  -XX:MaxMetaspaceSize=256m \
  -XX:+ExitOnOutOfMemoryError \
  -jar /opt/my-blog-backend-1.0.0.jar \
  --spring.profiles.active=prod
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

### 10.2 C 端

```ini
[Unit]
Description=Baicai C Public Site
After=network.target

[Service]
Type=simple
User=baicaiweb
Group=baicaiweb
WorkingDirectory=/opt/baicai-public/current
Environment=PORT=3001
Environment=HOSTNAME=127.0.0.1
Environment=API_INTERNAL=http://127.0.0.1:8080
ExecStart=/usr/bin/node server.js
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

### 10.3 检查

```bash
systemctl daemon-reload
systemctl enable --now nginx mysql baicai-backend baicai-public
systemctl status baicai-backend
systemctl status baicai-public
# systemctl cat 可能打印 unit/drop-in 中的 Environment=，不要把原始输出贴到日志或聊天
systemctl cat baicai-backend
```

---

## 11. 构建、发布、回滚

### 11.1 通用规则

```text
先在构建机构建
上传临时文件
校验 sha256
备份旧版本
原子切换
健康检查
失败立即回滚
```

不要：

```text
直接在生产目录覆盖正在运行的文件
没有备份就重启
只 sleep 固定秒数而不检查健康状态
```

仓库的 `deploy.mjs` 当前实现了后端上传 SHA-256 校验、属主/权限设置、备份和健康轮询，以及 web/admin 的原子切换与失败恢复。它采用服务器端构建 web/admin 的流程，不等同于下面的构建机发布路径；`admin` 的原子交换需要服务器 `python3` 和 `renameat2` 支持。

如果 `systemctl restart` 提示 unit 文件在磁盘上已变化，systemd 仍在使用已加载的旧 unit；可在维护窗口执行 `systemctl daemon-reload`，不要把它误判为应用发布失败。敏感环境变量应保存在 `/etc/baicai/backend.env`，不要放到会被 `systemctl cat` 打印的 unit/drop-in 中。

### 11.2 C 端

构建：

```bash
pnpm --dir apps/web build
```

产物必须包含：

```text
.next/standalone
.next/static
public
server.js
package.json
node_modules（standalone 所需）
```

发布：

```text
1. 创建 /opt/baicai-public/releases/<ts>
2. 解压完整产物
3. chown -R baicaiweb:baicaiweb
4. 创建临时 symlink，再用 mv -Tf 原子替换 current
5. systemctl restart baicai-public
6. 轮询健康检查
```

缺少 `.next/static`：

```text
页面无 CSS/JS
```

缺少 `public`：

```text
图片/图标 404
```

### 11.3 管理端

```text
1. pnpm --dir apps/admin build
2. 备份 /var/www/admin
3. 解压到 /var/www/admin.new
4. chown www-data:www-data
5. 用 renameat2(RENAME_EXCHANGE) 原子交换目录；不能用 rm -rf 当前目录代替
6. nginx -t && systemctl reload nginx
```

`deploy.mjs admin` 使用服务器 `python3` 调用 `renameat2` 完成交换，要求 `/var/www/admin` 是真实目录且文件系统支持原子交换。

### 11.4 后端

```text
1. mvn clean package -DskipTests
2. 上传临时 JAR
3. sha256sum 校验
4. 备份旧 JAR
5. 替换 /opt/my-blog-backend-1.0.0.jar
6. chown root:baicai-backend，chmod 640
7. systemctl restart baicai-backend
8. 轮询 /api/public/posts
9. journalctl 检查异常
```

后端启动可能需要几十秒，不能只固定 sleep 后请求一次。

### 11.5 回滚

```text
C 端：切换 current symlink 到上一 release
后端：恢复 /root/backup 的 JAR
管理端：恢复 /var/www/admin.bak-*
数据库：恢复前确认备份，谨慎覆盖
```

回滚后验证：

```text
首页
公开文章/笔记/说说
登录
管理端
上传
API
```

---

## 12. 备份与恢复

### 12.1 备份对象

```text
MySQL
/etc/baicai
Nginx 配置
systemd unit
部署脚本
关键 OSS 对象清单
发布版本目录
```

### 12.2 频率

```text
数据库：每日，保留 14 天以上
发布前：额外备份
配置修改前：备份
每周：检查备份是否成功
每月：恢复演练
```

### 12.3 隔离

```text
备份不放 webroot
备份不放 public release
备份权限 600
异地/私有 OSS 备份
加密敏感备份
```

### 12.4 恢复演练

至少验证：

```text
数据库能导入
JAR 能启动
C 端 release 能切换
管理端静态站能打开
```

没有验证过的备份不算完整备份。

---

## 13. 监控与日志

### 13.1 必看

```bash
systemctl is-active baicai-backend baicai-public nginx mysql ssh
ss -tlnp
df -h
free -m
journalctl -u baicai-backend --since today
journalctl -u baicai-public --since today
tail -f /var/log/nginx/error.log
```

### 13.2 安全日志

```bash
auditctl -l
aureport --summary
fail2ban-client status
tail -f /var/log/auth.log
```

### 13.3 监控项

```text
CPU / 内存 / Swap
磁盘
OOM
服务存活
HTTPS 证书
Nginx 5xx
后端启动失败
数据库连接
OSS 上传失败
SSH 失败登录
云安全中心告警
```

### 13.4 日志规则

```text
不记录密码
不记录 JWT
不记录 AccessKey Secret
不记录隐私字段
日志保留合理期限
```

---

## 14. 安全运维

### 14.1 防火墙

```bash
ufw default deny incoming
ufw allow 80/tcp
ufw allow 443/tcp
# 优先限制管理 IP；如果暂时没有固定 IP，再临时使用 allow 22/tcp
ufw allow from <ADMIN_IP> to any port 22 proto tcp
ufw enable
```

生产环境建议把 22 限制到固定管理 IP 或跳板机。没有固定 IP 时，至少使用云安全组限制，并监控失败登录。

### 14.2 fail2ban

```text
sshd
自定义 4xx 扫描 jail
登录失败
高风险扫描
```

注意 Playwright / 视觉测试：

```text
未认证访问 manage 页面会触发 404/403
可能导致 fail2ban 封测试出口 IP
必须提供有效管理员 Cookie
或无 Cookie 时跳过测试
```

### 14.3 auditd

至少监控：

```text
/etc/passwd
/etc/shadow
/etc/sudoers
/etc/sudoers.d
/root/.ssh
/etc/ssh/sshd_config
/etc/baicai
/etc/systemd/system
```

### 14.4 云安全中心

开启：

```text
云安全中心基础防护
ECS 登录告警
异常进程
WebShell 检测
AK 泄露检测
```

不要因为安装了云安全 agent 就忽略主机日志。

---

## 15. 事件响应

### 15.1 AccessKey 泄露

```text
1. 立即禁用 AK
2. 保留 ActionTrail 记录
3. 查来源 IP、事件、资源
4. 检查 RAM 用户/角色/AccessKey
5. 检查 ECS/OSS/DNS/SMS/账单
6. 轮换所有相关凭据
7. 删除 root AK
8. 开启 MFA
```

顺序：

```text
先禁用 → 查日志 → 再删除
```

如果调用全部失败，也不能直接忽略，必须确认没有更早的成功调用。

### 15.2 服务器 root 失陷

如果确认攻击者获得 root：

```text
1. 创建快照，保留取证
2. 不重启、不清理日志
3. 检查 authorized_keys / cron / systemd / passwd / sudoers
4. 检查 WebShell / 临时目录 / 网络连接
5. 轮换全部密钥
6. 确认没有持久化后，仍建议重建服务器
```

不要：

```text
只删一个后门文件就认定安全
只改密码不轮换 AccessKey
把旧服务器整盘复制到新服务器
```

### 15.3 网站被攻击 / 大量 4xx

```text
1. 看 Nginx access/error log
2. 看 fail2ban 当前封禁
3. 区分扫描与真实登录
4. 检查是否有成功写入/上传
5. 不因 403 清登录态
6. 不在未认证状态下硬跑 manage 测试
```

---

## 16. 给其他 Agent / 会话授权

同一台 Windows 主机上的多个会话，通常共享同一个 Windows 用户：

```text
不能把“不同会话”当作权限边界
```

正确方式：

```text
1. 创建独立部署 SSH Key
2. 给服务器创建 bot-deploy 用户
3. 只允许 sudo 执行受控部署脚本
4. Bot 使用独立 Linux 用户运行
5. 云 API 使用独立 RAM 角色/用户
6. 不共享 root 私钥
7. 不共享 root AccessKey
8. 不把 Secret 粘贴到对话
```

Bot 推荐：

```text
Nginx → 127.0.0.1:PORT → bot-assistant.service
User=bot-assistant
NoNewPrivileges=true
ProtectSystem=strict
PrivateTmp=true
```

如果只是部署 Bot，不需要给通用云 API 权限；需要 OSS 时优先使用 ECS 实例 RAM 角色。

---

## 17. 新服务器上线清单

### 阶段 A：云账号

```text
[ ] 主账号 MFA
[ ] 无 root AccessKey
[ ] ActionTrail 长期跟踪
[ ] OSS 访问日志
[ ] 安全组只开 22/80/443
[ ] 创建初始 ECS 快照
```

### 阶段 B：系统

```text
[ ] Ubuntu 更新
[ ] 时区 Asia/Shanghai
[ ] chrony
[ ] Swap
[ ] 防火墙
[ ] fail2ban
[ ] auditd
[ ] SSH 密钥登录
[ ] 关闭密码登录
```

### 阶段 C：账号和目录

```text
[ ] baicai-deploy
[ ] baicai-backend
[ ] baicaiweb
[ ] 目录权限
[ ] 受控 sudo
```

### 阶段 D：配置和数据库

```text
[ ] /etc/baicai/backend.env 600
[ ] 新 JWT_SECRET
[ ] 新数据库密码
[ ] 应用账号只有 DML
[ ] ddl-auto=validate
[ ] MySQL 仅监听本机
```

### 阶段 E：OSS

```text
[ ] RAM 用户/实例角色
[ ] 只授权目标 bucket
[ ] 无 PowerUserAccess
[ ] 公私有 bucket 分离
[ ] CORS 正确
[ ] OSS 日志开启
```

### 阶段 F：应用

```text
[ ] 后端 JAR 启动
[ ] C 端 release 切换
[ ] 管理端静态站
[ ] Nginx 配置
[ ] HTTPS
[ ] API 健康检查
[ ] 日志无异常
```

### 阶段 G：运维

```text
[ ] 每日数据库备份
[ ] 备份恢复演练
[ ] 监控告警
[ ] 定期快照
[ ] 凭据轮换计划
```

---

## 18. 最终验收命令

```bash
systemctl is-active nginx mysql baicai-backend baicai-public
ss -tlnp
curl -fsS http://127.0.0.1:8080/api/public/posts > /dev/null
curl -fsS http://127.0.0.1:3001/ > /dev/null
curl -fsS https://<DOMAIN>/ > /dev/null
curl -fsS https://admin.<DOMAIN>/ > /dev/null
nginx -t
ufw status
fail2ban-client status
journalctl -u baicai-backend --since "10 minutes ago" -p err --no-pager
journalctl -u baicai-public --since "10 minutes ago" -p err --no-pager
```

验收标准：

```text
公网只看到 80/443/22
3001/8080/3306 不公网监听
后台登录可用
公开资源符合 PUBLIC + PUBLISHED
上传/删除 OSS 可用
无 5xx
无 OOM
备份可恢复
SSH 密码登录关闭
```

---

## 19. 常见坑

| 现象 | 原因 | 处理 |
|---|---|---|
| 502 | 应用未启动/端口错 | `systemctl status`、`ss -tlnp` |
| 页面无 CSS | `.next/static` 缺失 | 完整复制 release |
| 图片 404 | `public` 缺失 | 补 public |
| 管理端刷新 404 | SPA 缺 `try_files` | 加 `index.html` fallback |
| 上传 CORS | bucket CORS 缺域名 | 配置 CORS |
| 上传 mixed content | 预签名 URL 是 HTTP | 强制 HTTPS |
| SSH 被踢 | needrestart / 重启 sshd | Workbench/VNC 修复 |
| Java OOM | 堆太大/内存不足 | 限制 Xmx，加 Swap |
| fail2ban 自封 | 大量 4xx 测试 | 有效 Cookie / 本地测试 / unban |
| 数据库启动失败 | root 密码/权限 | 检查 env、MySQL 监听 |
| 发布后旧页面 | 缓存/current 未切换 | 检查 symlink、强刷 |
| Secret 泄露 | Git/日志/截图 | 立即轮换，不只删文件 |

---

## 20. 最终红线

```text
1. root AccessKey 不用于任何程序
2. Secret 不进 Git、日志、聊天、截图
3. 应用 Key 最小权限，PowerUserAccess 不授予
4. 公网只开放必要端口
5. SSH 密码登录关闭，root 只允许密钥
6. 生产数据库只用应用账号 DML
7. 生产发布先备份、后切换、再验证
8. 备份必须可恢复
9. root shell 失陷后必须按最坏情况处理
10. 旧服务器被攻陷时，不复制旧凭据和不可信二进制
```

新服务器上线不是“装完服务”结束，而是：

```text
账号安全
网络边界
最小权限
可回滚发布
可恢复备份
可观察日志
可执行事件响应
```

这七项都成立，才算完成。 

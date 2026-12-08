# 架构设计理念与解耦方案

本文记录本项目的长期设计方法，目标不是“抽象越多越好”，而是：

```text
边界清楚
依赖单向
复用有契约
变化有隔离
安全由服务端保证
文档和检查能防止回退
```

本文是方法论，不替代 [invariants.md](./invariants.md)。

发生冲突时：

```text
invariants.md > 本文 > 单个组件的实现习惯
```

---

## 1. 设计目标

### 1.1 要解决的问题

```text
页面越写越厚
组件越复制越多
样式靠页面覆盖
同一类卡片出现多套实现
权限只在前端隐藏
外部平台差异渗入展示层
配置和凭据散落在代码里
改动一个页面影响另一个页面
```

### 1.2 不追求的目标

```text
不为未来可能不存在的需求预抽象
不把所有页面做成同一个万能组件
不为了 DRY 把不同业务硬合并
不引入微服务、消息队列、复杂状态机来“显得架构化”
```

判断标准：

```text
抽象后是否减少了重复，而不是增加理解成本
边界是否让修改范围更小
新人是否能从目录和文档判断代码该放哪里
```

---

## 2. 总体分层

### 2.1 前端

```text
Route
  路由、数据加载、权限入口、页面组合

Composition
  一个业务区域的布局与交互

Primitive
  纯视觉与行为，不感知页面业务

Domain / API
  类型、请求、序列化、错误语义
```

依赖方向只能是：

```text
Route → Composition → Primitive
Route → Domain / API
Composition → Domain / API
Primitive ↛ 页面业务
Primitive ↛ 路由
Primitive ↛ 认证状态
```

### 2.2 后端

```text
Controller
  接收请求、解析身份、返回 ApiResponse

Service
  权限、所有权、状态、事务、业务规则

Repository
  数据访问

Adapter
  外部平台、OSS、第三方协议
```

依赖方向：

```text
Controller → Service → Repository
Service → Adapter
Controller ↛ Repository
Repository ↛ Service
Service ↛ HTTP
Adapter ↛ Controller
```

### 2.3 资源模型

所有内容资源都必须回答同一组问题：

```text
所有者是谁
有哪些状态
可见性是什么
公开路由是什么
管理路由是什么
删除策略是什么
缓存策略是什么
审计要求是什么
```

当前资源：

```text
Article
Post
Moment
Project
Album / Photo
Music
ArchiveDocument
```

公开资源只允许：

```text
PUBLISHED + PUBLIC
```

私有资源必须服务端鉴权。前端隐藏不是授权。

---

## 3. 业务上下文划分

不要让一个 `ContentService` 或一个 `content.ts` 处理所有资源。

```text
Identity / Auth
  用户、登录、2FA、tokenVersion

Article
  长文、草稿、发布、导入、审核

Post
  笔记

Moment
  说说、单层留言

Project
  项目展示

Media
  图片、相册、OSS

Community
  评论、举报、审核、用户主页

Console
  所有登录用户的工作区

System
  站点配置、导航、页脚、背景、AI

Audit
  高风险操作记录
```

上下文之间：

```text
通过明确的 DTO / service 接口交互
不直接读对方的内部表或内部组件
不共享可变全局状态
不共享只为某一方服务的私有实现
```

共享内核保持很小：

```text
UI primitives
Auth / role 类型
ApiResponse / 错误语义
通用分页、日期、资源 URL
```

---

## 4. 依赖边界

### 4.1 允许

```text
app/* → components/*
components/<feature> → components/ui/*
components/<feature> → lib/api
components/<feature> → lib/auth
service → repository
service → adapter
controller → service
```

### 4.2 禁止

```text
页面直接写数据库查询
Primitive 读取当前用户
Primitive 发起业务请求
Feature A 直接 import Feature B 的内部组件
C 端页面 import Admin 页面
Admin 页面 import C 端页面布局
组件通过全局 CSS 修改其他页面结构
Controller 直接操作 Repository 并写业务规则
Service 返回 Controller 专用结构
```

### 4.3 判断代码放哪里

```text
只在某个页面使用         → 放该 feature 的 composition
多个页面使用但业务不同   → 抽 primitive
多个页面使用且业务相同   → 抽共享 composition
只和外部平台有关         → adapter
只和权限/资源状态有关    → service
只和视觉 token 有关      → styles token / primitive
```

---

## 5. 先有契约，再有实现

项目已经有四类契约：

```text
invariants.md
  不可违反的硬规则

resources.md
  资源所有权、状态、可见性

ADR
  关键决策及原因

contract check / visual test
  可自动验证的结构约束
```

新增功能前：

```text
1. 确认目标表面：C 端 / Admin 控制台 / 后端
2. 读相关 invariants
3. 查现有 primitive 和 composition
4. 判断是新能力还是已有能力的变体
5. 先定义数据、权限、布局、错误语义
6. 再写实现
```

需求未明确说明：

```text
管理端 / admin / 后台
```

时，默认目标是 **C 端**。

如果新需求与既有设计冲突，先停下来指出：

```text
冲突点
影响范围
可选方案
```

不要自行选一个范围直接改。

---

## 6. 复用与变体

### 6.1 复用优先，但不是无条件复用

同一语义、同一布局契约，应该复用：

```text
ArticleCard → ArchiveItemCard
PostCard → ArchiveItemCard
ArticleDirectory → DirectoryExplorer
GlassSurface
Button / Input / Select
SettingsCard / SettingsField
```

不同语义、不同阅读模型，不应强行合并：

```text
文章阅读
  长文模块
  独立 articles-shell
  独立详情排版

笔记阅读
  短内容模块
  独立 directory-shell
  独立详情排版

说说
  气泡资源
  单层留言
  独立浮层交互
```

它们可以共享 **底层 primitive**，但不应共享 **页面骨架**。

### 6.2 mode / variant 的边界

`mode` 只能改变：

```text
数据范围
筛选器
状态
权限
标题和说明
链接前缀
工具栏操作
```

不得改变：

```text
卡片尺寸
文本区高度
标题起点
行高
描述行数
meta 高度
tag 位置
阅读网格
```

`layout` 才是布局变体：

```text
cover
timeline
masonry
```

不要用 `mode` 偷偷切换布局。

### 6.3 什么时候新建组件

```text
已有组件语义不匹配
已有组件布局契约不同
已有组件需要引入新的业务依赖
已有组件需要完全不同的交互模型
```

新建时：

```text
复用 primitive
复用 token
复用 API 类型
不要复制 DOM 和 CSS
```

---

## 7. 单一事实来源

### 7.1 卡片

所有目录卡片的布局、固定文本区、标题行高、tag 对齐只允许在：

```text
ArchiveItemCard
```

适配层只负责：

```text
Article → ArchiveItemCard props
Post → ArchiveItemCard props
```

不允许：

```text
ArticleCard 自己复制卡片 DOM
每个页面自己写 directory-card
页面用更高 specificity 覆盖卡片布局
```

### 7.2 玻璃

页面不得维护玻璃选择器：

```text
.page-x .card { backdrop-filter: ... }
```

统一使用：

```text
GlassSurface
```

### 7.3 字体

字号、行高、字重来自全局 semantic token：

```text
--type-*
--leading-*
--font-*
```

页面只负责布局，不负责重新定义字体系统。

### 7.4 表单

新建页面前先查：

```text
components/ui/Button
components/ui/Input
components/ui/Select
components/admin/AdminUI
components/settings/SettingsCard
components/settings/SettingsField
```

不允许直接复制已有输入框样式，也不允许页面里随手写原生 `<select>`。

---

## 8. 数据流与状态

### 8.1 服务端状态

服务端数据由服务端接口提供，客户端不复制一份“业务真相”。

```text
公开列表：服务端公开接口
管理列表：服务端鉴权接口
详情：服务端按可见性返回
```

### 8.2 客户端状态

只保存：

```text
UI 展开状态
临时草稿
本地筛选
加载/错误状态
```

不要把：

```text
用户角色
资源所有权
公开/私有判定
```

作为客户端唯一依据。

### 8.3 URL 状态

应该进入 URL 的状态：

```text
筛选
排序
分页
当前视图
可分享的详情锚点
```

不应该进入 URL 的状态：

```text
临时 hover
局部弹窗动画
纯视觉开关
```

### 8.4 认证状态

只有一个来源：

```text
服务端 /api/auth/me
```

前端不得从 localStorage 或 cookie 字符串自行推断权限。

401 和 403 必须区分：

```text
401：未登录 / 失效 → 清登录态
403：已登录但无权限 → 保留登录态
```

---

## 9. 安全边界

安全不是页面逻辑，是服务端约束。

必须：

```text
公开接口只返回 PUBLISHED + PUBLIC
私有资源服务端校验
所有权优先于管理角色
管理能力按角色校验
敏感操作写审计
```

Cookie 边界：

```text
BC_TOKEN
普通登录态

BC_ADMIN_TOKEN
管理员跨子域能力
```

Cookie 必须：

```text
HttpOnly
Secure
SameSite=Lax
Path=/
```

凭据规则：

```text
不提交到 Git
不写进前端
不写进日志
不写进文档
只从环境变量或密钥系统读取
云 AccessKey 使用 RAM 最小权限
根账号 AccessKey 不用于业务
```

外部抓取：

```text
只允许 http/https
阻止内网地址
限制重定向、响应大小、超时
不绕过登录、验证码、平台风控
```

---

## 10. 样式架构

### 10.1 分层

```text
foundation
  token、reset、字体、颜色

primitives
  glass、button、input、card

modules
  directory、article、moment、comments

themes
  dark、plain、季节主题
```

### 10.2 规则

```text
页面不写页面专属玻璃选择器
页面不随意定义新字号
重复组件只在 primitive 中定义布局
页面只负责组合和间距
```

### 10.3 反模式

```css
.page-articles .card {
  height: auto;
  max-height: none;
  line-height: 1.3;
}
```

这种写法会绕开组件契约，导致同类页面逐渐分叉。

正确方式：

```text
修改 primitive 的 token
更新 invariants
运行 contract check
迁移所有调用方
```

---

## 11. 后端业务边界

### 11.1 Controller

只做：

```text
解析参数
获取当前用户
调用 Service
映射 ApiResponse
```

不写：

```text
权限判断
状态转换
跨表事务
外部平台解析
```

### 11.2 Service

负责：

```text
认证后的授权
所有权
状态机
事务
幂等
审计
```

### 11.3 Repository

只负责：

```text
查询
保存
删除
分页
```

不负责：

```text
权限
业务状态
HTTP
```

### 11.4 DTO

不要把 Entity 直接当公开响应。

```text
Entity：数据库结构
DTO：接口契约
```

这样数据库字段变化不会直接破坏前端，也不会把私有字段泄漏出去。

---

## 12. 外部平台与基础设施适配

外部差异只能存在于适配层：

```text
ArticleSourceAdapter
├── WeChatArticleAdapter
├── GenericWebArticleAdapter
└── 未来平台适配器
```

流程：

```text
外部 URL
→ Adapter 提取
→ 统一 ArticleDraft
→ 清洗 / 转存
→ ArticleService
```

展示层不得判断：

```text
这是微信
这是知乎
这是某个平台
```

基础设施同理：

```text
OSS
邮件
短信
AI provider
```

通过 adapter / provider 接口隔离，不让业务服务到处出现厂商 SDK。

---

## 13. 部署与运维解耦

```text
代码构建
→ 不可变 release
→ symlink 切换
→ systemd 重启
→ 健康检查
```

规则：

```text
不在服务器上直接改业务代码
配置由环境变量提供
数据库迁移单独执行
C 端和 Admin 分别构建
回滚使用旧 release
凭据轮换不依赖代码发布
```

发布产物和运行配置分离：

```text
JAR
前端 release
/etc/baicai/backend.env
/etc/nginx
systemd unit
```

不要把环境配置写进仓库或构建产物。

---

## 14. 演进方式

### 14.1 小步迁移

不要大爆炸重写。

```text
新增 primitive
→ 先迁一个调用方
→ 加 contract check
→ 再迁其余调用方
→ 删除旧实现
```

### 14.2 兼容与弃用

```text
先保留旧接口
→ 新接口并行
→ 观测调用
→ 标记 deprecated
→ 删除旧接口
```

### 14.3 需求变更

如果新需求推翻既有设计：

```text
先改契约
再改实现
不能只改一个页面后留下两套规则
```

---

## 15. 代码审查清单

### 前端

```text
页面是否只负责组合
是否复用了已有 primitive
是否复制了卡片/表单/玻璃样式
是否绕过了 ArchiveItemCard 布局
是否把业务规则写进组件
是否用 mode 改变了布局
是否引入了页面专属 CSS 选择器
是否从 localStorage 推断权限
是否在 primitive 中发业务请求
```

### 后端

```text
Controller 是否只做协议层
Service 是否校验所有权和可见性
Repository 是否只做数据
DTO 是否隔离 Entity
状态转换是否集中
外部平台是否走 adapter
敏感操作是否审计
```

### 安全

```text
公开接口是否只返回公开资源
私有资源是否服务端鉴权
401 / 403 是否分离
Cookie 是否正确
凭据是否只在环境变量
AccessKey 是否最小权限
日志是否泄漏敏感信息
```

### 文档

```text
是否更新 invariants
是否新增 ADR
是否同步 resources / roles / frontend / backend
是否补充 contract check
```

---

## 16. 常见屎山模式

| 模式 | 后果 | 正确做法 |
|---|---|---|
| 页面复制卡片 DOM | 卡片分叉 | 使用 ArchiveItemCard |
| 页面覆盖组件布局 | 同类页面不一致 | 改 primitive + contract |
| 一个组件加很多 `if (page)` | 难测试 | 拆 composition / variant |
| Controller 写业务 | 无法复用 | 移到 Service |
| 前端隐藏私有数据 | 数据泄漏 | 服务端鉴权 |
| 从 localStorage 读 token | XSS 风险 | HttpOnly Cookie |
| 外部平台判断进入展示层 | 展示层污染 | Adapter |
| 配置/密钥进 Git | 凭据泄露 | 环境变量 / 密钥系统 |
| 所有资源共用一个 service | 巨型类 | 按上下文拆 service |
| mode 改布局 | 两套 UI | mode 只改数据和状态 |
| 全局可变单例 | 隐式依赖 | 显式 props / context |
| 无 contract check | 回归 | 自动检查 + 视觉基线 |

---

## 17. 本项目的最小架构记忆

```text
页面 Page
  只做路由、数据、权限入口、组合

组合 Composition
  负责业务区域

基础组件 Primitive
  负责视觉与行为

Contract
  invariants / resources / roles / ADR

服务端
  Controller → Service → Repository

外部差异
  Adapter

部署
  不可变 release + 环境变量

质量
  contract check + visual test + build
```

---

## 18. 最终原则

```text
1. 先定边界，再写代码
2. 先定契约，再做复用
3. 页面只组合，不承载业务真相
4. 基础组件不感知页面业务
5. 同类页面共享同一套组件契约
6. 不同业务共享 primitive，不共享页面骨架
7. mode 只改数据和状态，不改布局
8. 外部平台差异止步于适配层
9. 权限和可见性由服务端决定
10. 凭据只存在于环境变量或密钥系统
11. 样式来自 token 和 primitive，不来自页面私有覆盖
12. 用 contract check 和视觉基线防止回退
13. 小步迁移，不做大爆炸重写
14. 架构变更必须更新文档或 ADR
```

架构的目标不是让代码“看起来高级”，而是让下一次修改：

```text
知道该改哪里
知道不会影响哪里
知道怎么验证
知道怎么回滚
```

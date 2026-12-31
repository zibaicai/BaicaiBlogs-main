# Deploy and rollback — project quick reference

Authority: `docs/architecture/operations.md` and `docs/operations/server-manual.md`.

## Services and paths

```text
baicai-public       Next.js C-end          /opt/baicai-public/current
baicai-backend      Spring Boot            /opt/my-blog-backend-1.0.0.jar
admin static        Vite SPA               /var/www/admin
Nginx               reverse proxy          /etc/nginx
secrets             environment file       /etc/baicai/backend.env
backups             root-only directory     /root/backup
```

Runtime ports:

```text
Nginx: 80/443
baicai-public: 127.0.0.1:3001
baicai-backend: 127.0.0.1:8080
MySQL: 127.0.0.1:3306
```

## Pre-deploy

```text
1. Check git status and current release
2. Back up changed artifact (JAR / admin / nginx config)
3. Back up DB before schema/data changes
4. Build on the build machine
5. Checksum the artifact
6. Confirm rollback artifact exists
```

Do not place passwords in shell history. Use a protected local option file or prompt.

## C-end release

```text
1. Build apps/web (Next.js standalone)
2. Create /opt/baicai-public/releases/<timestamp>
3. Include server.js, package.json, node_modules, .next/static, public
4. chown -R baicaiweb:baicaiweb
5. ln -sfn <new-release> /opt/baicai-public/current
6. systemctl restart baicai-public
7. Poll local health checks and inspect logs
```

Missing `.next/static` produces missing CSS/JS. Missing `public` produces missing images/icons.

## Admin release

```text
1. Build apps/admin
2. Back up /var/www/admin
3. Extract into /var/www/admin.new
4. chown www-data:www-data
5. Atomically replace /var/www/admin
6. nginx -t && systemctl reload nginx
```

## Backend release

```text
1. mvn -f my-blog-backend/pom.xml clean package -DskipTests
2. Upload to a temporary path and verify SHA-256
3. Back up current /opt/my-blog-backend-1.0.0.jar
4. Replace JAR; chown root:baicai-backend; chmod 640
5. systemctl restart baicai-backend
6. Poll public API until ready; inspect journal for startup errors
```

The backend can take tens of seconds to start. Poll the health endpoint rather than using a single fixed `sleep`.

## Real checks

```bash
node deploy.mjs status
systemctl is-active nginx mysql baicai-backend baicai-public
curl -fsS http://127.0.0.1:8080/api/public/posts > /dev/null
curl -fsS http://127.0.0.1:3001/ > /dev/null
nginx -t
```

Deploy commands documented by the repository:

```bash
node deploy.mjs setup
node deploy.mjs status
node deploy.mjs web
node deploy.mjs admin
node deploy.mjs backend
node deploy.mjs all
node deploy.mjs rollback web --to <release>
node deploy.mjs rollback admin
```

## Rollback

```text
C-end: switch /opt/baicai-public/current to previous release; restart
Admin: restore /var/www/admin.bak-<timestamp>
Backend: restore matching JAR from /root/backup; restart
DB: restore only with an explicit backup and verified data-loss decision
```

After rollback verify:

```text
home page
public APIs
login
admin console
upload
```

## Test caution

`pnpm --dir apps/web test:visual` targets a live site and requires a valid admin cookie/session. Do not use an invalid cookie against production; 404/403 traffic can trigger fail2ban scan rules. Prefer local/preview or skip with a stated reason.

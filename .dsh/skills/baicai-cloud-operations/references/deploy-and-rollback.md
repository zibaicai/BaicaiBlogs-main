# Deploy and rollback — project quick reference

Authority: `docs/architecture/operations.md` and `docs/operations/server-manual.md`.

## Build toolchain

The docs use `pnpm --dir apps/web` / `pnpm --dir apps/admin`; `deploy.mjs` runs `npm ci` inside each app using the committed `package-lock.json` files. Both toolchains exist in this repository. Do not assume they produce the same installed tree; state which one was used.

## Release gates in deploy.mjs

Current implementation:

```text
web
  git push/fetch + server npm ci/build
  unique release directory
  temp symlink + mv -Tf atomically swaps current
  restart, poll local HTTP up to 60s
  on failure switch back to previous release when one exists
admin
  server build into /var/www/admin.new
  python3 + renameat2 exchange with /var/www/admin
  nginx -t before build; reload after switch
  poll admin origin through local --resolve up to 30s
  on failure swap the old tree back; failed tree saved as *.failed.<ts>
backend
  local JAR SHA-256 checked remotely with sha256sum -c
  chown root:baicai-backend and chmod 640 on staged tmp
  backup old JAR, atomic mv, poll local API up to 60s
  on failure restore the backup when one exists; first deploy has none
  successful release prints recent journal error-level entries
```

Limits and prerequisites:

- `web` and `admin` build on the server. They have no uploaded-artifact SHA-256; the integrity boundary is the pushed Git branch, lockfile, and build result.
- `admin` atomic exchange requires `/var/www/admin` to be a real directory, server `python3`, and Linux filesystem support for `renameat2`. If unavailable, the switch fails instead of falling back to `rm -rf`.
- Backend verifies the uploaded JAR checksum, not whether the local JAR was built from the latest commit. Build or verify freshness before running it.
- External URL checks are advisory. Server-side health probes are the blocking gate.

## Operational notes

- If `systemctl restart` warns that the unit file changed on disk, systemd is using the previously loaded unit. Run `systemctl daemon-reload` in a maintenance window before relying on changed units or drop-ins; the service can still start and pass health checks.
- If the local SSH/deploy client exits ambiguously or hangs after the remote side finishes, do not retry blindly. From a separate session verify the live JAR/release hash, service state, health endpoint, backup, and absence of temporary deployment processes/files. Retry or roll back only after that observation.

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
2. web/admin: commit and push; deploy.mjs builds on the server and has no uploaded-artifact checksum
3. backend: build the local JAR; deploy.mjs computes and verifies its SHA-256 after upload
4. Back up changed artifact (JAR / admin / nginx config) when using the manual flow
5. Back up DB before schema/data changes
6. Confirm a rollback artifact exists
```

Do not place passwords in shell history. Use a protected local option file or prompt.
`deploy.mjs backend` verifies the uploaded JAR; it does not check that the local JAR was built from the latest backend commit.

## C-end release

```text
1. Build apps/web (Next.js standalone)
2. Create /opt/baicai-public/releases/<timestamp>
3. Include server.js, package.json, node_modules, .next/static, public
4. chown -R baicaiweb:baicaiweb
5. create a temporary symlink and atomically switch /opt/baicai-public/current with mv -Tf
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
5. Atomically replace /var/www/admin using renameat2 exchange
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

## Checks

On the target server, with the privileges each tool needs:

```bash
systemctl is-active nginx mysql baicai-backend baicai-public
curl -fsS http://127.0.0.1:8080/api/public/posts > /dev/null
curl -fsS http://127.0.0.1:3001/ > /dev/null
nginx -t
```

Local read-only status; requires Node, SSH configuration, and network access:

```bash
node deploy.mjs status
```

This reports the current release and service state, not artifact verification. `nginx -t`, `systemctl`, `curl`, and `ss` are server-side commands, not local unconditional checks.

Use GET for `/api/public/**` health checks. The backend public allowlist permits GET, not HEAD, so `curl -I` can return 403 even when the API is healthy; `curl -fsS` (GET) returns 200.

## Commands

These commands use the gates and prerequisites listed above:

```bash
node deploy.mjs setup
node deploy.mjs status
node deploy.mjs web
node deploy.mjs admin
node deploy.mjs backend
node deploy.mjs all
node deploy.mjs rollback web --to <release>
node deploy.mjs rollback admin
node deploy.mjs rollback backend
```

## Rollback

```text
C-end: switch /opt/baicai-public/current to previous release; restart
Admin: restore /var/www/admin.bak-<timestamp>
Backend: restore matching JAR from /root/backup; restart
DB: restore only with an explicit backup and verified data-loss decision
```

`deploy.mjs rollback` and the automatic failure rollback use the same atomic switches and health polling. If the selected rollback target fails its health check, the script attempts to restore the version that was live immediately before the rollback.

After rollback verify:

```text
home page
public APIs
login
admin console
upload
```

## Test caution

`pnpm --dir apps/web test:visual` defaults to a live production site. The public test runs against that site; the manage screenshot additionally requires a valid `ADMIN_COOKIE` and is skipped when absent. Do not use an invalid cookie against production; 404/403 traffic can trigger fail2ban scan rules. Prefer local/preview or skip with a stated reason. The test covers only the first card and has no ordinary-user `BC_TOKEN` coverage.

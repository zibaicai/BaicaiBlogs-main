---
name: baicai-cloud-operations
description: "Use when operating BaicaiBlogs servers or cloud resources: SSH, Nginx, systemd, releases, backups, OSS, RAM, secrets, or security incidents."
whenToUse: "Use inside the BaicaiBlogs workspace for server initialization, deployment, rollback, credential rotation, cloud-account auditing, or incident response. Do not use for unrelated cloud accounts."
---

# BaicaiBlogs Cloud Operations

## Authority and reading order

1. `docs/operations/server-manual.md` — complete new-server and incident runbook
2. `docs/architecture/operations.md` — release and rollback rules
3. `docs/architecture/design-philosophy.md` — operating principles
4. `docs/architecture/backend.md` — auth and trust boundaries

If the user asks for a code change rather than an operational change, load `baicai-blog-development` instead.

## Boundaries

- No root AccessKey in any application, script, or server.
- No `PowerUserAccess`, `AdministratorAccess`, or broad OSS policy for an application user.
- Never put AccessKey secrets, JWT secrets, DB passwords, root passwords, or private keys in chat, Git, screenshots, logs, or skill files.
- Use Workbench/VNC or the exact key that belongs to the user you are logging in as. Do not substitute one user's key for another.
- Do not copy secrets, binaries, or an entire disk image from a previously root-compromised server into a new server.
- Do not restart SSH or network while it is the only access path. Confirm an out-of-band console first.
- Do not turn off 401/403 safeguards, password-login restrictions, or fail2ban to make a test pass.
- Do not keep an old cloud key or `PowerUserAccess` enabled while waiting to decide. Disable first, investigate with ActionTrail, then delete.
- Do not claim a check or audit ran unless you ran it and saw its result. A disabled key only prevents future calls; it does not prove earlier calls were harmless.
- `deploy.mjs` implements the release gates: backend upload SHA-256, owner/mode, backup, health polling and failure recovery; web/admin atomic switch and health polling. `admin` requires server `python3` and Linux `renameat2`; `web`/`admin` build on the server rather than from uploaded artifacts. See `references/deploy-and-rollback.md`.

## Workflow

### 1. Classify the operation

```text
new server / provisioning
deployment or rollback
credential rotation
cloud resource audit
security incident
```

### 2. New server / provisioning

```text
1. Cloud account: MFA, no root AK, RAM least privilege, security group
2. ActionTrail and OSS logging
3. Snapshot before changes
4. OS update, time, swap, memory limits
5. Firewall: only necessary ports; 22 restricted where possible
6. SSH key-only; root only with a managed key or console
7. App users, directories, permissions
8. DB app user with DML only; ddl-auto=validate
9. Separate OSS public/private buckets; RAM role or bucket-only user
10. Fresh secrets generated for the new host
11. Build and deploy; run health checks
12. Backups, monitoring, and restore test
```

### 3. Deployment and rollback

```text
backup
→ build
→ checksum
→ upload temporary artifact
→ create a new release or backup old artifact
→ atomic switch
→ restart
→ poll health endpoint
→ inspect logs
```

Never overwrite the only live release. Keep rollback artifacts. Follow `references/deploy-and-rollback.md`.

### 4. Credential / AccessKey incident

```text
1. Disable the exposed AccessKey immediately; preserve audit logs
2. Keep the key disabled while investigating; delete only after checking its history
3. Check ActionTrail for source IP, action, resource, success/failure, all regions, at least 90 days
4. Audit RAM users, roles, policies, and all AccessKeys
5. Audit ECS, security groups, snapshots, OSS buckets, DNS, SMS, and billing
6. Rotate all credentials that could have been exposed
7. Enable MFA and review root account login logs
8. If a server had a root shell compromise: snapshot for evidence, rotate, and assess rebuild
```

All calls failing after a key was disabled does not prove the key was never used earlier.

### 5. SSH troubleshooting

- Workbench is the preferred break-glass path.
- A `publickey` failure can mean the key is loaded but belongs to a different user. Compare public-key fingerprints with the server's `authorized_keys` before changing server configuration.
- Root and deploy users use different keys. A deploy key is not automatically a root key.
- Do not re-enable password auth to fix a key mismatch.
- Do not add a deploy key to root's `authorized_keys` just to avoid fixing the user/key pairing.

### 6. Real validation

On the target server, with SSH/console access and the privileges required by each tool:

```bash
systemctl is-active nginx mysql baicai-backend baicai-public
curl -fsS http://127.0.0.1:8080/api/public/posts > /dev/null
curl -fsS http://127.0.0.1:3001/ > /dev/null
ss -tlnp
nginx -t
```

Local read-only status, requiring Node, SSH configuration, and network access to the server:

```bash
node deploy.mjs status
```

`status` only reports the visible release and service state; it does not prove the artifact passed the release gates. `deploy.mjs web|admin|backend` runs the health gates in `references/deploy-and-rollback.md`, fails the command on a gate failure, and attempts to restore the previous version when one exists. External URL verification is advisory; server-side health probes are the blocking gate.

For visual tests, follow the `ADMIN_COOKIE`/live-site precondition in `baicai-blog-development` and its verification reference. Do not run unauthenticated or invalid-cookie manage-page tests against production.

## High-signal project rules

- Backend runs as `baicai-backend`, not root; JAR is owned root:baicai-backend, mode 640.
- `backend.env` must be mode 600 and never committed or printed.
- The C-end uses immutable releases under `/opt/baicai-public/releases` and switches `/opt/baicai-public/current`.
- Release switching must stay atomic: web uses a temporary symlink plus `mv -Tf`; admin uses `renameat2` exchange via `python3`. Do not replace either with `rm -rf` plus `mv`.
- Admin SPA is static `/var/www/admin`; Nginx needs `try_files $uri $uri/ /index.html`.
- Database app account has only DML; production JPA uses `ddl-auto=validate`.
- Public and private OSS buckets are separate; private bucket must not be public.
- A server that previously gave an attacker root access cannot be proven clean just by deleting a visible backdoor. Use snapshot, rotate everything, and rebuild when assurance is required.

## References

- `references/deploy-and-rollback.md` — project-specific release paths and checks.
- `references/incident-response.md` — credential, root-shell, SSH and fail2ban lessons.
- `docs/operations/server-manual.md` — full server manual.
- `docs/architecture/operations.md` — operational invariants.

# Incident response — project lessons

Authority: `docs/operations/server-manual.md` and `docs/architecture/operations.md` are the full runbook. This file keeps only the high-signal lessons learned from BaicaiBlogs incidents.

## 1. AccessKey / cloud account incident

Use this order:

```text
disable key
→ preserve ActionTrail and host logs
→ identify key owner (root account vs RAM user)
→ inspect source IP, actions, resources, success/failure, all regions
→ audit RAM users/roles/keys
→ audit ECS, OSS, security groups, DNS, SMS, billing
→ rotate related credentials
→ delete root key only after audit
→ enable MFA, change main-account password
```

Lessons:

- A root account AccessKey is not an ordinary app key. Do not create one for an app; delete it after confirming ownership and audit.
- A failed call after a key was disabled does not prove the key was never used earlier. Look for earlier successful calls and other source IPs.
- AccessKey audit IP lists and service lists are partial; empty does not equal unused.
- A RAM user can have broad permissions even when its recent access audit shows only one service. Check attached policies, not only recent actions.
- `PowerUserAccess` is too broad for an OSS-only application. Replace it with a custom single-bucket policy; add the narrow policy, test, then remove the broad policy.
- Prefer ECS instance RAM roles or per-app RAM users over shared/root keys. Never put the main-account key in an app.
- New server: do not copy the old server's `backend.env`, private keys, AccessKey, or suspicious binaries. Generate fresh credentials.
- If an attacker had root shell, a clean-up that only removes a visible backdoor is not proof of a clean host. Snapshot, rotate, and assess rebuild.

## 2. Root shell compromise

The project previously had a root-shell compromise after password SSH access. Current server configuration is key-only, but the event changed how new servers should be treated:

```text
old server root shell = assume all secrets on that host were exposed
```

Required response:

```text
snapshot for evidence
→ do not reboot/clean logs first
→ inspect auth.log, authorized_keys, passwd, sudoers, cron, systemd, web files, network
→ rotate JWT, DB, OSS, SSH and other exposed secrets
→ rebuild from clean source if certainty is required
```

Do not treat `未发现后门` as `已证明干净`.

## 3. SSH troubleshooting lessons

- `Authentication failed (publickey)` can mean the key was loaded but belongs to another user. Compare fingerprints before editing `authorized_keys`.
- A deploy key is not a root key. Do not put a deploy key into root's `authorized_keys` to make a GUI client work.
- Prefer Workbench/VNC for recovery. Do not re-enable password auth to get in.
- Do not delete a host's root key until you have another verified access path.

## 4. fail2ban and test traffic

A visual test against `/articles/manage` without a valid admin cookie can generate 404/403 traffic and trigger scan/WAF jails, including a self-ban of the test IP.

```text
use valid admin cookie on a live site
or run against local/preview
or skip with a stated reason
never "fix" by disabling the jail or permanently whitelisting a dynamic IP
```

If self-banned, use `fail2ban-client` to inspect/unban the exact IP; do not broaden ignore lists.

## 5. Cloud resource checks that matter

```text
RAM users / roles / policies / AccessKeys
ECS instances in all regions
security groups and key pairs
snapshots and disks
OSS buckets, ACLs, policies, recent objects, logging
DNS records
SMS / billing anomalies
Security Center alerts
```

Service-linked roles created by Alibaba Cloud are not automatically malicious, but verify their trust policy and creation reason. CloudSSO "not eligible" pages are not evidence of intrusion.

## 6. Claim discipline

For any incident report:

```text
separate observed facts from hypotheses
record source (ActionTrail, auth.log, host file, console screenshot)
record time and scope (all regions? 90 days? only current server?)
record actions taken and their result
```

Do not state a check passed unless you saw the output.

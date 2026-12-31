# Auth and roles — quick reference

Authority (read these for full detail):

- `docs/architecture/roles.md`
- `docs/architecture/backend.md`
- `docs/architecture/invariants.md`
- `docs/architecture/adr/0001-console-for-all-users.md` through `0003-auth-cookie-boundary.md`

## Roles

```text
USER         can log in to the console and manage own content
ADMIN        USER capabilities + community moderation/global read abilities
SUPER_ADMIN  system-level configuration and sensitive operations
```

The admin console is for every registered user. It is not an admin-only panel.

## Article management routes

C-end pages:

```text
/articles
  public article list; ADMIN/SUPER_ADMIN redirect to /articles/manage
  unless ?view=public is present

/articles/manage
  requires a logged-in user (otherwise 404)
  USER                -> getMyArticles()   -> /api/me/articles
  ADMIN / SUPER_ADMIN -> getAdminArticles() -> /api/admin/articles

/articles/manage/[slug]
  requires a logged-in user
  USER                -> getMyArticleBySlug()  -> /api/me/articles
  ADMIN / SUPER_ADMIN -> getAdminArticleBySlug() -> /api/admin/articles
```

Admin SPA:

```text
/articles is available to USER / ADMIN / SUPER_ADMIN.
It calls /api/me/articles; the server returns the current user's articles,
or all articles for ADMIN / SUPER_ADMIN.
```

Do not add an admin-only guard to the C-end `/articles/manage` route or hide it from ordinary authors. The C-end routes and Admin SPA use different server entry points, but the ownership rule is the same:

```text
USER                manages own articles
ADMIN / SUPER_ADMIN also manage all articles
```

## Status semantics

```text
401  unauthenticated or token invalid → clear login state
403  authenticated but unauthorized → keep login state
```

Do not redirect to login or clear tokens because a request returned 403.

## Server authority

The service layer checks:

```text
authentication
role
ownership
resource status
visibility
```

Public APIs expose only `PUBLISHED + PUBLIC` resources. A hidden button is not authorization.

## Cookie boundaries

```text
BC_TOKEN        ordinary login state
BC_ADMIN_TOKEN  admin cross-subdomain capability
```

Admin tokens must not be written to localStorage. Front-end requests use `credentials: "include"`. Do not manually read tokens from localStorage to build an Authorization header.

## Token/account controls

```text
JWT secret only from JWT_SECRET environment variable
tokenVersion revokes old tokens after password change/ban/admin action
ordinary user token TTL: 24h
admin token TTL: 2h
2FA challenge token: scope=2fa, short-lived, not valid for business APIs
```

## Stop conditions

- If a change touches roles, resource visibility, public routes, or cookie boundaries, update the corresponding architecture document or add an ADR.
- If behavior conflicts with `invariants.md`, stop before editing.
- Never paste tokens, cookie values, TOTP secrets, or AccessKeys into a skill, issue, chat, or commit.

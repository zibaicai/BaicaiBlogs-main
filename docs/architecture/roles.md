# 角色模型

## 角色

```text
USER
ADMIN
SUPER_ADMIN
```

## 登录规则

```text
USER        可以登录控制台
ADMIN       可以登录控制台
SUPER_ADMIN 可以登录控制台
```

登录后根据角色进入不同工作区，而不是在登录阶段拒绝普通用户。

## 能力矩阵

| 能力 | USER | ADMIN | SUPER_ADMIN |
|---|---:|---:|---:|
| 登录控制台 | ✓ | ✓ | ✓ |
| 管理自己的文章 | ✓ | ✓ | ✓ |
| 管理自己的说说 | ✓ | ✓ | ✓ |
| 管理自己的项目 | ✓ | ✓ | ✓ |
| 管理自己的相册 | ✓ | ✓ | ✓ |
| 修改个人资料 | ✓ | ✓ | ✓ |
| 查看全站内容 | ✗ | ✓ | ✓ |
| 内容审核 / 举报处理 | ✗ | ✓ | ✓ |
| 用户管理 | ✗ | ✓ | ✓ |
| 系统配置 | ✗ | ✗ | ✓ |
| 内部存档 | ✗ | ✗ | ✓ |
| 隐私审计 | ✗ | ✗ | ✓ |
| IP 封禁 | ✗ | ✗ | ✓ |
| 超级管理员授权 | ✗ | ✗ | ✓ |

更细的权限以服务层校验为准，不以隐藏菜单作为授权。

“管理自己的文章”包括：

```text
DRAFT / PRIVATE / PUBLISHED 的所有权校验
作者可编辑、删除、提交、撤回自己的文章
管理员的全站管理能力是额外能力
```

公开访问仍然只允许：

```text
PUBLISHED + PUBLIC
```

## C 端文章管理入口

```text
/articles/manage
  未登录：404
  USER：/api/me/articles → 本人文章
  ADMIN / SUPER_ADMIN：/api/admin/articles → 全站文章

/articles/manage/[slug]
  未登录：404
  USER：本人文章详情
  ADMIN / SUPER_ADMIN：全站文章详情

Admin SPA /articles
  USER / ADMIN / SUPER_ADMIN 均可访问
  请求 /api/me/articles，由服务端按角色决定返回范围
```

C 端 `/articles/manage` 不是管理员专用页。不能给它增加仅管理员可访问的前端或服务端守卫。


## API 命名空间目标

```text
/api/me/**       任意已登录用户
/api/admin/**    ADMIN / SUPER_ADMIN
/api/super/**    SUPER_ADMIN
```

`/api/admin/**` 不能继续采用“路径一刀切”的授权方式。

以下这类接口必须允许普通用户访问，或迁移到 `/api/me/**`：

```text
/api/admin/posts/mine
/api/admin/moments/mine
/api/admin/projects/mine
/api/admin/albums/mine
/api/admin/profile
```

## 当前迁移状态

截至 2026-12-31，后端仍存在：

```text
/api/admin/** -> hasAnyRole(ADMIN, SUPER_ADMIN)
```

`/api/me/**` 已用于普通登录用户的个人工作区，例如：

```text
/api/me
/api/me/articles
/api/me/comments
/api/me/notifications
```

因此“普通用户请求自己的数据也会被 403”目前只适用于仍留在 `/api/admin/**` 下的旧个人接口，不再适用于已迁移的文章、评论、通知和个人资料接口。`/articles/manage` 已按角色选择 `/api/me/articles` 或 `/api/admin/articles`。

后续需要：

1. 将个人接口迁移到 `/api/me/**`，或按接口单独授权。
2. 控制台首页按角色请求对应概览。
3. `USER` 不请求管理员专属概览。
4. 403 不清除登录态，不强制退出。

## 前端路由目标

| 路由 | 允许角色 |
|---|---|
| `/` 控制台首页 | USER / ADMIN / SUPER_ADMIN |
| `/articles` | USER / ADMIN / SUPER_ADMIN，数据按角色和所有权过滤 |
| `/posts` | 所有用户，数据按所有权过滤 |
| `/moments` | 所有用户，数据按所有权过滤 |
| `/projects` | 所有用户，数据按所有权过滤 |
| `/gallery` | 所有用户，数据按所有权过滤 |
| `/reports` | ADMIN / SUPER_ADMIN |
| `/privacy` | SUPER_ADMIN |
| `/ip-bans` | SUPER_ADMIN |
| `/archives` | SUPER_ADMIN |
| `/settings` | ADMIN / SUPER_ADMIN |

## 401 与 403

```text
401
未登录或登录失效
→ 清理登录态
→ 跳转登录

403
已登录但无权限
→ 保留登录态
→ 展示无权限提示
→ 不跳登录
```

这条规则适用于控制台和 C 端管理页面。

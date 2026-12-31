# ADR-0005：文章目录复用与公开/管理路由分离

- 状态：已采纳
- 日期：2026-11-03

## 背景

管理目录曾另写一套卡片列表，与公开目录逐渐分叉。

同时，公开详情和私有详情混用同一 URL 会让缓存和权限边界复杂。

## 决策

```text
/articles/[slug]           只返回 PUBLISHED + PUBLIC
/articles/manage/[slug]    已登录作者的私有/草稿详情（USER 本人，ADMIN 全站）
/articles/manage           已登录作者的目录（USER 本人，ADMIN 全站）
```

目录复用：

```text
ArticleDirectory
DirectoryExplorer
ArticleCard
```

管理目录只增加：

```text
草稿
私有
公众号
状态标识
管理链接
```

公开目录保持公开缓存和 SEO。

## 后果

- 目录 UI 不再分叉。
- 公开页面可缓存。
- 私有页面 `private, no-store` + `noindex`。
- 普通作者在 C 端有本人管理目录；管理员在同一路由看到全站目录。

## 实现校正（2026-12-31）

原始决策只描述了管理员全站目录；后续实现也允许普通作者使用 `/articles/manage` 管理本人文章。仍然复用同一套目录和卡片，不新增第二套 UI；数据范围由服务端按角色筛选。

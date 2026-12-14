# 架构文档

本目录记录项目的长期架构契约，而不是临时实现细节。

## 阅读顺序

1. [架构设计理念与解耦方案](./design-philosophy.md)
2. [产品与边界](./product.md)
3. [角色模型](./roles.md)
4. [不可违反的规则](./invariants.md)
5. [资源模型](./resources.md)
6. [前端架构](./frontend.md)
7. [后端架构](./backend.md)
8. [运维与发布](./operations.md)
9. [云服务器使用手册](../operations/server-manual.md)
10. [ADR 决策记录](./adr/)

## 文档职责

| 文档 | 回答的问题 |
|---|---|
| `design-philosophy.md` | 为什么这样分层，如何避免耦合和屎山 |
| `product.md` | 这个产品是什么，谁是用户，边界在哪里 |
| `roles.md` | 谁能做什么，API 如何分层 |
| `invariants.md` | 哪些规则不能违反 |
| `resources.md` | 内容资源的所有者、状态、可见性和生命周期 |
| `frontend.md` | 页面、组合组件、基础组件如何分层 |
| `backend.md` | 控制器、服务、认证、授权如何组织 |
| `operations.md` | 如何构建、发布、回滚和轮换凭据 |
| `server-manual.md` | 新服务器如何初始化、加固、部署、备份和响应事件 |
| `adr/` | 为什么做出某个关键决策 |

## 维护原则

- 架构文档优先于对话记忆。
- 代码和文档冲突时，先确认真实产品意图，再同步修正两者。
- 关键决策用 ADR 追加记录，不覆盖历史。
- 文档保持短小、可执行，不写成宣传材料。

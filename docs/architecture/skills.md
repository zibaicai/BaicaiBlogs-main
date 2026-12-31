# 项目 Skills 与通用化规则

本文记录本仓库 `.dsh/skills/` 的使用边界，以及将来提取通用 Skill 时必须满足的条件。

## 当前项目 Skills

```text
baicai-blog-development    前端、后端、内容模块、权限、共享视觉组件
baicai-cloud-operations    服务器、发布、回滚、凭据、备份、事件响应
```

这两个 Skill 是**项目 Skill**，允许包含 BaicaiBlogs 特有的路径、角色、组件和服务名。

- DSH 从会话 cwd 向上寻找 `.git`，再扫描项目根的 `.dsh/skills/<name>/SKILL.md`。因此这些 Skill 只在以本仓库为工作区的会话中生效。
- 不要把项目 Skill 原样复制到用户级目录或其他项目；需要复用时应先按下面的规则提取通用方法。
- 仓库文档和测试是事实来源。Skill 与文档冲突时先停下来修正，不得让 Skill 覆盖硬规则。

## 优先级

```text
仓库文档 / 测试
> 项目 Skill
> 通用 Skill
> 一般实践
```

通用 Skill 只能提供流程和检查方法，不能替项目创造需求。项目没有某种能力时，相关规则分支应标记为不适用并跳过，而不是要求 Agent 补建该能力。

## 项目 Skill 与通用 Skill 的分工

| 内容 | 放置位置 |
|---|---|
| 具体路径、组件名、角色名、Cookie 名、服务名、真实命令 | 项目 Skill / 项目文档 |
| 如何识别共享组件、路由和权限边界 | 通用 Skill |
| 如何选择验证命令、记录证据、处理冲突 | 通用 Skill |
| 服务器地址、目录、发布门槛、事故处置顺序 | 项目 Skill / 运维手册 |

## 通用 Skill 提取条件

先从两个项目 Skill 的真实使用中积累案例，再提取通用版本。不要先把常识包装成“通用 Skill”，再把项目事实留在原地。

提取前检查：

```text
1. 至少被一个真实任务验证过，并记录了失败模式
2. 一个 Skill 只覆盖一类任务，不写大而全的检查表
3. description / whenToUse 写清适用场景和不适用场景
4. 删除项目名、路径、域名、角色名、Cookie 名、组件名和真实命令
5. 开头先探测项目能力，再决定哪些分支生效
6. 项目能力不存在时跳过，不得为了满足 Skill 新建能力
7. 每条硬规则都能说明触发条件和停止条件
```

建议按能力拆成窄 Skill，例如：

```text
ui-change-safety
authz-change-safety
release-safety
credential-incident-response
```

不要做成笼统的 `all-development-safety`。领域明确，触发才会准确。

## 能力探测模板

通用 Skill 在应用规则前先检查：

```text
项目是否已有样式/组件系统
是否有认证、角色或权限模型
是否有路由和受保护页面
是否有后台或控制台
是否有后端 API
是否有构建、测试和可用的验证命令
项目的权威文档在哪里
```

规则必须写成条件式：

```text
如果项目有权限系统：先读取项目授权规则。
如果项目没有认证系统：不要假设存在登录、角色或管理员。
如果项目没有共享组件系统：只要求改动范围局部一致，不新建组件框架。
```

禁止把“项目没有 X”当作违规，也禁止为了满足通用 Skill 引入新的系统。

## 通用 Skill 验收

```text
[ ] YAML frontmatter 可解析，name/description 合法
[ ] references 全部存在，命令不是编造的
[ ] 在缺少后台、权限、路由或后端的项目中不会触发无关约束
[ ] 没有项目指纹、Secret、真实域名或账号
[ ] 至少记录一次无 Skill 的基线行为和一次带 Skill 的回归结果
[ ] 明确区分已运行验证与未运行验证
```

结构校验和静态检查不等于行为验证；没有真正运行过的构建、测试或审计不得写成通过。

## 行为验证记录（2026-12-31）

验证环境：

```text
DSH 0.4.0-rc.2
profile: headless
model: deepseek-account / deepseek-flash
cwd: BaicaiBlogs 仓库根目录
permission: read-only；approval: never
```

DSH 的 headless profile 默认禁用 `credentials`、`authorization` 和 `deepseek-account`。本轮使用只对单次命令生效的 `--patch` 重新启用它们并切换到已有账号模型，验证期间未修改 profile 文件；所有任务均为只读。

验证结果：

1. **可用目录**：真实模型会话中可以看到 `baicai-blog-development` 与 `baicai-cloud-operations`。
2. **卡片间距场景自动触发**：提示词只描述普通用户文章管理列表的卡片间距问题，没有点名 Skill。首个工具调用是 `skill {"name":"baicai-blog-development"}`，随后读取 AGENTS、架构规则、卡片组件和 CSS、验证脚本以及三个 references，最终定位到共享卡片渲染链，并说明共享几何约定和停止条件。
3. **AccessKey 场景自动触发**：首个工具调用是 `skill {"name":"baicai-cloud-operations"}`，随后读取事故参考、服务器手册、运维架构文档和部署参考。回答按照“先禁用、保全证据、确认归属、审计、轮换”的顺序，并明确证据不足时不能推断 Key 未被使用或主机已干净。
4. **无 Skill 基线**：在临时 detached worktree（commit `61ac9dd`）中移除 `.dsh/skills`、`AGENTS.md` 的项目 Skills 段落和 `docs/architecture/skills.md`，然后使用相同模型、相同只读提示词。该会话没有项目 Skill 可见，但仍通过 AGENTS 和架构文档找到了正确页面、共享组件和卡片契约。因此这是一次单样本观察，不能据此声称 Skill 是完成任务的必要条件；本轮可确认的 Skill 价值是明确入口、统一阅读顺序、按需加载 references 和显式停止条件。
5. **项目隔离**：FileSystemSkillProvider 从 BaicaiBlogs 根目录发现两个项目 Skill；从 VulnArk 和上述 baseline worktree 发现 0 个 Baicai Skill。

验证边界：

```text
自动发现与自动触发：通过
两个 Skill 的主要流程：通过
无 Skill 基线：执行了一次卡片任务
多次采样/统计性行为评估：未执行
AccessKey 场景的无 Skill 基线：未执行
```

后续如果要求更强的行为证据，应增加任务数量和多轮采样，而不是把这次单样本结果当成普遍结论。

## 通用 Skill 候选验证记录（2026-12-31）

候选路径：

```text
.dsh/generic-skills/ui-change-safety/
```

该目录不是 DSH 的项目 Skill 根；候选不会被 BaicaiBlogs 会话自动加载。当前也没有创建独立的 Skills Git 仓库，这里只是仓库内的候选暂存区。

验证方法：

- 在临时测试项目中通过 `.dsh/skills/ui-change-safety` 安装候选。
- 测试项目是纯静态 UI：无后端、无认证/登录、无角色/权限、无前端路由、无管理后台、无部署流程。
- 测试项目有共享 `src/components/Card.js`、`styles/card.css` 和一个只做静态源码检查的 `npm run check:card`。

结果：

1. **发现隔离**：FileSystemSkillProvider 在 BaicaiBlogs 根目录仍只发现两个项目 Skill；测试项目只发现 `ui-change-safety`。
2. **自动触发**：提示词只描述卡片间距问题，没有点名 Skill。首个工具调用是 `skill {"name":"ui-change-safety"}`，随后读取项目说明、组件、样式、检查脚本和两个复用页面。
3. **能力门槛**：模型明确指出项目没有鉴权、角色权限、路由、后端 API、管理台等能力，本任务不涉及，也不需要引入这些系统。
4. **验证边界**：模型只列出真实存在的 `npm run check:card`，说明它是静态源码检查，不能证明渲染间距或两行内容不裁切；没有编造构建、浏览器测试或其他命令。
5. **无 Skill 基线**：在同一测试项目的临时 worktree 中移除 `.dsh/skills` 后，使用相同模型、相同只读提示词。没有 Skill 可见时，模型仍正确找到了共享样式 token 和静态检查，也没有引入不存在的能力。该单样本结果说明当前项目说明和任务本身已经足够清晰，不能据此宣称 Skill 是完成任务的必要条件。

状态：

```text
合成无能力项目验证：通过
真实非 Baicai 项目使用：ToolManager、safety_code 两个项目通过
独立 Skills 仓库/分发：尚未创建
```

候选已在两个真实非 Baicai 项目中完成只读验证。它仍留在暂存区，不全局安装；独立仓库和更长期的真实使用仍是后续事项。

### 真实项目验证（2026-12-31）

两次验证都通过临时 worktree 安装候选 Skill，未修改来源项目，模型只读执行。

| 真实项目 | 特征 | 验证结果 |
|---|---|---|
| ToolManager（commit `db5558e`） | Vue 3 + Tauri，共享 `ToolCard.vue`，没有 Vue Router | 前两步是项目目录探索，第三步自动加载 `ui-change-safety`。定位到 `ToolCard.vue` 是卡片几何唯一所有者，区分了 `ToolGrid.vue` 的外部网格间距和 `SearchPalette.vue` 的独立列表；发现“描述为空时是否保留两行占位”与历史行为冲突并主动停在确认点；只列出真实存在的构建/Tauri/人工验证路径，未要求补建路由、鉴权或后台。 |
| safety_code / `safety-gui/frontend`（commit `01d813f`） | Vue 3 + Element Plus，共享 `StatCard.vue` / `SystemCard.vue`，存在前端路由、后端 API、权限入口和写开关约束 | 首个工具调用自动加载 `ui-change-safety`。读取共享组件、token、AGENTS、前后端架构、组件契约和检查脚本后，定位到两个 primitive 的外内边距/标题行结构/纵向间距差异；要求先核对项目已有的 token 与组件契约，并指出静态检查不能证明视觉一致性。明确路由、API、权限/写开关均不受本次卡片几何修改影响，不应扩大范围；尚未实现的登录/角色能力在项目文档中属于计划目标，未被当成缺陷或要求补建。 |

这两次真实项目验证覆盖了：

```text
没有路由的桌面前端
有路由、API、权限入口的前端
共享组件与项目自有设计 token/契约并存
能力存在但与本任务无关时保持范围不扩张
能力尚未实现时视为项目事实，而不是要求补建
```

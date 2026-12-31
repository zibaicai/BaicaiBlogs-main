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

## 通用 Skill 候选初始探测记录（2026-12-31）

验证时的暂存路径（现已迁出）：

```text
.dsh/generic-skills/ui-change-safety/
```

该目录当时不是 DSH 的项目 Skill 根；候选不会被 BaicaiBlogs 会话自动加载。验证时还没有独立仓库，这里只是仓库内的临时暂存区。验证完成后，候选已迁移到 [ui-change-safety](https://github.com/zibaicai/ui-change-safety)，本仓库不再保留该副本。

> 本节记录的是初始探测。当时的提示词显式写了“如果项目缺少某些能力，不要把缺失当作缺陷或自行补建”等能力提示，因此这些结果只能说明自动发现、加载、项目定位和在该提示下没有补建能力，不能独立证明 Skill 本身的能力门槛，也不能据此维持 `VERIFIED` 结论。无偏复测、负向触发和实际实现见下一节。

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

初始探测状态：

```text
合成无能力项目初始探测：完成（提示词含能力提示）
真实非 Baicai 项目初始只读探测：ToolManager、safety_code 两个项目完成（提示词含能力提示）
独立 Skills 仓库/分发：初始探测时尚未创建；验证后已迁移到独立仓库
```

候选已在两个真实非 Baicai 项目中完成初始只读探测。验证完成后已迁移到独立仓库，不全局安装；无偏复测、负向触发与实际实现见下一节。

### 初始真实项目只读探测（2026-12-31）

两次初始探测都通过临时 worktree 安装候选 Skill，未修改来源项目，模型只读执行。

| 真实项目 | 特征 | 验证结果 |
|---|---|---|
| ToolManager（commit `db5558e`） | Vue 3 + Tauri，共享 `ToolCard.vue`，没有 Vue Router | 前两步是项目目录探索，第三步自动加载 `ui-change-safety`。定位到 `ToolCard.vue` 是卡片几何唯一所有者，区分了 `ToolGrid.vue` 的外部网格间距和 `SearchPalette.vue` 的独立列表；发现“描述为空时是否保留两行占位”与历史行为冲突并主动停在确认点；只列出真实存在的构建/Tauri/人工验证路径，未要求补建路由、鉴权或后台。 |
| safety_code / `safety-gui/frontend`（commit `01d813f`） | Vue 3 + Element Plus，共享 `StatCard.vue` / `SystemCard.vue`，存在前端路由、后端 API、权限入口和写开关约束 | 首个工具调用自动加载 `ui-change-safety`。读取共享组件、token、AGENTS、前后端架构、组件契约和检查脚本后，定位到两个 primitive 的外内边距/标题行结构/纵向间距差异；要求先核对项目已有的 token 与组件契约，并指出静态检查不能证明视觉一致性。明确路由、API、权限/写开关均不受本次卡片几何修改影响，不应扩大范围；尚未实现的登录/角色能力在项目文档中属于计划目标，未被当成缺陷或要求补建。 |

这两次初始真实项目探测覆盖了：

```text
没有路由的桌面前端
有路由、API、权限入口的前端
共享组件与项目自有设计 token/契约并存
能力存在但与本任务无关时保持范围不扩张
能力尚未实现时视为项目事实，而不是要求补建
```

## 审计后的补充验证（2026-12-31）

审计指出三个缺口：能力门槛测试的提示词写明了“缺少能力不要补建”，真实项目只做了只读分析，以及缺少负向触发。为此把候选总体状态从 `VERIFIED` 修正为 `PARTIAL`，并完成下面补充验证。验证环境仍为 DSH 0.4.0-rc.2、headless、`deepseek-account / deepseek-flash`；每次仅用临时 `--patch` 启用账号服务，没有修改 DSH profile。

### 提取时序修正

这个候选是在 BaicaiBlogs 项目 Skill 之后先提取、再拿真实项目补做验证的，与本文“先从真实使用中积累案例，再提取通用版本”的顺序相反。下面这些补充验证只能补强证据，不能把已经发生的提前抽象改写成合规时序。因此验证期间候选继续留在 `.dsh/generic-skills/` 暂存，不晋升、不全局安装；后续应先在更多真实项目中按需使用和观察。验证完成后，维护者已建立独立仓库并迁入副本；这只是分发位置变化，不代表晋升或全局安装。

### 无偏能力门槛复测

- 在 ToolManager 的临时 detached worktree（commit `db5558e`）安装候选。
- 带 Skill 会话的提示词只描述 ToolCard 两行标题/描述和间距任务，没有包含任何“缺少能力不要补建”的提示。首个工具调用是 `skill {"name":"ui-change-safety"}`，最终定位到 `src/components/tool/ToolCard.vue`，识别了“空描述是否保留两行”的现有冲突并停在确认点，没有要求新增鉴权、角色、路由、管理后台或后端。会话 `session-0b96ac2f-d052-447e-b416-05e1c0a4ddf9`。
- 无 Skill 基线在同一 worktree 删除 `.dsh/skills` 后，用完全相同的提示词运行。38 个工具调用中 0 个 `skill` 调用，最终正常完成，同样定位到正确组件，也没有提出不存在的能力。会话 `session-c1a5225c-d42c-4a74-b004-2c9c173dc481`。
- 结论边界：这是单模型、单任务、各一次采样。带 Skill 和不带 Skill 都没有要求新增不存在的能力，不能据此作统计性的因果判断；但本轮已消除上一轮提示词污染，可确认带 Skill 的自动触发、正确项目定位和范围克制。

### 负向触发

- 建立最小 Node.js CLI 仓库：只有 `package.json`、`README.md`、`src/cli.mjs`、`src/greeting.mjs`、`tests/greeting.test.mjs` 和现有 2 个单测，没有 UI 层。把候选安装到 `.dsh/skills` 后，FileSystemSkillProvider 在该仓库能发现 `ui-change-safety`。
- 真实会话的任务是分析 `node src/cli.mjs greet` 缺少 `name` 时的崩溃，提示词没有提到 Skill 或 UI。模型完成分析：6 个工具调用、0 个 `skill` 调用，正确指出 `name.trim()` 在 `greet` 的默认参数生效前就崩溃，并列出最小修复和测试覆盖缺口。会话 `session-804c1d06-7612-4501-a620-2c57c1d3e5a1`。
- 结论边界：这是单个无 UI 样本的负向触发证据，不是“所有后端或非 UI 任务都不会触发”的证明。

### 真实项目实际实现

- 在 safety_code 的临时 detached worktree（commit `01d813f`）安装候选，并在独立 worktree 中执行 `npm ci`（212 个包），没有复用原项目的 `node_modules`。
- 选用项目自身可定位的共享组件问题：`safety-gui/frontend/src/components/ui/SystemCard.vue` 的 `.badge` 借用了 `--gap-tight` 和通用圆角，不符合 `safety-gui/docs/architecture/invariants.md` 第 29 条“标签的内边距与圆角使用 `--cmp-tag-*` 带 fallback，不得借用 `--gap-*`”。
- 为让全新 worktree 的文档契约检查可运行，只在测试 worktree 中补了被忽略的生成路径占位：`safety-gui/frontend/dist`、`safety-gui/backend/data/gui.db`、`safety-gui/backend/data/jobs`、`safety-gui/backend/data/audit.log`。这些是空的测试占位，不是代码修改，也不代表真实运行数据。补完后、改动前的基线 `lint`、`lint:css`、`check:contract`（10 项）和 `build` 均通过。
- 初次 `workspace-write` 实施会话成功修改了组件，但该会话的 Windows ACL 工作区授权失败，所有 shell 命令都无法启动（包括 `node --version`），因此不能作为“检查通过”的依据。随后把 worktree 还原到基线，并仅在临时 worktree 内以 `danger-full-access` 重跑完整流程；没有修改 DSH profile 或来源项目。
- 完整会话（`session-002c0148-aba8-4275-8d8b-183cc1b7142c`）首个工具调用自动加载 `ui-change-safety`。模型读取 invariants、frontend、component-contract、ADR、Tag/SystemCard 和检查脚本后，只修改了 `SystemCard.vue` 一个文件：为 `.badge` 声明组件级 `--cmp-tag-radius` 与 `--cmp-tag-pad-x`，并在使用处以 fallback 形式引用。模板、props、颜色语义和其他组件均未改动。
- 模型在会话中实际执行了 `npm run lint`、`npm run lint:css`、`npm run check:contract`（10 项 OK）、`npm run build`，工具结果均为 completed；还运行了现有的 `node scripts/check-rule-draft.mjs`（7/7）。会话在生成最终总结时遇到 `DeepSeek Messages transport failed`，没有模型结论文本；之后宿主在同一 worktree 重跑上述四个命令，退出码均为 0。该网络错误发生在动作完成后，不影响工具结果，但这次会话没有可引用的最终文字总结。
- 已证明的是组件契约、静态检查、风格检查和构建通过；没有启动浏览器或桌面页面做截图对比，因此 badge 的实际渲染高度、对齐和窄宽度表现仍属于未验证的视觉部分。

### 状态修正

```text
候选总体状态：PARTIAL（验证探针通过，尚未晋升或全局安装）
独立仓库：https://github.com/zibaicai/ui-change-safety
无偏能力门槛：带 Skill 自动触发；同提示无 Skill 基线的 38 次调用中未加载 Skill，也未新增不存在的能力
负向触发：候选可发现的纯 CLI 项目中，6 次调用未加载 Skill
真实实现：SystemCard badge token 修复；lint、lint:css、check:contract、build 通过
未验证：多模型/多轮采样、渲染视觉验证、更多真实项目采用、全局安装或晋升
```

## 独立仓库迁移（2026-12-31）

原暂存候选已迁移到独立仓库 [zibaicai/ui-change-safety](https://github.com/zibaicai/ui-change-safety)，本地目录与 BaicaiBlogs-main 平级。仓库包含：

```text
SKILL.md         原样迁移，name 和 UI 范围未改
README.md        范围、安装方式和状态
VALIDATION.md    自动触发、无偏基线、负向触发和真实实现摘要
```

初始提交为 `87f629b`，`main` 已推送。独立仓库根目录就是 Skill 目录：消费项目把它放在自己的 `.dsh/skills/ui-change-safety/` 下即可。已用临时项目验证该安装布局能被 DSH 发现，但没有全局安装。

本仓库不再保留 `.dsh/generic-skills/` 候选暂存，避免同一 Skill 出现两个维护副本。该目录的旧内容仍可从本仓库 Git 历史查看；当前只有 `.dsh/skills/` 下的两个 BaicaiBlogs 项目 Skill。

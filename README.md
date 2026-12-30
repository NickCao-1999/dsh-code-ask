<div align="center">

# 代码问问

**在 DeepSeek Harness 右下角，选中代码就能问。**

一个面向 DeepSeek Harness 的 Web 插件：在代码预览旁打开「代码问问」悬浮窗，读取当前文件与选中片段，通过 Harness 的 LLM 服务，以资深程序员的视角回答函数用法、参数选项和注意点。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![DeepSeek Harness Plugin](https://img.shields.io/badge/DeepSeek%20Harness-Plugin-4D6BFE.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![Platform: Web](https://img.shields.io/badge/Platform-Web-0EA5E9.svg)](#安装)

<p>
  <a href="#安装"><b>安装</b></a>
  &nbsp;·&nbsp;
  <a href="#配置模型"><b>配置模型</b></a>
  &nbsp;·&nbsp;
  <a href="#使用"><b>使用</b></a>
  &nbsp;·&nbsp;
  <a href="#工作原理"><b>工作原理</b></a>
  &nbsp;·&nbsp;
  <a href="#常见问题"><b>常见问题</b></a>
</p>

</div>

## 为什么是「代码问问」

阅读代码时，最常出现的疑问往往很小：这个函数怎么调用？参数还能填什么？这一行和上下文是什么关系？切换到主对话窗口提问，会打断当前阅读节奏。

「代码问问」把这个问题入口固定在页面右下角：它知道你正在看哪个文件、选中了哪段代码，并把问题直接交给 DeepSeek Harness 已经配置好的模型路由。

- **默认跟随 DSH 模型**：插件不写死 provider / model；未单独配置时使用 DeepSeek Harness 的默认模型（`agent-default-model`），也可以在 profile 中为插件单独指定。
- **不是 Skill**：角色提示词、输出 schema 和模型调用都固定在 Host 插件里，不依赖会话中的 Skill。
- **不保存密钥**：模型调用走 `ctx.llm`，凭据由 DeepSeek Harness 自己管理。

## 功能一览

| 能力 | 说明 |
| --- | --- |
| **`</>` 悬浮入口** | 右下角固定按钮，图标 `</>` + 文字「代码问问」，点击展开问答窗口 |
| **代码上下文** | 自动检测右侧栏正在预览的代码文件，并读取当前文件作为上下文 |
| **选区上下文** | 选中代码后以绿色框展示「选择内容：」，提问时自动附带该片段 |
| **直接询问** | 即使打开了代码文件，也可以切换到「直接询问」忽略文件与选区 |
| **智能发送** | 输入框有内容，或存在有效选区时可发送；输入为空但有选区时默认询问「解释选中的代码」 |
| **结构化回答** | 通过 `report_answer` 工具 schema 约束输出：总体结论 + 按函数/API 罗列的条目 |
| **Markdown 渲染** | 支持标题、列表、粗体、行内代码、代码块、链接、引用等 |
| **对话控制** | 停止生成时通过 `AbortSignal` 取消 Host 侧正在进行的模型请求；支持清空对话、放大/还原、收起 |

## 安装

**环境要求**：DeepSeek Harness 的 `web` profile，且当前版本提供 `webServer`、`slots`、`llm` 服务。

### 从 GitHub 安装（推荐）

```bash
dsh plugin --profile web add github:NickCao-1999/dsh-code-ask
```

安装后重启 DSH Web profile：

```bash
dsh web
```

页面加载后，右下角会出现「代码问问」。仓库已包含预构建的 `lib/`，无需额外构建步骤。

> [!IMPORTANT]
> 本插件**不内置任何模型**。未单独配置时，自动使用 DeepSeek Harness 的默认模型；如果想为插件指定其他 `provider` / `model`，请看下一节。

<details>
<summary>从本地源码安装</summary>

```bash
git clone https://github.com/NickCao-1999/dsh-code-ask.git
cd dsh-code-ask
dsh plugin --profile web add .
```

安装后同样需要重启 DSH Web profile。也可以直接指定本地路径：

```bash
dsh plugin --profile web add file:<仓库绝对路径>
```

</details>

<details>
<summary>卸载</summary>

```bash
dsh plugin --profile web remove dsh-code-ask
```

</details>

## 配置模型

插件本身**不写死任何 provider / model**，也**不保存 API Key**。它通过 `ctx.llm` 调用 DeepSeek Harness 的 LLM 服务，并按以下优先级选择模型：

1. profile 的 `cordis.patch.yml` 中为 `dsh-code-ask` 设置的 `config.provider` / `config.model`；
2. 未单独设置时，使用 DeepSeek Harness 当前的默认模型（`agent-default-model`）。

通常不需要任何额外配置：打开悬浮窗后，底部会显示当前生效的模型。

### 方式一：让 DeepSeek Harness 帮你配置（可选）

如果希望为插件单独指定模型，或者把当前默认模型固定到插件配置中，直接在当前会话中发送下面这段提示词：

```text
请帮我配置 dsh-code-ask 插件的模型路由：先读取当前 DeepSeek Harness 的默认 provider 和 model，并确认它们可用（不要猜测，不要打印任何密钥）；然后编辑 $DSH_HOME/profiles/web/cordis.patch.yml，在不删除其他配置的前提下，加入或更新 id 为 dsh-code-ask 的条目，把它的 config.provider 和 config.model 分别设为该 provider 和 model；确认 YAML 合法并让配置生效，如果当前 profile 无法热重载，请提示我重启 web profile。不要修改插件源码，也不要把任何 API Key 写进配置文件。
```

DeepSeek Harness 会读取当前默认模型并完成配置，无需手动编辑 YAML。若安装到了非 `web` profile，把提示词中的 `web` 换成对应 profile 名称即可；如果想指定其他模型，在提示词末尾补一句 `provider 用 xxx，model 用 yyy`。

### 方式二：手动配置（可选）

在 `$DSH_HOME/profiles/<profile>/cordis.patch.yml` 的顶层数组中，加入或更新：

```yaml
- id: dsh-code-ask
  config:
    provider: <provider>
    model: <model>
```

如果该文件整体使用行内风格（`[ ... ]`），则写为：

```yaml
{ id: dsh-code-ask, config: { provider: <provider>, model: <model> } }
```

说明：

- **不配置也可以使用**：没有 `dsh-code-ask` 条目时，插件跟随 `$DSH_HOME/settings.yaml` 的 `agent-default-model`。
- 一旦配置了 `config.provider` 与 `config.model`，它们优先于 DSH 默认模型；`provider` 与 `model` 需与当前可用的模型路由一致。
- **保留文件中已有的其他条目**，只在顶层数组中加入或更新 `dsh-code-ask`。只想恢复跟随默认模型时，删除该条目的 `config`（或整个条目）。
- `provider` 对应的 API Key 由 DeepSeek Harness 的凭据存储或环境变量管理，**不要写进 `cordis.patch.yml`**。
- `patchReload: live` 的 profile 通常会自动应用修改；若未生效，重启对应的 DSH profile。
- 插件自带的 `cordis.patch.yml` 只负责插入插件行，不带 `config`；模型配置由用户 patch 层或 DSH 默认模型提供。

> 只有插件配置和 DSH 默认模型都不可用时，悬浮窗才会提示「尚未配置模型」。

## 使用

1. 在右侧栏打开一个代码文件预览（不是必须，但能提供上下文）。
2. 点击右下角 **`</>` 代码问问** 展开窗口。
3. 在代码预览中选中一段代码，绿色框会显示「选择内容：」；也可以不选。
4. 输入问题后按 **Enter** 发送，**Shift+Enter** 换行。

发送规则：

| 当前状态 | 结果 |
| --- | --- |
| 输入框有内容 | 发送输入的问题；代码上下文模式下会同时携带选中片段或当前文件 |
| 输入框为空，且有选区 | 发送默认问题「解释选中的代码」 |
| 输入框为空，无选区 | 发送按钮禁用，无法发送 |
| 开启「直接询问」 | 忽略文件与选区，只发送输入内容；输入为空时不可发送 |

窗口顶部可以切换「直接询问 / 恢复上下文」，右侧按钮可以清空对话、放大或收起。

## 回答格式

角色提示词与输出 schema 固定在 Host 侧：模型是「资深程序员」，提示词强制模型**每次回答必须且只能调用一次 `report_answer`** 提交最终答案，禁止用普通文本直接回答；回答要求简单、精炼、直接，并且**不输出示例**。

结构化输出通过 `report_answer` 工具提交：

| 字段 | 内容 | 约束 |
| --- | --- | --- |
| `summary` | 总体结论 | 用一两句话说明，不要复述条目内容 |
| `items` | 按函数/API 罗列的条目 | 按代码中出现的函数/方法/API 罗列 |
| `items[].name` | 函数、方法或 API 名称 | 如 `matplotlib.use`、`DataFrame.head` |
| `items[].usage` | 调用形式、用途与关键行为 | 说明完整，不截断句子 |
| `items[].options` | 参数常见可填值或模式 | 每项包含 `value` 与 `meaning` |
| `items[].note` | 调用时机、依赖或返回值等注意点 | 保留必要信息 |
| `references` | 可选的 `file:line` 引用 | 可为空 |

Host 侧不对 `summary`、`usage`、`options`、`note`、`references` 做长度截断，也不丢弃模型返回的额外条目，模型提交的内容会完整展示。

模型调用成功后**不会为了 schema 再发第二次请求**：如果模型没有调用 `report_answer` 或参数不合法，插件直接把完整的流式文本作为回退展示（不截断）；如果连文本也没有，才显示「模型未返回符合 schema 的结构化答案」。最终结果渲染为 Markdown。

上游模型返回短暂的限流或过载错误（例如 Z-AI 的 HTTP 429 / code 1305、1302）时，插件会自动重试最多 2 次；重试间隔优先使用上游给出的 `providerRetryAfterMs`，否则使用短退避。仍失败时会显示带错误码的提示；余额不足、用量上限、鉴权失败等不可重试错误会直接显示。

## 工作原理

```text
dsh-code-ask/
├── package.json          # 声明 dsh.bundle 与 dsh.client
├── cordis.patch.yml      # 插入 dsh-code-ask 插件行（不含模型配置）
├── lib/
│   ├── index.js          # Host 半侧：HTTP 路由、读取文件、调用 LLM、解析 schema
│   └── client.js         # 浏览器半侧：客户端 bundle、悬浮窗 UI、Markdown 渲染
├── README.md
├── LICENSE
└── .gitignore
```

### Host 半侧

`lib/index.js` 通过 `ctx.webServer` 注册四个同源 JSON 路由：

- `POST /api/code-ask/config`：查询当前生效模型（插件配置或 DSH 默认模型）
- `POST /api/code-ask/start`：发起一次提问
- `POST /api/code-ask/poll`：轮询生成状态
- `POST /api/code-ask/release`：释放请求状态

并使用：

- `ctx.get('llm')`：通过 Harness 的 LLM 服务发起流式调用，并传入 `AbortSignal` 以支持停止时取消请求
- `ctx.get('fs')` / `ctx.get('sessions')`：读取当前会话工作区中的代码文件
- `ctx.webServer.register()`：注册路由，插件卸载时自动清理

代码上下文限制：单文件最大 2 MB；长文件最多展示 1200 行（有选区时优先展示选区附近内容）；选区最多 30000 字符。

### 浏览器半侧

`lib/client.js` 使用 DeepSeek Harness 客户端模块格式：

```js
window.__ModuleLoader__.load({
  id: 'dsh-code-ask',
  factory: (require) => { /* ... */ },
})
```

它通过 `shell.overlay` Slot 注册右下角悬浮窗，使用 `fetch('/api/code-ask/...')` 与 Host 通信，并用 `require('react')` 获取 Harness 客户端提供的 React。

## 常见问题

### 遇到 Z-AI 429 / code 1305 怎么办？

Z.AI 官方错误码表将 `1305` 定义为 HTTP 429：「The service may be temporarily overloaded, please try again later」，即服务可能暂时过载。插件会自动重试最多 2 次；仍失败时请稍后重试，并检查 Z-AI 账户的并发和用量限制。停止生成会取消正在进行的上游请求，避免旧请求与新请求叠加。参考 [Z.AI 错误码文档](https://docs.z.ai/api-reference/api-code)。

### 为什么会显示「尚未配置模型」？

正常安装且 DSH 已配置默认模型时不会出现。只有 profile 没有为插件配置模型、且 `agentDefaultModel` 服务没有返回可用默认模型时才会提示。先在 DeepSeek Harness 中配置默认模型，或按上一节为插件单独写入 `provider` / `model`。

### 插件的模型从哪里来？

优先使用 profile 中为 `dsh-code-ask` 设置的 `config.provider` / `config.model`；没有时读取 DeepSeek Harness 的 `agent-default-model`。插件不写死某个厂商或模型，因此更换 DSH 默认模型后插件也会跟随。

### 需要把 API Key 写进插件配置吗？

不需要。模型调用由 DeepSeek Harness 的 `ctx.llm` 完成，凭据由 Harness 的凭据存储或环境变量管理；插件不读取、不保存、不写入 API Key。

### 插件会读取整个工作区吗？

不会。它只读取右侧栏当前预览的代码文件，以及你在代码预览中选中的片段。这些上下文会随问题发送给你配置的 LLM provider。

### 回答为什么总是固定格式？

输出由 `report_answer` schema 约束，便于快速阅读函数用法。如果你想要自由对话，可以切换到主对话窗口，或使用 Harness 的其他能力。

### 支持其他 profile 或客户端吗？

目前面向 DeepSeek Harness Web 的 `shell.overlay` Slot。安装到其他 Web profile 时，请把安装与配置命令中的 `web` 换成对应 profile 名称。

## 开发与验证

本仓库不依赖构建工具，`lib/` 中的两个 JS 文件就是可发布的源码。修改后至少运行：

```bash
node --check lib/index.js
node --check lib/client.js
```

然后在本地 profile 中重新安装，重启 DSH Web，刷新页面验证：

1. 不写插件配置时，打开面板应显示 DSH 默认模型，并能正常回答。
2. 在 profile 的 `cordis.patch.yml` 为 `dsh-code-ask` 配置其他模型后，面板应显示对应模型并切换调用。
3. 如果插件配置和 DSH 默认模型都不可用，发送问题应显示「尚未配置模型」。
4. 模拟模型返回普通文本但未调用 `report_answer`，确认只请求一次并使用文本回退，不出现第二次思考。
5. 构造超过 60 字的 summary 和较长的 usage/note，确认回答完整显示、不被截断。
6. 模拟上游 1305 过载，验证自动重试和最终错误提示；点击停止，验证上游请求被取消。
7. 验证选区、直接询问、发送按钮禁用状态与 Markdown 渲染。

## 反馈

遇到问题或有改进建议，欢迎到 [Issues](https://github.com/NickCao-1999/dsh-code-ask/issues) 提交。贴出日志或截图前，请先移除 API Key、Cookie 等敏感信息。

## 许可

[MIT](LICENSE) © NickCao

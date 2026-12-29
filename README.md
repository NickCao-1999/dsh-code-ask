# 代码问问（dsh-code-ask）

一个 DeepSeek Harness 的 Web 插件：在页面右下角提供可展开的「代码问问」悬浮窗，结合当前打开的代码文件与光标选中内容，向 DeepSeek Harness 的 LLM 服务提问。

## 功能

- 右下角悬浮按钮：`</>` 图标 +「代码问问」，点击展开对话框
- **无文件模式**：右侧栏没有显示代码文件时，直接提问
- **代码上下文模式**：检测右侧栏可见的代码文件，自动读取当前文件内容
- **选区上下文**：捕获光标选中的代码片段，以绿色框展示 `选择内容：`
- **直接询问**：即使有代码文件，也可以切换到「直接询问」忽略代码上下文
- **Harness 风格提示词**：system role 中使用「资深程序员」角色提示词
- **Schema 约束输出**：通过 `report_answer` 工具 schema 要求输出精炼回答
  - 结论 `summary`
  - 按函数/API 罗列的条目 `items`（`name`、`usage`、`options`、`note`）
  - 可选引用 `references`
- **Markdown 渲染**：标题、列表、粗体、行内代码、代码块、链接、引用等
- 支持停止生成、清空对话、放大/还原、收起

## 环境要求

- DeepSeek Harness 的 `web` profile
- 已配置 Z-AI 路由（默认 `provider: zai`、`model: glm-4.7-flash`）：
  - `llm-pi-ai` 设置中包含该 provider
  - 对应的凭据（例如 `ZAI_API_KEY`）可用
- 也可以通过插件配置修改 `provider` / `model`

## 安装

### 从本地目录安装

在包含本仓库的目录执行：

```sh
dsh plugin --profile web add ./deepseek-code-chat
```

随后重新启动（或按 Harness 的配置重载机制刷新）：

```sh
dsh --profile web
```

### 从 GitHub 安装

仓库发布后：

```sh
dsh plugin --profile web add github:NickCao-1999/dsh-code-ask
```

本仓库已包含预构建的 `lib/index.js` 与 `lib/client.js`，没有 `prepare` 构建脚本，因此不需要 pnpm 的 `allowBuilds` 授权。

如需锁定版本：

```sh
dsh plugin --profile web add github:NickCao-1999/dsh-code-ask#<commit-sha>
```

### 卸载

```sh
dsh plugin --profile web remove dsh-code-ask
```

## 配置

`cordis.patch.yml` 默认配置：

```yaml
- insert:
    - id: dsh-code-ask
      name: dsh-code-ask
      config:
        provider: zai
        model: glm-4.7-flash
```

可在 `$DSH_HOME/profiles/web/cordis.patch.yml` 中按相同 id 覆盖 `provider` / `model`。

## 架构

这是一个组合了 Host 与浏览器客户端两半的插件包：

```text
deepseek-code-chat/
├── package.json          # dsh.bundle + dsh.client 声明
├── cordis.patch.yml      # 插入 dsh-code-ask 插件行
├── lib/
│   ├── index.js          # Host 半侧（ESM）：HTTP 路由、文件读取、LLM 调用、schema 解析
│   └── client.js         # 浏览器半侧：window.__ModuleLoader__ 客户端 bundle、悬浮窗 UI
├── README.md
├── LICENSE
└── .gitignore
```

### Host 半侧

`lib/index.js` 通过 `ctx.webServer` 注册三个同源 JSON 路由：

- `POST /api/code-ask/start`
- `POST /api/code-ask/poll`
- `POST /api/code-ask/release`

并使用：

- `ctx.get('llm')` 调用 Z-AI 路由并聚合流式结果
- `ctx.get('fs')` / `ctx.get('sessions')` 读取当前会话工作区中的代码文件
- `ctx.webServer.register()` 注册路由，插件卸载时自动清理

### 浏览器半侧

`lib/client.js` 是 DeepSeek Harness 客户端模块格式：

```js
window.__ModuleLoader__.load({
  id: 'dsh-code-ask',
  factory: (require) => { /* ... */ },
})
```

它通过 `shell.overlay` Slot 注册右下角悬浮窗，使用 `fetch('/api/code-ask/...')` 与 Host 通信，`require('react')` 从 Harness 客户端模块表获取 React。

## 开发与验证

本仓库不依赖构建工具，`lib/` 中的两个 JS 文件就是可发布的源码。修改后至少运行：

```sh
node --check lib/index.js
node --check lib/client.js
```

然后在本地 profile 中安装并刷新页面进行验证。

## 目录结构说明

- `lib/index.js`：Host 端插件入口（ESM）
- `lib/client.js`：浏览器端模块 bundle（`window.__ModuleLoader__.load`）
- `cordis.patch.yml`：组合包 patch；安装到 `web` profile 后插入 `dsh-code-ask` 行
- `package.json`：同时声明 `dsh.bundle` 与 `dsh.client`

## 许可

MIT

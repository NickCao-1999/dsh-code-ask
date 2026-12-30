// dsh-code-ask — Host half (loaded by DeepSeek Harness as an ESM Cordis plugin).
export const name = 'dsh-code-ask'
export const inject = ['webServer']

export function apply(ctx, config = {}) {
  if (!config || typeof config !== 'object') config = {}
  const runs = new Map()
  const MAX_FILE_BYTES = 2 * 1024 * 1024
  const MAX_FILE_LINES = 1200
  const MAX_SELECTION_CHARS = 30000
  const ANSWER_TOOL_NAME = 'report_answer'
  const ANSWER_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'items'],
    properties: {
      summary: { type: 'string', description: '一句话总体结论，不超过 60 字；不要复述各条函数的用法' },
      items: {
        type: 'array',
        description: '最多 4 条，按代码中的函数/方法/API 罗列；每条以函数名称为对象',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['name', 'usage'],
          properties: {
            name: { type: 'string', description: '函数/方法/API 名称，如 matplotlib.use、DataFrame.head' },
            usage: { type: 'string', description: '调用形式、用途与关键行为，不超过 120 字' },
            options: {
              type: 'array',
              description: '参数常见可填入值或模式，最多 6 项；例如 matplotlib.use 的 backend 可选 Agg、TkAgg、QtAgg、SVG、PDF 等',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['value', 'meaning'],
                properties: {
                  value: { type: 'string', description: '可填入的值或模式，如 Agg、TkAgg、QtAgg、SVG、PDF' },
                  meaning: { type: 'string', description: '适用场景或含义，不超过 40 字' },
                },
              },
            },
            note: { type: 'string', description: '注意点，如调用时机、依赖的 GUI 库、返回值，不超过 80 字' },
          },
        },
      },
      references: {
        type: 'array',
        description: '最多 5 处 file:line 引用，可为空',
        items: { type: 'string' },
      },
    },
  }
  const ANSWER_TOOL = {
    name: ANSWER_TOOL_NAME,
    description: '提交最终的精炼回答。必须且只能调用一次，参数必须严格符合 schema：summary 为总体结论，items 按函数/API 罗列 usage、options、note。',
    parameters: ANSWER_SCHEMA,
  }
  const ROLE_PROMPT = [
    '你是「代码问问」插件中的资深程序员，运行在 DeepSeek Harness 右下角的悬浮问答窗口中。',
    '你擅长快速阅读代码，分析函数定义、调用约定和依赖关系。',
    '',
    '回答要求：',
    '- 使用与用户问题相同的语言，默认中文。',
    '- 先给一句话总体结论（不超过 60 字），再用最多 4 条、以函数/API 为单位的条目罗列。',
    '- 每条条目名必须是代码中出现的函数/方法/API 名称（如 `matplotlib.use`、`DataFrame.head`），格式为“函数名：用法说明”。',
    '- 每条条目必须展示函数的使用方法：调用形式/参数含义、常见可选值或模式与注意点；不要只复述代码行。',
    '- 例如遇到 `matplotlib.use("Agg")`，除了 `Agg`，还应说明 `backend` 还能填什么（如 `TkAgg`、`QtAgg`、`MacOSX`、`SVG`、`PDF`、`PS`、`module://...` 等常见取值及适用场景）。',
    '- options 只列确定或常见的可选值；不确定的不要编造，可注明“以当前版本为准”。',
    '- 不要写“其他”这类泛泛分类；结论不要复述各条函数的用法，各条目之间也不要重复同一事实。',
    '- 引用代码时给出 `文件路径:行号`；不要输出调用示例。',
    '- 上下文不足时明确说明缺少什么，禁止编造不存在的符号、文件或调用链。',
    '- 没有提供代码上下文时，直接回答用户的一般问题。',
    '',
    '输出方式：',
    '- 你必须在完成回答时调用 `' + ANSWER_TOOL_NAME + '` 工具提交最终结果，不要在普通文本里输出最终答案。',
    '- 调用参数必须严格符合工具 schema：summary 为总体结论，items 为函数/API 条目数组（每条含 name、usage，建议补充 options、note），references 为可选的 file:line 引用；不要输出 example 字段。',
    '- 回复必须简单、精炼、直接，不重复用户的问题，不输出多余客套话。',
  ].join('\n')
  let seq = 0

  function uid(prefix) {
    seq += 1
    return prefix + '-' + Date.now().toString(36) + '-' + seq.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36)
  }

  function parseSessionAddress(address) {
    if (typeof address !== 'string') return null
    const prefix = 'dsh-resource://file/'
    if (address.slice(0, prefix.length) !== prefix) return null
    let raw = address.slice(prefix.length)
    const q = raw.search(/[?#]/)
    if (q !== -1) raw = raw.slice(0, q)
    const parts = raw.split('/')
    const scope = parts.shift()
    if (scope !== 'session') return null
    const sidRaw = parts.shift()
    if (!sidRaw) return null
    try {
      return { sessionId: decodeURIComponent(sidRaw), path: parts.map(decodeURIComponent).join('/') }
    } catch (e) {
      return null
    }
  }

  function textBlock(text) { return { type: 'text', text: text } }

  function makeUserMessage(text) {
    return { id: uid('msg-user'), role: 'user', content: [textBlock(text)], source: { kind: 'user' } }
  }

  function makeAssistantMessage(text, provider, model) {
    return { id: uid('msg-assistant'), role: 'assistant', content: [textBlock(text)], source: { kind: 'model', provider: provider, model: model } }
  }

  async function readCurrentFile(context) {
    const fs = ctx.get('fs')
    if (!fs || typeof fs.resolve !== 'function' || typeof fs.readText !== 'function') {
      return { text: null, path: '', error: '文件系统服务不可用' }
    }
    const sessions = ctx.get('sessions')
    const parsed = parseSessionAddress(context && context.address)
    const sessionId = parsed && parsed.sessionId ? parsed.sessionId : (context && typeof context.sessionId === 'string' ? context.sessionId : '')
    let cwd = ''
    if (sessionId && sessions && typeof sessions.get === 'function') {
      try {
        const live = sessions.get(sessionId)
        const header = live && live.header ? live.header : null
        if (header && typeof header.cwd === 'string') cwd = header.cwd
      } catch (e) { /* ignore lookup failure */ }
    }
    const candidates = []
    if (context && typeof context.path === 'string' && context.path.trim()) candidates.push(context.path.trim())
    if (parsed && parsed.path) candidates.push(parsed.path)
    if (candidates.length === 0) return { text: null, path: '', error: '没有可读取的文件路径' }
    let lastError = ''
    const seen = new Set()
    for (const candidate of candidates) {
      if (seen.has(candidate)) continue
      seen.add(candidate)
      try {
        const target = await fs.resolve(candidate, cwd ? { cwd: cwd } : {})
        try {
          const info = typeof fs.stat === 'function' ? await fs.stat(target) : undefined
          if (info && typeof info.size === 'number' && info.size > MAX_FILE_BYTES) {
            lastError = '文件超过 2MB，读取被跳过'
            continue
          }
        } catch (e) { /* stat failure is non-fatal */ }
        const text = await fs.readText(target)
        if (typeof text === 'string') return { text: text, path: candidate, error: null }
      } catch (e) {
        lastError = e && typeof e.message === 'string' ? e.message : String(e)
      }
    }
    return { text: null, path: candidates[0], error: lastError || '无法读取文件' }
  }

  function numberLines(lines, start, end) {
    const out = []
    for (let i = start; i < end; i += 1) {
      let line = lines[i]
      if (line.length > 4000) line = line.slice(0, 4000) + ' …'
      out.push(String(i + 1) + ' | ' + line)
    }
    return out.join('\n')
  }

  async function buildCodeContext(context) {
    if (!context || context.mode !== 'file') return ''
    const selection = typeof context.selection === 'string' ? context.selection.slice(0, MAX_SELECTION_CHARS) : ''
    const info = await readCurrentFile(context)
    const parts = []
    parts.push('【当前打开的文件】')
    parts.push('路径: ' + (info.path || (context && context.path) || '未知'))
    let selectedStart = 0
    let selectedEnd = 0
    if (info.text !== null) {
      const allLines = info.text.split('\n')
      if (selection) {
        const idx = info.text.indexOf(selection)
        if (idx !== -1) {
          selectedStart = info.text.slice(0, idx).split('\n').length
          selectedEnd = selectedStart + selection.split('\n').length - 1
          parts.push('选中片段位置: 第 ' + selectedStart + ' - ' + selectedEnd + ' 行')
        }
      }
      let start = 0
      let end = allLines.length
      if (allLines.length > MAX_FILE_LINES) {
        if (selectedStart > 0) {
          start = Math.max(0, selectedStart - 1 - 100)
          end = Math.min(allLines.length, selectedEnd + 100)
        } else {
          end = 450
        }
        parts.push('（文件共 ' + allLines.length + ' 行，内容较长，以下仅展示第 ' + (start + 1) + ' - ' + end + ' 行）')
      }
      parts.push('```')
      parts.push(numberLines(allLines, start, end))
      parts.push('```')
    } else {
      parts.push('（读取文件内容失败：' + (info.error || '未知错误') + '）')
    }
    if (selection) {
      parts.push('')
      parts.push('【用户当前选中的代码片段】')
      parts.push('```')
      parts.push(selection)
      parts.push('```')
    } else {
      parts.push('')
      parts.push('【用户当前没有选中代码片段】')
      parts.push('请基于当前打开的整个文件回答；若问题依赖某个具体片段，请说明需要用户先在代码预览中选中对应代码。')
    }
    return parts.join('\n')
  }

  function clipText(value, max) {
    const text = String(value)
    return text.length <= max ? text : text.slice(0, max - 1) + '…'
  }

  function normalizeAnswer(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { reason: '工具参数不是对象' }
    const summary = typeof value.summary === 'string' ? value.summary.trim() : ''
    if (!summary) return { reason: '缺少 summary 字段' }
    if (!Array.isArray(value.items)) return { reason: '缺少 items 数组' }
    const items = []
    for (const item of value.items) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue
      const name = typeof item.name === 'string' ? item.name.trim() : ''
      const usage = typeof item.usage === 'string' ? item.usage.trim() : ''
      if (!name || !usage) continue
      const options = []
      if (Array.isArray(item.options)) {
        for (const option of item.options) {
          if (!option || typeof option !== 'object' || Array.isArray(option)) continue
          const optValue = typeof option.value === 'string' ? option.value.trim() : ''
          const optMeaning = typeof option.meaning === 'string' ? option.meaning.trim() : ''
          if (!optValue) continue
          options.push({ value: clipText(optValue, 50), meaning: clipText(optMeaning, 50) })
          if (options.length === 6) break
        }
      }
      const note = typeof item.note === 'string' ? clipText(item.note.trim(), 80) : ''
      items.push({ name: clipText(name, 80), usage: clipText(usage, 120), options: options, note: note })
      if (items.length === 4) break
    }
    if (items.length === 0 && value.items.length > 0) return { reason: 'items 中的条目缺少有效的 name 或 usage' }
    const references = []
    if (Array.isArray(value.references)) {
      for (const ref of value.references) {
        if (typeof ref === 'string' && ref.trim()) references.push(clipText(ref.trim(), 120))
        if (references.length === 5) break
      }
    }
    return { answer: { summary: clipText(summary, 60), items: items, references: references } }
  }

  function parseToolArguments(raw) {
    if (typeof raw !== 'string' || !raw) return { reason: '没有工具参数' }
    let value
    try {
      value = JSON.parse(raw)
    } catch (e) {
      return { reason: '工具参数不是合法 JSON' }
    }
    return normalizeAnswer(value)
  }

  function formatAnswer(answer) {
    const lines = ['**结论：** ' + answer.summary]
    if (answer.items.length > 0) {
      lines.push('')
      for (const item of answer.items) {
        let line = '- **' + item.name + '：** ' + item.usage
        if (item.options.length > 0) {
          line += '。可选值：' + item.options.map(function (option) {
            return '`' + option.value + '`' + (option.meaning ? '（' + option.meaning + '）' : '')
          }).join('、')
        }
        if (item.note) line += '。注意：' + item.note
        lines.push(line)
      }
    }
    if (answer.references.length > 0) {
      lines.push('')
      lines.push('> 引用：' + answer.references.map(function (ref) { return '`' + ref + '`' }).join('、'))
    }
    return lines.join('\n')
  }

  function classifyFailure(failure, message) {
    const status = failure && typeof failure.status === 'number' ? failure.status : 0
    const adapterCode = failure && typeof failure.code === 'string' ? failure.code : ''
    const match = /"code"\s*:\s*"(\d+)"/.exec(message || '')
    const bizCode = match ? match[1] : ''
    const retryAfterMs = failure && typeof failure.providerRetryAfterMs === 'number' && failure.providerRetryAfterMs > 0
      ? failure.providerRetryAfterMs
      : 0
    const overloaded = bizCode === '1305' || /temporarily overloaded/i.test(message || '')
    const rateLimited = bizCode === '1302' || /rate limit reached/i.test(message || '')
    const code = adapterCode.toUpperCase()
    const adapterTransient = (code === 'RATE_LIMIT' || code === 'OVERLOADED') && !bizCode
    const transient = overloaded || rateLimited || adapterTransient || (status === 429 && !bizCode)
    return {
      message: message || '模型调用失败',
      status: status,
      code: adapterCode,
      bizCode: bizCode,
      retryAfterMs: retryAfterMs,
      transient: transient,
    }
  }

  function failureMessage(failure) {
    if (!failure) return '模型调用失败'
    if (!failure.transient) return failure.message || '模型调用失败'
    const codeDetail = failure.bizCode ? ' / code ' + failure.bizCode : ''
    const retried = typeof failure.retries === 'number' && failure.retries > 0 ? '，已自动重试 ' + failure.retries + ' 次' : ''
    return '模型服务暂时繁忙（HTTP ' + (failure.status || 429) + codeDetail + '）' + retried
      + '仍失败，请稍后再试。原始错误：' + clipText(failure.message || '', 300)
  }

  function wait(ms, signal) {
    if (signal && signal.aborted) return Promise.resolve()
    return new Promise(function (resolve) {
      const timer = setTimeout(cleanup, Math.max(0, ms))
      function cleanup() {
        if (signal) signal.removeEventListener('abort', onAbort)
        resolve()
      }
      function onAbort() {
        clearTimeout(timer)
        cleanup()
      }
      if (signal) signal.addEventListener('abort', onAbort, { once: true })
    })
  }

  async function runAttempt(llm, provider, model, messages, state, signal) {
    let rawText = ''
    let rawReasoning = ''
    const toolBlocks = []
    const toolDeltas = {}
    let finishFailure = null
    try {
      const stream = llm.stream({
        provider: provider,
        model: model,
        system: ROLE_PROMPT,
        messages: messages,
        tools: [ANSWER_TOOL],
        signal: signal,
      })
      for await (const chunk of stream) {
        if (!chunk || typeof chunk !== 'object') continue
        if (chunk.type === 'text-delta') {
          if (typeof chunk.text === 'string') {
            rawText += chunk.text
            state.text = rawText
          }
        } else if (chunk.type === 'reasoning-delta') {
          if (typeof chunk.text === 'string') {
            rawReasoning += chunk.text
            state.reasoning += chunk.text
          }
        } else if (chunk.type === 'tool-call-delta') {
          const key = typeof chunk.id === 'string' && chunk.id ? chunk.id : ('idx-' + chunk.index)
          const entry = toolDeltas[key] || { name: '', args: '' }
          if (typeof chunk.name === 'string' && chunk.name) entry.name = chunk.name
          if (typeof chunk.argumentsDelta === 'string') entry.args += chunk.argumentsDelta
          toolDeltas[key] = entry
        } else if (chunk.type === 'block-end') {
          const block = chunk.block
          if (block && typeof block === 'object' && block.type === 'tool-call' && block.name === ANSWER_TOOL_NAME) {
            toolBlocks.push({ name: block.name, args: typeof block.arguments === 'string' ? block.arguments : '' })
          }
        } else if (chunk.type === 'finish') {
          const reason = chunk.reason
          if (reason && reason.kind === 'error') {
            const failure = reason.failure && typeof reason.failure === 'object' ? reason.failure : null
            const message = failure && typeof failure.message === 'string' ? failure.message : '模型调用失败'
            finishFailure = classifyFailure(failure, message)
          } else if (reason && reason.kind === 'aborted') {
            finishFailure = { message: '模型生成被中止', transient: false }
          }
        }
      }
    } catch (e) {
      const message = e && typeof e.message === 'string' ? e.message : String(e)
      finishFailure = signal && signal.aborted
        ? { message: '模型生成被中止', transient: false }
        : classifyFailure(null, message)
    }
    if (finishFailure !== null) return { error: finishFailure }

    let toolArgs = null
    for (const block of toolBlocks) {
      if (block.name === ANSWER_TOOL_NAME && block.args) { toolArgs = block.args; break }
    }
    if (toolArgs === null) {
      for (const key of Object.keys(toolDeltas)) {
        const entry = toolDeltas[key]
        if (entry && entry.name === ANSWER_TOOL_NAME && entry.args) { toolArgs = entry.args; break }
      }
    }
    if (toolArgs !== null) {
      const parsed = parseToolArguments(toolArgs)
      if (parsed.answer) return { answer: parsed.answer, rawText: rawText }
      return { invalid: parsed.reason, rawText: rawText }
    }
    return { invalid: '未调用 report_answer 工具', rawText: rawText }
  }

  async function runAttemptWithRetries(llm, provider, model, messages, state, signal) {
    let attempts = 0
    while (true) {
      if (signal && signal.aborted) return { error: { message: '模型生成被中止', transient: false } }
      attempts += 1
      if (attempts > 1) {
        state.text = ''
        state.reasoning = ''
      }
      const result = await runAttempt(llm, provider, model, messages, state, signal)
      if (!result.error) return result
      const failure = result.error
      failure.retries = attempts - 1
      if (!failure.transient || attempts >= 3) return result
      const waitMs = failure.retryAfterMs > 0
        ? Math.min(failure.retryAfterMs, 10000)
        : Math.min(1500 * attempts, 6000)
      await wait(waitMs, signal)
      if (signal && signal.aborted) return { error: { message: '模型生成被中止', transient: false } }
    }
  }

  function resolveModel() {
    const explicitProvider = typeof config.provider === 'string' ? config.provider.trim() : ''
    const explicitModel = typeof config.model === 'string' ? config.model.trim() : ''
    if (explicitProvider || explicitModel) {
      if (!explicitProvider || !explicitModel) {
        return { error: '模型配置不完整：请同时设置 config.provider 与 config.model，或移除两者以使用 DeepSeek Harness 的默认模型。' }
      }
      return { provider: explicitProvider, model: explicitModel, source: 'plugin-config' }
    }
    const defaults = ctx.get('agentDefaultModel')
    if (defaults && typeof defaults.currentSelection === 'function') {
      try {
        const selection = defaults.currentSelection()
        const provider = selection && typeof selection.provider === 'string' ? selection.provider.trim() : ''
        const model = selection && typeof selection.model === 'string' ? selection.model.trim() : ''
        if (provider && model) return { provider: provider, model: model, source: 'dsh-default' }
      } catch (e) { /* fall through to the configuration error */ }
    }
    return {
      error: '尚未配置模型：请在 $DSH_HOME/profiles/<profile>/cordis.patch.yml 中为 dsh-code-ask 设置 config.provider 与 config.model，'
        + '或先在 DeepSeek Harness 中配置默认模型（agent-default-model），然后重试。',
    }
  }

  function handleConfig() {
    const selected = resolveModel()
    if (selected.error) {
      return { configured: false, provider: '', model: '', label: '', source: 'none', error: selected.error }
    }
    return {
      configured: true,
      provider: selected.provider,
      model: selected.model,
      label: selected.provider + '/' + selected.model,
      source: selected.source,
    }
  }

  async function handleStart(args) {
    if (!args || typeof args !== 'object') throw new Error('chat/start 参数无效')
    const question = typeof args.question === 'string' ? args.question.trim() : ''
    if (!question) throw new Error('问题不能为空')
    const requestId = typeof args.requestId === 'string' && args.requestId ? args.requestId : uid('req')
    const llm = ctx.get('llm')
    if (!llm || typeof llm.stream !== 'function') throw new Error('当前没有可用的 LLM 服务，无法生成回答')

    const selected = resolveModel()
    if (selected.error) throw new Error(selected.error)
    const provider = selected.provider
    const model = selected.model

    const history = []
    const incoming = Array.isArray(args.messages) ? args.messages.slice(-16) : []
    for (const m of incoming) {
      if (!m || typeof m !== 'object') continue
      const role = m.role === 'assistant' ? 'assistant' : (m.role === 'user' ? 'user' : null)
      if (role === null) continue
      const text = typeof m.content === 'string' ? m.content.trim() : ''
      if (!text) continue
      if (role === 'assistant') history.push(makeAssistantMessage(text, provider, model))
      else history.push(makeUserMessage(text))
    }

    let codeContext = ''
    try {
      codeContext = await buildCodeContext(args.context)
    } catch (e) {
      const message = e && typeof e.message === 'string' ? e.message : String(e)
      codeContext = '【读取代码上下文失败】' + message
    }

    const latestText = codeContext ? (codeContext + '\n\n【用户问题】\n' + question) : question
    history.push(makeUserMessage(latestText))

    const controller = typeof AbortController === 'function' ? new AbortController() : null
    const signal = controller ? controller.signal : undefined
    const state = {
      text: '',
      reasoning: '',
      done: false,
      error: null,
      model: provider + '/' + model,
      modelSource: selected.source,
      controller: controller,
    }
    runs.set(requestId, state)

    const run = async () => {
      try {
        const first = await runAttemptWithRetries(llm, provider, model, history, state, signal)
        if (first.answer) {
          state.text = formatAnswer(first.answer)
          state.error = null
          return
        }
        if (first.error) {
          state.error = failureMessage(first.error)
          return
        }
        // One schema-directed retry when the model skipped or malformed the tool call.
        state.text = ''
        const retryNote = makeUserMessage(
          '上一次回答没有按要求通过 report_answer 工具提交结构化结果（' + (first.invalid || '格式无效') + '）。'
          + '请重新调用 report_answer，参数必须包含 summary（总体结论）和 items（最多 4 条，每条含函数名 name 与用法 usage），不要输出其他内容。'
        )
        const second = await runAttemptWithRetries(llm, provider, model, history.concat([retryNote]), state, signal)
        if (second.answer) {
          state.text = formatAnswer(second.answer)
          state.error = null
          return
        }
        if (second.error) {
          state.error = failureMessage(second.error)
          return
        }
        const fallbackText = (second.rawText || first.rawText || '').trim()
        if (fallbackText) {
          state.text = clipText(fallbackText, 800)
          state.error = null
        } else {
          state.error = '模型未返回符合 schema 的结构化答案'
        }
      } catch (e) {
        state.error = e && typeof e.message === 'string' ? e.message : String(e)
      } finally {
        state.done = true
      }
    }
    run().catch(() => {})

    return { requestId: requestId, model: provider + '/' + model, modelSource: selected.source }
  }

  function handlePoll(args) {
    const id = args && typeof args.id === 'string' ? args.id : ''
    const state = runs.get(id)
    if (!state) return { done: true, error: '请求不存在或已过期，请重新提问', text: '', reasoning: '' }
    return {
      done: state.done === true,
      error: state.error === null || state.error === undefined ? null : String(state.error),
      text: typeof state.text === 'string' ? state.text : '',
      reasoning: typeof state.reasoning === 'string' ? state.reasoning : '',
      model: typeof state.model === 'string' ? state.model : '',
    }
  }

  function handleRelease(args) {
    const id = args && typeof args.id === 'string' ? args.id : ''
    const state = id ? runs.get(id) : null
    if (state && state.controller) {
      try { state.controller.abort() } catch (e) { /* ignore abort failure */ }
    }
    if (id) runs.delete(id)
    return { ok: true }
  }

  ctx.effect(() => () => {
    for (const state of runs.values()) {
      if (state && state.controller) {
        try { state.controller.abort() } catch (e) { /* ignore abort failure */ }
      }
    }
    runs.clear()
  }, 'dsh-code-ask-runs')

  function sendJson(res, status, data) {
    const payload = JSON.stringify(data)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(payload),
      'cache-control': 'no-store',
    })
    res.end(payload)
  }

  function readJsonBody(req) {
    return new Promise(function (resolve, reject) {
      const chunks = []
      let size = 0
      req.on('data', function (chunk) {
        size += chunk.length
        if (size > 1024 * 1024) {
          reject(new Error('请求体过大'))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', function () {
        const raw = Buffer.concat(chunks).toString('utf8')
        if (!raw) { resolve(null); return }
        try { resolve(JSON.parse(raw)) } catch (error) { reject(new Error('请求体不是合法 JSON')) }
      })
      req.on('error', reject)
    })
  }

  function registerJsonRoute(routePath, handler) {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact',
      path: routePath,
      handler: async function (req, res) {
        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method Not Allowed' })
          return
        }
        try {
          const args = await readJsonBody(req)
          const result = await handler(args)
          sendJson(res, 200, result)
        } catch (error) {
          const message = error && error.message ? error.message : String(error)
          sendJson(res, 500, { error: message })
        }
      },
    }), 'dsh-code-ask: ' + routePath)
  }

  registerJsonRoute('/api/code-ask/config', handleConfig)
  registerJsonRoute('/api/code-ask/start', handleStart)
  registerJsonRoute('/api/code-ask/poll', handlePoll)
  registerJsonRoute('/api/code-ask/release', handleRelease)
}

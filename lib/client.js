// dsh-code-ask — browser half. Built as a DeepSeek Harness client module bundle.
window.__ModuleLoader__.load({
  id: 'dsh-code-ask',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
    const React = require('react');

// Client half: bottom-right expandable DeepSeek chat floating window.
// Detects a visible code preview in the right sidebar and captures the user's
// selected snippet; talks to this plugin's Host half via same-origin fetch.
const CSS = `
.dsx-root {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  pointer-events: none;
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif);
  color: var(--dsw-alias-label-primary, #1f2937);
}
.dsx-root button, .dsx-root textarea { font-family: inherit; }
.dsx-launcher {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 18px 0 11px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .08));
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2937);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 28px rgba(31, 45, 120, .20);
  transition: transform .15s ease, box-shadow .15s ease;
}
.dsx-launcher:hover { transform: translateY(-2px); box-shadow: 0 12px 34px rgba(31, 45, 120, .26); }
.dsx-panel {
  pointer-events: auto;
  width: min(400px, calc(100vw - 24px));
  height: min(580px, calc(100vh - 24px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .10));
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2937);
  box-shadow: 0 18px 50px rgba(15, 23, 42, .22);
}
.dsx-panel.dsx-max {
  width: min(620px, calc(100vw - 24px));
  height: min(760px, calc(100vh - 24px));
}
.dsx-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 10px 10px 14px;
  background: linear-gradient(135deg, rgba(77, 107, 254, .14), rgba(77, 107, 254, 0) 68%);
}
.dsx-brand { display: flex; align-items: center; gap: 9px; min-width: 0; }
.dsx-logo {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4d6bfe;
  background: rgba(77, 107, 254, .12);
  flex: none;
}
.dsx-brand-text { min-width: 0; }
.dsx-title { font-size: 15px; font-weight: 700; line-height: 1.2; letter-spacing: .2px; }
.dsx-subtitle {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  margin-top: 2px;
  max-width: 235px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsx-header-actions { display: flex; align-items: center; gap: 2px; flex: none; }
.dsx-icon-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background .15s ease, color .15s ease;
}
.dsx-icon-btn:hover { background: rgba(127, 127, 127, .14); color: var(--dsw-alias-label-primary, #1f2937); }
.dsx-context { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 14px 9px; }
.dsx-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: rgba(127, 127, 127, .10);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsx-chip-file { color: var(--dsw-alias-brand-primary, #4d6bfe); background: rgba(77, 107, 254, .10); font-weight: 600; }
.dsx-chip-sel { color: var(--dsw-alias-state-success-primary, #15803d); background: rgba(21, 128, 61, .10); }
.dsx-chip-clear {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 0 0 0 2px;
  font-size: 13px;
  line-height: 1;
  opacity: .75;
}
.dsx-chip-clear:hover { opacity: 1; }
.dsx-chip-btn { border: none; cursor: pointer; font-family: inherit; }
.dsx-chip-btn:hover { text-decoration: underline; }
.dsx-selection {
  position: relative;
  margin: 0 14px 9px;
  padding: 8px 26px 8px 10px;
  max-height: 92px;
  overflow: auto;
  border-radius: 10px;
  border: 1px solid rgba(22, 163, 74, .45);
  background: rgba(22, 163, 74, .12);
  color: var(--dsw-alias-label-primary, #1f2937);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
.dsx-selection-label {
  color: var(--dsw-alias-state-success-primary, #16a34a);
  font-weight: 700;
}
.dsx-selection-clear {
  position: absolute;
  top: 4px;
  right: 5px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-state-success-primary, #16a34a);
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
}
.dsx-selection-clear:hover { background: rgba(22, 163, 74, .15); }
.dsx-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  scrollbar-width: thin;
}
.dsx-list::-webkit-scrollbar { width: 6px; }
.dsx-list::-webkit-scrollbar-thumb { background: rgba(127, 127, 127, .28); border-radius: 999px; }
.dsx-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  padding: 14px 8px 10px;
}
.dsx-empty-logo {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4d6bfe;
  background: rgba(77, 107, 254, .12);
}
.dsx-empty-title { font-size: 17px; font-weight: 700; margin-top: 2px; }
.dsx-empty-sub {
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--dsw-alias-label-secondary, #6b7280);
  max-width: 310px;
}
.dsx-suggestions { display: flex; flex-wrap: wrap; gap: 7px; justify-content: center; margin-top: 6px; }
.dsx-suggestion {
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .10));
  background: rgba(127, 127, 127, .06);
  color: var(--dsw-alias-label-primary, #1f2937);
  border-radius: 12px;
  padding: 6px 10px;
  font-size: 12px;
  line-height: 1.3;
  cursor: pointer;
  transition: border-color .15s ease, color .15s ease, background .15s ease;
}
.dsx-suggestion:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, .07);
}
.dsx-suggestion:disabled { opacity: .5; cursor: default; }
.dsx-row { display: flex; }
.dsx-row-user { justify-content: flex-end; }
.dsx-user-bubble {
  max-width: 86%;
  padding: 8px 12px;
  border-radius: 16px 16px 5px 16px;
  background: linear-gradient(135deg, #4d6bfe, #3b5bff);
  color: #ffffff;
  font-size: 13.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 4px 14px rgba(77, 107, 254, .22);
}
.dsx-row-assistant { gap: 8px; align-items: flex-start; }
.dsx-avatar {
  width: 26px;
  height: 26px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-top: 1px;
  color: #4d6bfe;
  background: rgba(77, 107, 254, .12);
}
.dsx-assistant-body {
  flex: 1;
  min-width: 0;
  padding: 9px 11px;
  border-radius: 5px 14px 14px 14px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .06));
  background: rgba(127, 127, 127, .06);
  font-size: 13.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.dsx-text { white-space: pre-wrap; word-break: break-word; }
.dsx-code {
  margin: 8px 0;
  padding: 9px 11px;
  border-radius: 10px;
  background: rgba(127, 127, 127, .14);
  overflow-x: auto;
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre;
}
.dsx-code-lang {
  font-size: 10.5px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  margin-bottom: 5px;
  user-select: none;
}
.dsx-md-p { margin: 0 0 6px; }
.dsx-md-p:last-child { margin-bottom: 0; }
.dsx-md-h { margin: 9px 0 5px; font-weight: 700; line-height: 1.35; }
.dsx-md-h1 { font-size: 17px; }
.dsx-md-h2 { font-size: 15.5px; }
.dsx-md-h3 { font-size: 14.5px; }
.dsx-md-h4, .dsx-md-h5, .dsx-md-h6 { font-size: 13.5px; }
.dsx-md-list { margin: 4px 0 7px; padding-left: 20px; }
.dsx-md-list:last-child { margin-bottom: 0; }
.dsx-md-list li { margin: 2px 0; }
.dsx-md-quote {
  margin: 6px 0;
  padding: 4px 0 4px 10px;
  border-left: 3px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, .35));
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsx-md-hr {
  margin: 8px 0;
  border: none;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .25));
}
.dsx-inline-code {
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(127, 127, 127, .16);
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace);
  font-size: 12px;
}
.dsx-link {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  text-decoration: underline;
  word-break: break-all;
}
.dsx-think { margin-bottom: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsx-think summary { cursor: pointer; font-weight: 600; user-select: none; }
.dsx-think-text {
  margin-top: 6px;
  padding: 5px 0 5px 8px;
  border-left: 2px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, .35));
  white-space: pre-wrap;
  line-height: 1.55;
  max-height: 180px;
  overflow: auto;
}
.dsx-typing { display: inline-flex; align-items: center; gap: 4px; height: 18px; }
.dsx-typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  animation: dsx-blink 1.2s infinite ease-in-out;
}
.dsx-typing span:nth-child(2) { animation-delay: .15s; }
.dsx-typing span:nth-child(3) { animation-delay: .3s; }
.dsx-cursor {
  display: inline-block;
  width: 6px;
  height: 13px;
  margin-left: 2px;
  vertical-align: -2px;
  border-radius: 1px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  animation: dsx-blink 1s steps(2) infinite;
}
.dsx-error {
  margin-top: 6px;
  color: var(--dsw-alias-state-error-primary, #dc2626);
  font-size: 12.5px;
  line-height: 1.5;
  white-space: pre-wrap;
}
.dsx-composer {
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .08));
  padding: 10px 12px 8px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
}
.dsx-input-wrap {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 7px 8px 7px 12px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .12));
  background: var(--dsw-alias-bg-base, #ffffff);
  transition: border-color .15s ease, box-shadow .15s ease;
}
.dsx-input-wrap:focus-within {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: 0 0 0 3px rgba(77, 107, 254, .12);
}
.dsx-input {
  flex: 1;
  min-width: 0;
  min-height: 21px;
  max-height: 120px;
  padding: 2px 0;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 13.5px;
  line-height: 1.5;
}
.dsx-input::placeholder { color: var(--dsw-alias-label-secondary, #9ca3af); }
.dsx-send {
  width: 32px;
  height: 32px;
  flex: none;
  border: none;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
  background: linear-gradient(135deg, #4d6bfe, #3b5bff);
  transition: opacity .15s ease, transform .15s ease;
}
.dsx-send:hover:not(:disabled) { transform: scale(1.04); }
.dsx-send:disabled { opacity: .35; cursor: default; }
.dsx-stop { background: linear-gradient(135deg, #64748b, #475569); }
.dsx-stop-icon { display: block; width: 10px; height: 10px; border-radius: 2px; background: #ffffff; }
.dsx-hint {
  margin-top: 6px;
  text-align: center;
  font-size: 11px;
  line-height: 1.4;
  color: var(--dsw-alias-label-secondary, #6b7280);
  opacity: .85;
}
@keyframes dsx-blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
`

    function apply(ctx) {
    const slots = ctx.get('slots')
    if (slots === undefined) return

    async function api(method, args) {
      const response = await fetch('/api/code-ask/' + method, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(args === undefined ? null : args),
      })
      let data = null
      try { data = await response.json() } catch (error) { data = null }
      if (!response.ok) {
        const message = data && (data.error || data.message) ? (data.error || data.message) : ('HTTP ' + response.status)
        throw new Error(message)
      }
      return data
    }

    function startInterval(fn, ms) {
      const id = window.setInterval(fn, ms)
      return () => { window.clearInterval(id) }
    }

    const disposeStyles = (() => {
      const tag = document.createElement('style')
      tag.dataset.codeAsk = '1'
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => { tag.remove() }
    })()
    ctx.effect(() => disposeStyles, 'dsh-code-ask: styles')

    function WhaleLogo(props) {
      const size = props && props.size ? props.size : 18
      return React.createElement('svg', { viewBox: '0 0 32 32', width: size, height: size, 'aria-hidden': true },
        React.createElement('circle', { cx: 16, cy: 16, r: 16, fill: 'currentColor' }),
        React.createElement('path', { d: 'M6.5 18.2c1.7-4.9 6.6-8.1 11.7-6.9 2.6.6 4.6 2.3 7.3 1.5-.6 4.7-4.4 8.9-10.2 9.2-4 .2-7.4-1.3-8.8-3.8z', fill: '#ffffff' }),
        React.createElement('circle', { cx: 19.3, cy: 13.6, r: 1.25, fill: 'currentColor' })
      )
    }

    function CodeIcon(props) {
      const size = props && props.size ? props.size : 18
      return React.createElement('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
        React.createElement('path', { d: 'M8.5 7 3.5 12l5 5' }),
        React.createElement('path', { d: 'M15.5 7l5 5-5 5' }),
        React.createElement('path', { d: 'M13.5 4.5l-3 15' })
      )
    }

    function Icon(props) {
      return React.createElement('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, React.createElement('path', { d: props.d }))
    }

    function renderInline(text, keyPrefix) {
      const nodes = []
      let buffer = ''
      let keyIndex = 0
      const nextKey = (tag) => tag + '-' + keyPrefix + '-' + (keyIndex++)
      const pushText = () => {
        if (!buffer) return
        nodes.push(buffer)
        buffer = ''
      }
      const pushNode = (node) => {
        pushText()
        nodes.push(node)
      }
      let i = 0
      while (i < text.length) {
        const ch = text[i]
        if (ch === '`') {
          const end = text.indexOf('`', i + 1)
          if (end !== -1) {
            pushNode(React.createElement('code', { key: nextKey('ic'), className: 'dsx-inline-code' }, text.slice(i + 1, end)))
            i = end + 1
            continue
          }
        }
        if (ch === '*' && text[i + 1] === '*') {
          const end = text.indexOf('**', i + 2)
          if (end !== -1) {
            pushNode(React.createElement('strong', { key: nextKey('b') }, renderInline(text.slice(i + 2, end), keyPrefix + 'b' + keyIndex)))
            i = end + 2
            continue
          }
        }
        if (ch === '*' && text[i + 1] !== '*') {
          const end = text.indexOf('*', i + 1)
          if (end !== -1 && end > i + 1) {
            pushNode(React.createElement('em', { key: nextKey('i') }, renderInline(text.slice(i + 1, end), keyPrefix + 'i' + keyIndex)))
            i = end + 1
            continue
          }
        }
        if (ch === '~' && text[i + 1] === '~') {
          const end = text.indexOf('~~', i + 2)
          if (end !== -1) {
            pushNode(React.createElement('del', { key: nextKey('s') }, renderInline(text.slice(i + 2, end), keyPrefix + 's' + keyIndex)))
            i = end + 2
            continue
          }
        }
        if (ch === '[') {
          const close = text.indexOf(']', i + 1)
          if (close !== -1 && text[close + 1] === '(') {
            const endParen = text.indexOf(')', close + 2)
            if (endParen !== -1) {
              const label = text.slice(i + 1, close)
              const url = text.slice(close + 2, endParen).trim()
              if (/^(https?:|mailto:)/i.test(url)) {
                pushNode(React.createElement('a', {
                  key: nextKey('a'), className: 'dsx-link', href: url, target: '_blank', rel: 'noopener noreferrer',
                }, renderInline(label, keyPrefix + 'a' + keyIndex)))
                i = endParen + 1
                continue
              }
            }
          }
        }
        if (ch === '\n') {
          pushNode(React.createElement('br', { key: nextKey('br') }))
          i += 1
          continue
        }
        buffer += ch
        i += 1
      }
      pushText()
      if (nodes.length === 0) return null
      if (nodes.length === 1) return nodes[0]
      return nodes
    }

    function renderContent(text) {
      if (typeof text !== 'string' || text.length === 0) return null
      const lines = text.replace(/\r\n/g, '\n').split('\n')
      const blocks = []
      let i = 0
      let blockIndex = 0
      const nextBlockKey = () => 'md-' + (blockIndex++)
      while (i < lines.length) {
        const line = lines[i]
        const fenceMatch = line.match(/^\s*```(.*)$/)
        if (fenceMatch) {
          const lang = fenceMatch[1].trim()
          const codeLines = []
          i += 1
          while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
            codeLines.push(lines[i])
            i += 1
          }
          if (i < lines.length) i += 1
          blocks.push(React.createElement('pre', { key: nextBlockKey(), className: 'dsx-code' },
            lang ? React.createElement('div', { className: 'dsx-code-lang' }, lang) : null,
            React.createElement('code', null, codeLines.join('\n'))
          ))
          continue
        }
        if (line.trim() === '') {
          i += 1
          continue
        }
        const headingMatch = line.match(/^\s*(#{1,6})\s+(.*)$/)
        if (headingMatch) {
          const level = headingMatch[1].length
          const tag = 'h' + level
          blocks.push(React.createElement(tag, {
            key: nextBlockKey(), className: 'dsx-md-h dsx-md-h' + level,
          }, renderInline(headingMatch[2].trim(), 'h' + blockIndex)))
          i += 1
          continue
        }
        if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
          blocks.push(React.createElement('hr', { key: nextBlockKey(), className: 'dsx-md-hr' }))
          i += 1
          continue
        }
        if (/^\s*>/.test(line)) {
          const quoteLines = []
          while (i < lines.length && /^\s*>/.test(lines[i])) {
            quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
            i += 1
          }
          blocks.push(React.createElement('blockquote', { key: nextBlockKey(), className: 'dsx-md-quote' },
            renderContent(quoteLines.join('\n'))
          ))
          continue
        }
        if (/^\s*[-*+]\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*[-*+]\s+/, ''))
            i += 1
          }
          blocks.push(React.createElement('ul', { key: nextBlockKey(), className: 'dsx-md-list' },
            items.map((item, idx) => React.createElement('li', { key: 'li-' + blockIndex + '-' + idx },
              renderInline(item, 'li' + blockIndex + '-' + idx)
            ))
          ))
          continue
        }
        if (/^\s*\d+[.)]\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''))
            i += 1
          }
          blocks.push(React.createElement('ol', { key: nextBlockKey(), className: 'dsx-md-list' },
            items.map((item, idx) => React.createElement('li', { key: 'oli-' + blockIndex + '-' + idx },
              renderInline(item, 'oli' + blockIndex + '-' + idx)
            ))
          ))
          continue
        }
        const startIndex = i
        const paraLines = []
        while (i < lines.length) {
          const cur = lines[i]
          if (cur.trim() === '') break
          if (i > startIndex && /^\s*(```|#{1,6}\s|>|[-*+]\s+|\d+[.)]\s+)/.test(cur)) break
          if (i > startIndex && /^\s*([-*_])(\s*\1){2,}\s*$/.test(cur)) break
          paraLines.push(cur)
          i += 1
        }
        if (paraLines.length === 0) {
          i += 1
          continue
        }
        blocks.push(React.createElement('p', { key: nextBlockKey(), className: 'dsx-md-p' },
          renderInline(paraLines.join('\n'), 'p' + blockIndex)
        ))
      }
      return blocks
    }

    function isVisible(el) {
      if (!el || typeof el.getBoundingClientRect !== 'function') return false
      const rect = el.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return false
      const vw = window.innerWidth || document.documentElement.clientWidth || 0
      const vh = window.innerHeight || document.documentElement.clientHeight || 0
      if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= vw || rect.top >= vh) return false
      try {
        const style = window.getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false
      } catch (e) { /* ignore computed style failure */ }
      return true
    }

    function parseAddressPath(address) {
      if (typeof address !== 'string') return ''
      const prefix = 'dsh-resource://file/session/'
      if (address.slice(0, prefix.length) !== prefix) return ''
      let rest = address.slice(prefix.length)
      const q = rest.search(/[?#]/)
      if (q !== -1) rest = rest.slice(0, q)
      const slash = rest.indexOf('/')
      if (slash === -1) return ''
      const raw = rest.slice(slash + 1)
      try { return raw.split('/').map(decodeURIComponent).join('/') } catch (e) { return raw }
    }

    function detectCodeFile() {
      const all = Array.from(document.querySelectorAll('[data-code-preview]'))
      const visible = all.filter(isVisible)
      if (visible.length === 0) return null
      let node = visible[visible.length - 1]
      try {
        const sr = ctx.get('sidebarRight')
        if (sr && typeof sr.active === 'function') {
          const active = sr.active()
          if (active && typeof active.contentId === 'string') {
            for (let i = 0; i < visible.length; i += 1) {
              const root = visible[i].closest ? visible[i].closest('[data-textpreview-url]') : null
              const addr = root ? root.getAttribute('data-textpreview-url') : ''
              if (addr === active.contentId) { node = visible[i]; break }
            }
          }
        }
      } catch (e) { /* optional sidebar hint */ }
      const root = node.closest ? node.closest('[data-textpreview-url]') : null
      const address = root ? (root.getAttribute('data-textpreview-url') || '') : ''
      let path = ''
      const pathEl = root ? root.querySelector('[data-textpreview-path]') : null
      if (pathEl) path = pathEl.getAttribute('title') || pathEl.textContent || ''
      if (!path) path = parseAddressPath(address)
      let name = path.split(/[\\/]/).filter(Boolean).pop() || ''
      if (!name && address) name = address.slice(address.lastIndexOf('/') + 1)
      return { node: node, address: address, path: path, name: name || '当前文件' }
    }

    function readSelection(node) {
      try {
        const sel = window.getSelection()
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return ''
        let inside = false
        for (let i = 0; i < sel.rangeCount; i += 1) {
          const range = sel.getRangeAt(i)
          if (!range) continue
          const anc = range.commonAncestorContainer
          if (anc && (anc === node || node.contains(anc))) { inside = true; break }
          if (range.startContainer && node.contains(range.startContainer)) { inside = true; break }
          if (range.endContainer && node.contains(range.endContainer)) { inside = true; break }
        }
        if (!inside) return ''
        const text = sel.toString()
        return text && text.trim() ? text : ''
      } catch (e) {
        return ''
      }
    }

    function ChatApp() {
      const [open, setOpen] = React.useState(false)
      const [maximized, setMaximized] = React.useState(false)
      const [messages, setMessages] = React.useState([])
      const [input, setInput] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [fileCtx, setFileCtx] = React.useState(null)
      const [selection, setSelection] = React.useState('')
      const [modelLabel, setModelLabel] = React.useState('')
      const [modelChecked, setModelChecked] = React.useState(false)
      const [directMode, setDirectMode] = React.useState(false)

      const listRef = React.useRef(null)
      const inputRef = React.useRef(null)
      const pollStopRef = React.useRef(null)
      const busyRef = React.useRef(false)
      const activeReqRef = React.useRef(null)
      const fileRef = React.useRef(null)
      const selectionRef = React.useRef('')
      const capturedRef = React.useRef({ address: '', text: '' })
      const dismissedRef = React.useRef('')

      const syncContext = React.useCallback(() => {
        const found = detectCodeFile()
        const prev = fileRef.current
        if (!found) {
          if (prev !== null) {
            fileRef.current = null
            capturedRef.current = { address: '', text: '' }
            dismissedRef.current = ''
            selectionRef.current = ''
            setFileCtx(null)
            setSelection('')
          }
          return
        }
        if (!prev || prev.address !== found.address || prev.name !== found.name) {
          fileRef.current = { address: found.address, path: found.path, name: found.name }
          capturedRef.current = { address: found.address, text: '' }
          dismissedRef.current = ''
          selectionRef.current = ''
          setFileCtx({ address: found.address, path: found.path, name: found.name })
          setSelection('')
        }
        const live = readSelection(found.node)
        if (live && live !== dismissedRef.current) {
          dismissedRef.current = ''
          capturedRef.current = { address: found.address, text: live }
          if (live !== selectionRef.current) {
            selectionRef.current = live
            setSelection(live)
          }
        }
      }, [])

      React.useEffect(() => {
        syncContext()
        const stop = startInterval(syncContext, 350)
        const onSelection = () => syncContext()
        document.addEventListener('selectionchange', onSelection)
        document.addEventListener('mouseup', onSelection)
        document.addEventListener('keyup', onSelection)
        return () => {
          stop()
          document.removeEventListener('selectionchange', onSelection)
          document.removeEventListener('mouseup', onSelection)
          document.removeEventListener('keyup', onSelection)
        }
      }, [])

      React.useEffect(() => {
        const el = listRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [messages])

      React.useEffect(() => {
        if (!open) return undefined
        if (inputRef.current) inputRef.current.focus()
        let cancelled = false
        api('config', {}).then((data) => {
          if (cancelled) return
          if (data && typeof data === 'object') {
            if (data.configured && typeof data.label === 'string' && data.label) setModelLabel(data.label)
            else if (data.configured === false) setModelLabel('')
          }
          setModelChecked(true)
        }).catch(() => {
          if (!cancelled) setModelChecked(true)
        })
        return () => { cancelled = true }
      }, [open])

      React.useEffect(() => () => {
        if (pollStopRef.current) {
          try { pollStopRef.current() } catch (e) { /* ignore */ }
          pollStopRef.current = null
        }
        const reqId = activeReqRef.current
        if (reqId) api('release', { id: reqId }).catch(() => {})
      }, [])

      const setBusyBoth = (value) => {
        busyRef.current = value
        setBusy(value)
      }

      const stop = () => {
        if (pollStopRef.current) {
          try { pollStopRef.current() } catch (e) { /* ignore */ }
          pollStopRef.current = null
        }
        const reqId = activeReqRef.current
        activeReqRef.current = null
        setBusyBoth(false)
        if (reqId) api('release', { id: reqId }).catch(() => {})
        setMessages(prev => prev.map(m => m.streaming
          ? Object.assign({}, m, { streaming: false, content: m.content || '（已停止）' })
          : m))
      }

      const clearChat = () => {
        if (busyRef.current) stop()
        setMessages([])
      }

      const clearSelection = () => {
        dismissedRef.current = selectionRef.current
        capturedRef.current = { address: fileRef.current ? fileRef.current.address : '', text: '' }
        selectionRef.current = ''
        setSelection('')
      }

      const send = async (preset) => {
        if (busyRef.current) return
        syncContext()
        const found = detectCodeFile()
        const currentFile = fileRef.current
        let selected = ''
        if (found) {
          const live = readSelection(found.node)
          if (live && live !== dismissedRef.current) {
            selected = live
            capturedRef.current = { address: found.address, text: live }
            selectionRef.current = live
            setSelection(live)
          } else if (capturedRef.current.address === found.address) {
            selected = capturedRef.current.text
          }
        }
        const rawQuestion = preset !== undefined ? preset : (inputRef.current ? inputRef.current.value : input)
        const typedQuestion = String(rawQuestion || '').trim()
        const usableSelection = directMode ? '' : selected
        const question = typedQuestion || (usableSelection ? '解释选中的代码' : '')
        if (!question) return
        const context = currentFile && !directMode
          ? { mode: 'file', address: currentFile.address, path: currentFile.path, selection: selected }
          : { mode: 'none' }

        const history = []
        for (const m of messages) {
          if (m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content && !m.streaming && !m.error) {
            history.push({ role: m.role, content: m.content })
          }
        }
        const stamp = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
        const userMsg = { id: 'u-' + stamp, role: 'user', content: question }
        const assistantId = 'a-' + stamp
        const assistantMsg = { id: assistantId, role: 'assistant', content: '', reasoning: '', streaming: true, error: null }
        setMessages(prev => prev.concat([userMsg, assistantMsg]))
        setInput('')
        if (inputRef.current) inputRef.current.style.height = 'auto'
        setBusyBoth(true)
        const requestId = 'req-' + stamp
        activeReqRef.current = requestId

        try {
          const started = await api('start', { requestId: requestId, question: question, messages: history, context: context })
          if (started && typeof started === 'object' && typeof started.model === 'string' && started.model) {
            setModelLabel(started.model)
            setModelChecked(true)
          }
        } catch (err) {
          const message = err && err.message ? err.message : String(err)
          setMessages(prev => prev.map(m => m.id === assistantId ? Object.assign({}, m, { streaming: false, error: message }) : m))
          activeReqRef.current = null
          setBusyBoth(false)
          return
        }

        let finished = false
        const finish = () => {
          if (finished) return
          finished = true
          if (pollStopRef.current) {
            try { pollStopRef.current() } catch (e) { /* ignore */ }
            pollStopRef.current = null
          }
          if (activeReqRef.current === requestId) activeReqRef.current = null
          setBusyBoth(false)
          api('release', { id: requestId }).catch(() => {})
        }

        pollStopRef.current = startInterval(() => {
          if (finished || activeReqRef.current !== requestId) return
          api('poll', { id: requestId }).then((state) => {
            if (finished || !state || typeof state !== 'object') return
            setMessages(prev => prev.map(m => m.id === assistantId ? Object.assign({}, m, {
              content: typeof state.text === 'string' ? state.text : m.content,
              reasoning: typeof state.reasoning === 'string' ? state.reasoning : m.reasoning,
              error: state.error ? String(state.error) : null,
              streaming: state.done ? false : true,
            }) : m))
            if (state.done) finish()
          }).catch((err) => {
            if (finished) return
            const message = err && err.message ? err.message : String(err)
            setMessages(prev => prev.map(m => m.id === assistantId ? Object.assign({}, m, { streaming: false, error: message }) : m))
            finish()
          })
        }, 220)
      }

      const handleInput = (event) => {
        setInput(event.target.value)
        const el = event.target
        el.style.height = 'auto'
        el.style.height = Math.min(el.scrollHeight, 120) + 'px'
      }

      const handleKey = (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !(event.nativeEvent && event.nativeEvent.isComposing)) {
          event.preventDefault()
          if (!busyRef.current) send()
        }
      }

      const hasFile = fileCtx !== null
      const fileName = fileCtx ? fileCtx.name : ''
      const hasSelection = Boolean(selection) && !directMode
      const canSend = input.trim().length > 0 || hasSelection

      if (!open) {
        return React.createElement('div', { className: 'dsx-root' },
          React.createElement('button', {
            type: 'button', className: 'dsx-launcher', title: '打开代码问问',
            onClick: () => setOpen(true),
          },
            React.createElement('span', { className: 'dsx-logo', style: { width: '28px', height: '28px', borderRadius: '9px' } }, React.createElement(CodeIcon, { size: 18 })),
            React.createElement('span', null, '代码问问')
          )
        )
      }

      const suggestions = hasFile && !directMode
        ? (selection
          ? ['解释选中的代码', '函数定义与签名', '调用约定与参数', '依赖关系与调用链']
          : ['分析当前文件的函数定义', '梳理调用约定', '分析依赖关系'])
        : ['解释防抖和节流的区别', 'React 如何避免不必要重渲染', '写一个 LRU 缓存实现']

      const emptyState = React.createElement('div', { className: 'dsx-empty' },
        React.createElement('div', { className: 'dsx-empty-logo' }, React.createElement(CodeIcon, { size: 26 })),
        React.createElement('div', { className: 'dsx-empty-title' }, '有什么可以帮你？'),
        React.createElement('div', { className: 'dsx-empty-sub' },
          hasFile && !directMode
            ? (selection ? '已捕获右侧代码片段，可以直接询问函数定义、调用约定和依赖关系。' : '右侧正在显示代码文件。在代码中选中片段后提问，可获得更精准的上下文分析。')
            : '直接输入问题即可；也可以回到代码上下文模式询问选中代码。'
        ),
        React.createElement('div', { className: 'dsx-suggestions' },
          suggestions.map((text, i) => React.createElement('button', {
            key: 'sug-' + i, type: 'button', className: 'dsx-suggestion', disabled: busy,
            onClick: () => send(text),
          }, text))
        )
      )

      const header = React.createElement('div', { className: 'dsx-header' },
        React.createElement('div', { className: 'dsx-brand' },
          React.createElement('div', { className: 'dsx-logo' }, React.createElement(CodeIcon, { size: 18 })),
          React.createElement('div', { className: 'dsx-brand-text' },
            React.createElement('div', { className: 'dsx-title' }, '代码问问'),
            React.createElement('div', { className: 'dsx-subtitle' }, modelLabel || '代码问答助手')
          )
        ),
        React.createElement('div', { className: 'dsx-header-actions' },
          messages.length > 0
            ? React.createElement('button', {
              type: 'button', className: 'dsx-icon-btn', title: '清空对话',
              onClick: clearChat,
            }, React.createElement(Icon, { d: 'M3 5h10M6 5V3.5h4V5M5 5l.6 8.5h4.8L11 5' }))
            : null,
          React.createElement('button', {
            type: 'button', className: 'dsx-icon-btn', title: maximized ? '还原' : '放大',
            onClick: () => setMaximized(v => !v),
          }, React.createElement(Icon, { d: maximized ? 'M6 2v4H2M10 14v-4h4' : 'M2 6V2h4M14 10v4h-4' })),
          React.createElement('button', {
            type: 'button', className: 'dsx-icon-btn', title: '收起',
            onClick: () => setOpen(false),
          }, React.createElement(Icon, { d: 'M3 8h10' }))
        )
      )

      const contextStrip = React.createElement('div', { className: 'dsx-context' },
        React.createElement('span', { className: 'dsx-chip ' + (hasFile && !directMode ? 'dsx-chip-file' : '') },
          directMode
            ? '直接询问 · 已忽略代码上下文'
            : (hasFile ? ('代码文件 · ' + fileName) : '无文件 · 直接问答')
        ),
        hasFile
          ? React.createElement('button', {
            type: 'button', className: 'dsx-chip dsx-chip-btn',
            title: directMode ? '恢复使用代码上下文' : '不使用代码上下文直接询问',
            onClick: () => setDirectMode(v => !v),
          }, directMode ? '恢复上下文' : '直接询问')
          : null,
        hasFile && !directMode && !selection
          ? React.createElement('span', { className: 'dsx-chip' }, '未选中 · 使用整个文件')
          : null
      )

      const selectionBox = hasFile && !directMode && selection
        ? React.createElement('div', { className: 'dsx-selection', title: '当前选中的代码片段' },
          React.createElement('span', { className: 'dsx-selection-label' }, '选择内容：'),
          React.createElement('span', { className: 'dsx-selection-text' }, selection),
          React.createElement('button', {
            type: 'button', className: 'dsx-selection-clear', title: '清除已选片段',
            onClick: clearSelection,
          }, '×')
        )
        : null

      const list = React.createElement('div', { className: 'dsx-list', ref: listRef },
        messages.length === 0
          ? emptyState
          : messages.map(m => {
            if (m.role === 'user') {
              return React.createElement('div', { key: m.id, className: 'dsx-row dsx-row-user' },
                React.createElement('div', { className: 'dsx-user-bubble' }, m.content)
              )
            }
            return React.createElement('div', { key: m.id, className: 'dsx-row dsx-row-assistant' },
              React.createElement('div', { className: 'dsx-avatar' }, React.createElement(CodeIcon, { size: 15 })),
              React.createElement('div', { className: 'dsx-assistant-body' },
                m.reasoning
                  ? React.createElement('details', { className: 'dsx-think', open: m.streaming ? true : undefined },
                    React.createElement('summary', null, m.streaming ? '代码问问正在思考…' : '已深度思考'),
                    React.createElement('div', { className: 'dsx-think-text' }, m.reasoning)
                  )
                  : null,
                m.content
                  ? React.createElement('div', { className: 'dsx-answer' }, renderContent(m.content))
                  : (m.streaming && !m.reasoning
                    ? React.createElement('div', { className: 'dsx-typing' }, React.createElement('span', null), React.createElement('span', null), React.createElement('span', null))
                    : null),
                m.streaming && m.content ? React.createElement('span', { className: 'dsx-cursor' }) : null,
                m.error ? React.createElement('div', { className: 'dsx-error' }, '请求失败：' + m.error) : null
              )
            )
          })
      )

      const composer = React.createElement('div', { className: 'dsx-composer' },
        React.createElement('div', { className: 'dsx-input-wrap' },
          React.createElement('textarea', {
            ref: inputRef, className: 'dsx-input', value: input, rows: 1,
            placeholder: (hasFile && !directMode)
              ? (selection ? '输入问题（将附带选中的代码）…' : '输入问题（将附带当前文件）…')
              : '输入你的问题…',
            onChange: handleInput, onKeyDown: handleKey,
          }),
          busy
            ? React.createElement('button', { type: 'button', className: 'dsx-send dsx-stop', title: '停止生成', onClick: stop },
              React.createElement('span', { className: 'dsx-stop-icon' }))
            : React.createElement('button', {
              type: 'button', className: 'dsx-send', title: '发送 (Enter)',
              disabled: !canSend,
              onClick: () => send(),
            }, '↑')
        ),
        React.createElement('div', { className: 'dsx-hint' },
          'Enter 发送 · Shift+Enter 换行 · 模型 ' + (modelLabel || (modelChecked ? '未配置' : '读取中…'))
        )
      )

      return React.createElement('div', { className: 'dsx-root' },
        React.createElement('div', { className: 'dsx-panel' + (maximized ? ' dsx-max' : '') },
          header, contextStrip, selectionBox, list, composer
        )
      )
    }

    ctx.effect(() => slots.inject('shell.overlay', () => slots.register(
      { name: 'shell.overlay', id: 'deepseek-code-chat', order: 1000 },
      () => React.createElement(ChatApp, null),
    )), 'deepseek-code-chat: overlay seat')

    }

    const inject = ['slots'];
    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});

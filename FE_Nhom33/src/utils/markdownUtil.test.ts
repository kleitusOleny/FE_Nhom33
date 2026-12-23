import { describe, it, expect, beforeAll } from 'vitest'
import {
  hasMarkdownSyntax,
  applyColorSyntax,
  markdownToHtml,
  htmlToMarkdown,
  formatMessagePreview,
} from './markdownUtil'

const ELEMENT_NODE = 1
const TEXT_NODE = 3

// Minimal DOM implementation for htmlToMarkdown
class MockNode {
  nodeType: number
  tagName: string
  attributes: Record<string, string> = {}
  childNodes: MockNode[] = []
  parentElement: MockNode | null = null
  private _textContent: string

  constructor(nodeType: number, tagName = '', textContent = '') {
    this.nodeType = nodeType
    this.tagName = tagName.toUpperCase()
    this._textContent = textContent
  }

  get textContent(): string {
    if (this.nodeType === TEXT_NODE) return this._textContent
    return this.childNodes.map(c => c.textContent).join('')
  }

  set textContent(value: string) {
    this._textContent = value
    this.childNodes = []
  }

  get className(): string {
    return this.attributes.class ?? ''
  }

  get children(): MockNode[] {
    return this.childNodes.filter(c => c.nodeType === ELEMENT_NODE)
  }

  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null
  }

  querySelectorAll(selector: string): MockNode[] {
    const results: MockNode[] = []
    const visit = (node: MockNode) => {
      for (const child of node.childNodes) {
        if (child.nodeType === ELEMENT_NODE) {
          if (matchesSelector(child, selector)) results.push(child)
          visit(child)
        }
      }
    }
    visit(this)
    return results
  }

  querySelector(selector: string): MockNode | null {
    return this.querySelectorAll(selector)[0] ?? null
  }

  remove() {
    if (this.parentElement) {
      const idx = this.parentElement.childNodes.indexOf(this)
      if (idx >= 0) this.parentElement.childNodes.splice(idx, 1)
      this.parentElement = null
    }
  }

  replaceWith(node: MockNode) {
    if (this.parentElement) {
      const idx = this.parentElement.childNodes.indexOf(this)
      if (idx >= 0) {
        node.parentElement = this.parentElement
        this.parentElement.childNodes.splice(idx, 1, node)
      }
      this.parentElement = null
    }
  }
}

function matchesSelector(node: MockNode, selector: string): boolean {
  if (selector.startsWith('.')) {
    return node.className.split(/\s+/).includes(selector.slice(1))
  }
  if (selector.startsWith('[') && selector.endsWith(']')) {
    return selector.slice(1, -1) in node.attributes
  }
  return node.tagName.toLowerCase() === selector.toLowerCase()
}

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

function parseHtml(html: string): MockNode {
  const doc = new MockNode(ELEMENT_NODE, 'HTML')
  const body = new MockNode(ELEMENT_NODE, 'BODY')
  body.parentElement = doc
  doc.childNodes.push(body)
  const stack: MockNode[] = [body]
  const tokens = html.match(/<\/?[a-zA-Z][^>]*>|[^<]+/g) ?? []

  for (const token of tokens) {
    if (token.startsWith('</')) {
      const tag = token.slice(2, -1).trim().toLowerCase()
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName.toLowerCase() === tag) {
          stack.length = i
          break
        }
      }
      continue
    }
    if (token.startsWith('<')) {
      const inner = token.slice(1, -1).trim()
      const selfClosing = inner.endsWith('/')
      const content = selfClosing ? inner.slice(0, -1).trim() : inner
      const spaceIdx = content.search(/\s/)
      const tag = (spaceIdx === -1 ? content : content.slice(0, spaceIdx)).toLowerCase()
      const attrString = spaceIdx === -1 ? '' : content.slice(spaceIdx)
      const node = new MockNode(ELEMENT_NODE, tag)
      const attrRegex = /([\w-]+)(?:\s*=\s*"([^"]*)")?/g
      let attrMatch: RegExpExecArray | null
      while ((attrMatch = attrRegex.exec(attrString)) !== null) {
        node.attributes[attrMatch[1]] = attrMatch[2] ?? ''
      }
      const parent = stack[stack.length - 1]
      node.parentElement = parent
      parent.childNodes.push(node)
      if (!selfClosing && !VOID_ELEMENTS.has(tag)) {
        stack.push(node)
      }
      continue
    }
    const text = new MockNode(TEXT_NODE, '', token)
    const parent = stack[stack.length - 1]
    text.parentElement = parent
    parent.childNodes.push(text)
  }

  // expose body on document
  ;(doc as unknown as { body: MockNode }).body = body
  return doc
}

beforeAll(() => {
  globalThis.Node = class Node {
    static TEXT_NODE = TEXT_NODE
    static ELEMENT_NODE = ELEMENT_NODE
  } as unknown as typeof Node
  globalThis.DOMParser = class {
    parseFromString(html: string) {
      return parseHtml(html)
    }
  } as unknown as typeof DOMParser
})

describe('markdownUtil', () => {
  describe('hasMarkdownSyntax', () => {
    it('detects bold markdown', () => {
      expect(hasMarkdownSyntax('**bold**')).toBe(true)
    })
    it('detects italic markdown', () => {
      expect(hasMarkdownSyntax('*italic*')).toBe(true)
    })
    it('detects underline markdown', () => {
      expect(hasMarkdownSyntax('++underline++')).toBe(true)
    })
    it('detects heading', () => {
      expect(hasMarkdownSyntax('# heading')).toBe(true)
    })
    it('detects blockquote', () => {
      expect(hasMarkdownSyntax('> quote')).toBe(true)
    })
    it('detects unordered list', () => {
      expect(hasMarkdownSyntax('- item')).toBe(true)
    })
    it('detects ordered list', () => {
      expect(hasMarkdownSyntax('1. item')).toBe(true)
    })
    it('detects link', () => {
      expect(hasMarkdownSyntax('[link](http://example.com)')).toBe(true)
    })
    it('detects color syntax', () => {
      expect(hasMarkdownSyntax('[[red]]red text[[/red]]')).toBe(true)
    })
    it('returns false for plain text', () => {
      expect(hasMarkdownSyntax('plain text')).toBe(false)
    })
    it('returns false for empty string', () => {
      expect(hasMarkdownSyntax('')).toBe(false)
    })
  })

  describe('applyColorSyntax', () => {
    it('wraps color syntax with span style', () => {
      const result = applyColorSyntax('[[red]]hello[[/red]]')
      expect(result).toContain('<span style="color:#dc2626">hello</span>')
    })
    it('handles multiple colors', () => {
      const result = applyColorSyntax('[[red]]red[[/red]] [[blue]]blue[[/blue]]')
      expect(result).toContain('color:#dc2626')
      expect(result).toContain('color:#2563eb')
    })
    it('escapes HTML inside color', () => {
      const result = applyColorSyntax('[[red]]<script>[[/red]]')
      expect(result).not.toContain('<script>')
      expect(result).toContain('&lt;script&gt;')
    })
    it('returns original text if no color syntax', () => {
      expect(applyColorSyntax('plain')).toBe('plain')
    })
  })

  describe('markdownToHtml', () => {
    it('escapes HTML', () => {
      const html = markdownToHtml('<script>alert(1)</script>')
      expect(html).toContain('&lt;script&gt;')
      expect(html).not.toContain('<script>')
    })
    it('converts bold', () => {
      const html = markdownToHtml('**bold**')
      expect(html).toContain('<strong>bold</strong>')
    })
    it('converts italic', () => {
      const html = markdownToHtml('*italic*')
      expect(html).toContain('<em>italic</em>')
    })
    it('converts underline', () => {
      const html = markdownToHtml('++underline++')
      expect(html).toContain('<u>underline</u>')
    })
    it('converts heading', () => {
      const html = markdownToHtml('# Heading')
      expect(html).toContain('<h1')
      expect(html).toContain('Heading</h1>')
    })
    it('converts blockquote', () => {
      const html = markdownToHtml('> quote')
      expect(html).toContain('<blockquote')
      expect(html).toContain('quote')
    })
    it('converts unordered list', () => {
      const html = markdownToHtml('- item1\n- item2')
      expect(html).toContain('<ul>')
      expect(html).toContain('<li>item1</li>')
    })
    it('converts ordered list', () => {
      const html = markdownToHtml('1. first\n2. second')
      expect(html).toContain('<ol>')
      expect(html).toContain('<li>first</li>')
    })
    it('converts link', () => {
      const html = markdownToHtml('[link](http://example.com)')
      expect(html).toContain('<a href="http://example.com"')
      expect(html).toContain('>link</a>')
    })
    it('produces fenced code block with copy button wrapper', () => {
      const html = markdownToHtml('```js\nconst x = 1\n```')
      expect(html).toContain('data-code-block')
      expect(html).toContain('copy-code-btn')
      expect(html).toContain('const x = 1')
    })
    it('renders single-line and no-lang triple-backtick code blocks', () => {
      const singleLine = markdownToHtml('```123```')
      expect(singleLine).toContain('data-code-block')
      expect(singleLine).toContain('123')
      const noLang = markdownToHtml('```\n123\n```')
      expect(noLang).toContain('data-code-block')
      expect(noLang).toContain('123')
    })
    it('escapes angle brackets cleanly without splitting HTML entities in code blocks', () => {
      const html = markdownToHtml('```\n#include <iostream>\nreturn a < 0;\n```')
      expect(html).toContain('&lt;')
      expect(html).toContain('&gt;')
      expect(html).not.toContain('>&<')
    })
    it('converts color syntax to a styled span', () => {
      const html = markdownToHtml('[[red]]red text[[/red]]')
      expect(html).toContain('<span style="color:#dc2626">red text</span>')
      expect(html).toContain('<p>')
    })
    it('keeps HTML inside color syntax escaped', () => {
      const html = markdownToHtml('[[red]]<script>alert(1)</script>[[/red]]')
      expect(html).toContain('<span style="color:#dc2626">')
      expect(html).toContain('&lt;script&gt;')
      expect(html).not.toContain('<script>')
    })
  })

  describe('htmlToMarkdown', () => {
    it('returns empty for empty input', () => {
      expect(htmlToMarkdown('')).toBe('')
    })
    it('converts bold back', () => {
      const md = htmlToMarkdown('<strong>bold</strong>')
      expect(md).toBe('**bold**')
    })
    it('converts italic back', () => {
      const md = htmlToMarkdown('<em>italic</em>')
      expect(md).toBe('*italic*')
    })
    it('converts underline back', () => {
      const md = htmlToMarkdown('<u>underline</u>')
      expect(md).toBe('++underline++')
    })
    it('converts heading back', () => {
      const md = htmlToMarkdown('<h1>Heading</h1>')
      expect(md).toBe('# Heading')
    })
    it('converts blockquote back', () => {
      const md = htmlToMarkdown('<blockquote>quote</blockquote>')
      expect(md).toBe('> quote')
    })
    it('converts link back', () => {
      const md = htmlToMarkdown('<a href="http://example.com">link</a>')
      expect(md).toBe('[link](http://example.com)')
    })
    it('strips copy-code-btn and code-block wrappers', () => {
      const html = `<div data-code-block><button class="copy-code-btn"></button><pre><code class="lang-js">code</code></pre></div>`
      const md = htmlToMarkdown(html)
      expect(md).not.toContain('copy-code-btn')
      expect(md).not.toContain('data-code-block')
      expect(md).toContain('```js')
      expect(md).toContain('code')
    })
    it('round-trips simple message', () => {
      const original = 'Hello **world**'
      const html = markdownToHtml(original)
      const back = htmlToMarkdown(html)
      expect(back).toContain('**world**')
    })
  })

  describe('formatMessagePreview', () => {
    it('returns empty for empty', () => {
      expect(formatMessagePreview('')).toBe('')
    })
    it('returns sticker label', () => {
      expect(formatMessagePreview(JSON.stringify({ type: 'sticker' }))).toBe('[Sticker]')
    })
    it('returns attachment label', () => {
      expect(formatMessagePreview(JSON.stringify({ attachment: [{}] }))).toBe('[Tệp đính kèm]')
    })
    it('extracts content from JSON', () => {
      expect(formatMessagePreview(JSON.stringify({ content: 'hello' }))).toBe('hello')
    })
    it('strips markdown from plain text', () => {
      expect(formatMessagePreview('**bold**')).toBe('bold')
    })
    it('strips link markdown', () => {
      expect(formatMessagePreview('[link](http://example.com)')).toBe('link')
    })
    it('handles invalid JSON', () => {
      expect(formatMessagePreview('{invalid')).toBe('{invalid')
    })
  })
})
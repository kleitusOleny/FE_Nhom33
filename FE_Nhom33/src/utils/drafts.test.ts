import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  getDraft,
  saveDraft,
  clearDraft,
  getDraftPreview,
  previewFromDraftHtml,
  getDraftsSnapshot,
  parseDraftsSnapshot,
  subscribeDrafts,
} from './drafts'

const storage: Record<string, string> = {}

beforeEach(() => {
  Object.keys(storage).forEach(k => delete storage[k])
  globalThis.localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => { storage[key] = value },
    removeItem: (key: string) => { delete storage[key] },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]) },
    get length() { return Object.keys(storage).length },
    key: (index: number) => Object.keys(storage)[index] ?? null,
  }
  globalThis.window = {
    dispatchEvent: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as Window & typeof globalThis
  globalThis.Event = class Event {
    type: string
    constructor(type: string) { this.type = type }
  } as unknown as typeof Event
})

describe('drafts', () => {
  describe('getDraft', () => {
    it('returns empty for empty key', () => {
      expect(getDraft('')).toBe('')
    })
    it('returns empty when no draft', () => {
      expect(getDraft('0-alice')).toBe('')
    })
    it('returns saved draft', () => {
      saveDraft('0-alice', '<p>hello</p>')
      expect(getDraft('0-alice')).toBe('<p>hello</p>')
    })
  })

  describe('saveDraft', () => {
    it('saves draft to localStorage', () => {
      saveDraft('0-alice', '<p>hello</p>')
      const raw = storage['chat_drafts_v1']
      expect(raw).toBeDefined()
      const parsed = JSON.parse(raw)
      expect(parsed['0-alice']).toBe('<p>hello</p>')
    })
    it('does not save empty draft', () => {
      saveDraft('0-alice', '')
      expect(storage['chat_drafts_v1']).toBeUndefined()
    })
    it('removes draft when saving empty', () => {
      saveDraft('0-alice', '<p>hello</p>')
      saveDraft('0-alice', '')
      expect(getDraft('0-alice')).toBe('')
    })
    it('does nothing for empty key', () => {
      saveDraft('', '<p>hello</p>')
      expect(storage['chat_drafts_v1']).toBeUndefined()
    })
    it('skips save if identical', () => {
      saveDraft('0-alice', '<p>hello</p>')
      const first = storage['chat_drafts_v1']
      saveDraft('0-alice', '<p>hello</p>')
      expect(storage['chat_drafts_v1']).toBe(first)
    })
  })

  describe('clearDraft', () => {
    it('clears existing draft', () => {
      saveDraft('0-alice', '<p>hello</p>')
      clearDraft('0-alice')
      expect(getDraft('0-alice')).toBe('')
    })
    it('does nothing for missing key', () => {
      clearDraft('0-alice')
      expect(storage['chat_drafts_v1']).toBeUndefined()
    })
  })

  describe('getDraftPreview', () => {
    it('returns stripped preview', () => {
      saveDraft('0-alice', '<p>hello <strong>world</strong></p>')
      expect(getDraftPreview('0-alice')).toBe('hello world')
    })
    it('truncates long preview', () => {
      saveDraft('0-alice', '<p>' + 'a'.repeat(100) + '</p>')
      const preview = getDraftPreview('0-alice', 60)
      expect(preview.length).toBe(61) // 60 + ellipsis
      expect(preview.endsWith('…')).toBe(true)
    })
  })

  describe('previewFromDraftHtml', () => {
    it('strips HTML tags', () => {
      expect(previewFromDraftHtml('<p>hello <strong>world</strong></p>')).toBe('hello world')
    })
    it('decodes entities', () => {
      expect(previewFromDraftHtml('a &amp; b &lt; c')).toBe('a & b < c')
    })
  })

  describe('getDraftsSnapshot / parseDraftsSnapshot', () => {
    it('returns empty snapshot initially', () => {
      expect(getDraftsSnapshot()).toBe('{}')
    })
    it('parses valid snapshot', () => {
      expect(parseDraftsSnapshot('{"0-alice":"<p>hi</p>"}')).toEqual({ '0-alice': '<p>hi</p>' })
    })
    it('returns empty for invalid snapshot', () => {
      expect(parseDraftsSnapshot('invalid')).toEqual({})
    })
  })

  describe('subscribeDrafts', () => {
    it('registers listener', () => {
      const listener = vi.fn()
      const unsubscribe = subscribeDrafts(listener)
      // Should not throw
      expect(unsubscribe).toBeInstanceOf(Function)
      unsubscribe()
    })
  })
})
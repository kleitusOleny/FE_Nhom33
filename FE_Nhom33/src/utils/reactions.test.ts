import { describe, it, expect, beforeEach } from 'vitest'
import { getReactions, toggleReaction, REACTION_EMOJIS } from './reactions'

// Minimal localStorage mock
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
})

describe('reactions', () => {
  describe('getReactions', () => {
    it('returns empty for invalid messageId', () => {
      expect(getReactions(0)).toEqual([])
      expect(getReactions(-1)).toEqual([])
      expect(getReactions(NaN)).toEqual([])
      expect(getReactions(Infinity)).toEqual([])
    })

    it('returns empty when no reactions stored', () => {
      expect(getReactions(1)).toEqual([])
    })

    it('returns reactions for message', () => {
      toggleReaction(1, '👍')
      expect(getReactions(1)).toEqual(['👍'])
    })
  })

  describe('toggleReaction', () => {
    it('adds reaction', () => {
      const result = toggleReaction(1, '👍')
      expect(result).toEqual(['👍'])
      expect(getReactions(1)).toEqual(['👍'])
    })

    it('removes reaction when already present', () => {
      toggleReaction(1, '👍')
      const result = toggleReaction(1, '👍')
      expect(result).toEqual([])
      expect(getReactions(1)).toEqual([])
    })

    it('persists to localStorage', () => {
      toggleReaction(1, '❤️')
      const raw = storage['chat_reactions_v1']
      expect(raw).toBeDefined()
      const parsed = JSON.parse(raw)
      expect(parsed['1']).toEqual(['❤️'])
    })

    it('removes key when last reaction removed', () => {
      toggleReaction(1, '👍')
      toggleReaction(1, '👍')
      const raw = storage['chat_reactions_v1']
      const parsed = JSON.parse(raw)
      expect(parsed['1']).toBeUndefined()
    })

    it('ignores invalid messageId', () => {
      expect(toggleReaction(0, '👍')).toEqual([])
      expect(toggleReaction(-1, '👍')).toEqual([])
    })

    it('handles multiple reactions on same message', () => {
      toggleReaction(1, '👍')
      toggleReaction(1, '❤️')
      expect(getReactions(1)).toEqual(['👍', '❤️'])
    })

    it('exposes REACTION_EMOJIS', () => {
      expect(REACTION_EMOJIS).toContain('👍')
      expect(REACTION_EMOJIS.length).toBeGreaterThan(0)
    })
  })
})
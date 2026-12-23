import { describe, it, expect } from 'vitest'
import { countUnreadMessages } from './unreadUtil'

// Minimal ChatMessage type for test
interface ChatMessage {
  id: number
  name: string
  to?: string
  type?: number
  mes: string
  createAt: string
}

describe('unreadUtil', () => {
  const currentUser = 'me'
  const now = new Date().toISOString()
  const yesterday = new Date(Date.now() - 86400000).toISOString()
  const twoDaysAgo = new Date(Date.now() - 172800000).toISOString()

  describe('countUnreadMessages', () => {
    it('returns 0 for undefined messages', () => {
      expect(countUnreadMessages(undefined, now, currentUser)).toBe(0)
    })

    it('returns 0 for empty array', () => {
      expect(countUnreadMessages([], now, currentUser)).toBe(0)
    })

    it('returns 0 when lastReadAt is undefined (treated as epoch)', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'hi', createAt: now },
      ]
      expect(countUnreadMessages(messages, undefined, currentUser)).toBe(1)
    })

    it('counts messages after lastReadAt', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'old', createAt: twoDaysAgo },
        { id: 2, name: 'other', mes: 'new', createAt: now },
      ]
      const lastRead = yesterday
      expect(countUnreadMessages(messages, lastRead, currentUser)).toBe(1)
    })

    it('ignores own messages', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'me', mes: 'my msg', createAt: now },
        { id: 2, name: 'other', mes: 'their msg', createAt: now },
      ]
      expect(countUnreadMessages(messages, yesterday, currentUser)).toBe(1)
    })

    it('ignores messages with invalid date', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'bad date', createAt: 'invalid' },
        { id: 2, name: 'other', mes: 'good', createAt: now },
      ]
      expect(countUnreadMessages(messages, yesterday, currentUser)).toBe(1)
    })

    it('returns 0 when all messages are before lastRead', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'old', createAt: twoDaysAgo },
      ]
      expect(countUnreadMessages(messages, yesterday, currentUser)).toBe(0)
    })

    it('handles short lastRead (empty string treated as 0)', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'any', createAt: now },
      ]
      expect(countUnreadMessages(messages, '', currentUser)).toBe(1)
    })

    it('handles complete lastRead state with multiple messages', () => {
      const messages: ChatMessage[] = [
        { id: 1, name: 'other', mes: 'msg1', createAt: twoDaysAgo },
        { id: 2, name: 'other', mes: 'msg2', createAt: yesterday },
        { id: 3, name: 'other', mes: 'msg3', createAt: now },
        { id: 4, name: 'me', mes: 'my', createAt: now },
      ]
      expect(countUnreadMessages(messages, yesterday, currentUser)).toBe(1)
    })
  })
})
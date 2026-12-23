import { describe, it, expect, beforeAll } from 'vitest'
import {
  searchAllConversations,
  groupSearchResults,
  type SearchResult,
} from './searchUtil'

// Mock localStorage before importing unreadSlice (imported by searchUtil)
const storage: Record<string, string> = {}
beforeAll(() => {
  globalThis.localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => { storage[key] = value },
    removeItem: (key: string) => { delete storage[key] },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]) },
    get length() { return Object.keys(storage).length },
    key: (index: number) => Object.keys(storage)[index] ?? null,
  }
})

// Types from chatSlice
interface ChatMessage {
  id: number
  name: string
  to?: string
  type?: number
  mes: string
  createAt: string
}
interface RoomData {
  name: string
  own?: string
  members: { id: number; name: string }[]
  messages: ChatMessage[]
}

const currentUser = 'me'
const now = new Date().toISOString()
const yesterday = new Date(Date.now() - 86400000).toISOString()
const twoDaysAgo = new Date(Date.now() - 172800000).toISOString()

function makeMsg(id: number, name: string, content: string, time: string): ChatMessage {
  return { id, name, mes: JSON.stringify({ content }), createAt: time }
}

function makeRoom(name: string, messages: ChatMessage[]): RoomData {
  return {
    name,
    members: [{ id: 1, name: 'me' }, { id: 2, name: 'other' }],
    messages,
  }
}

describe('searchUtil', () => {
  describe('searchAllConversations', () => {
    it('returns empty for empty keyword', () => {
      const result = searchAllConversations({}, {}, '', {}, currentUser)
      expect(result).toEqual([])
    })

    it('returns empty for whitespace keyword', () => {
      const result = searchAllConversations({}, {}, '   ', {}, currentUser)
      expect(result).toEqual([])
    })

    it('searches DM history', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'hello world', now),
          makeMsg(2, 'alice', 'goodbye', yesterday),
        ],
      }
      const result = searchAllConversations(peopleHistory, {}, 'hello', {}, currentUser)
      expect(result.length).toBe(1)
      expect(result[0].snippet).toContain('hello')
      expect(result[0].conversationType).toBe(0)
      expect(result[0].conversationName).toBe('alice')
    })

    it('searches group history', () => {
      const roomHistory = {
        general: makeRoom('general', [
          makeMsg(1, 'other', 'welcome all', now),
        ]),
      }
      const result = searchAllConversations({}, roomHistory, 'welcome', {}, currentUser)
      expect(result.length).toBe(1)
      expect(result[0].conversationType).toBe(1)
      expect(result[0].conversationName).toBe('general')
    })

    it('groups results by conversation', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'hello', now),
          makeMsg(2, 'alice', 'hello again', yesterday),
        ],
      }
      const result = searchAllConversations(peopleHistory, {}, 'hello', {}, currentUser)
      expect(result.length).toBe(2)
    })

    it('filters by peer sender name', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'from alice', now),
          makeMsg(2, 'me', 'from me', now),
        ],
      }
      const result = searchAllConversations(
        peopleHistory,
        {},
        'from',
        { sender: 'alice' },
        currentUser
      )
      expect(result.length).toBe(1)
      expect(result[0].senderName).toBe('alice')
    })

    it('returns own messages when filtering by own sender name', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'from alice', now),
          makeMsg(2, 'me', 'from me', now),
        ],
      }
      const result = searchAllConversations(
        peopleHistory,
        {},
        'from',
        { sender: 'me' },
        currentUser
      )
      expect(result.length).toBe(1)
      expect(result[0].senderName).toBe('me')
    })

    it('returns all messages when no sender filter', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'from alice', now),
          makeMsg(2, 'me', 'from me', now),
        ],
      }
      const result = searchAllConversations(peopleHistory, {}, 'from', {}, currentUser)
      expect(result.length).toBe(2)
    })

    it('filters by dateFrom', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'match old', twoDaysAgo),
          makeMsg(2, 'alice', 'match new', now),
        ],
      }
      const result = searchAllConversations(
        peopleHistory,
        {},
        'match',
        { dateFrom: yesterday },
        currentUser
      )
      expect(result.length).toBe(1)
      expect(result[0].createAt).toBe(now)
    })

    it('filters by dateTo', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'match old', twoDaysAgo),
          makeMsg(2, 'alice', 'match new', now),
        ],
      }
      const result = searchAllConversations(
        peopleHistory,
        {},
        'match',
        { dateTo: yesterday },
        currentUser
      )
      expect(result.length).toBe(1)
      expect(result[0].createAt).toBe(twoDaysAgo)
    })

    it('filters by contentType text', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'plain text', now),
        ],
      }
      const result = searchAllConversations(
        peopleHistory,
        {},
        'plain',
        { contentType: 'text' },
        currentUser
      )
      expect(result.length).toBe(1)
    })

    it('sorts results by time descending', () => {
      const peopleHistory = {
        alice: [
          makeMsg(1, 'alice', 'sort first', twoDaysAgo),
          makeMsg(2, 'alice', 'sort second', yesterday),
          makeMsg(3, 'alice', 'sort third', now),
        ],
      }
      const result = searchAllConversations(peopleHistory, {}, 'sort', {}, currentUser)
      expect(result[0].createAt).toBe(now)
      expect(result[1].createAt).toBe(yesterday)
      expect(result[2].createAt).toBe(twoDaysAgo)
    })
  })

  describe('groupSearchResults', () => {
    it('groups by conversationKey', () => {
      const results: SearchResult[] = [
        { conversationKey: '0-alice', conversationName: 'alice', conversationType: 0, messageId: 1, snippet: 'a', senderName: 'alice', createAt: now, contentType: 'text' },
        { conversationKey: '0-alice', conversationName: 'alice', conversationType: 0, messageId: 2, snippet: 'b', senderName: 'alice', createAt: yesterday, contentType: 'text' },
        { conversationKey: '1-general', conversationName: 'general', conversationType: 1, messageId: 3, snippet: 'c', senderName: 'other', createAt: now, contentType: 'text' },
      ]
      const grouped = groupSearchResults(results, 3)
      expect(grouped.length).toBe(2)
      const aliceGroup = grouped.find(g => g.conversationKey === '0-alice')!
      expect(aliceGroup.matches.length).toBe(2)
      expect(aliceGroup.hasMore).toBe(false)
    })

    it('limits matches per conversation', () => {
      const results: SearchResult[] = Array.from({ length: 5 }, (_, i) => ({
        conversationKey: '0-alice',
        conversationName: 'alice',
        conversationType: 0 as const,
        messageId: i + 1,
        snippet: `msg${i}`,
        senderName: 'alice',
        createAt: now,
        contentType: 'text' as const,
      }))
      const grouped = groupSearchResults(results, 3)
      expect(grouped[0].matches.length).toBe(3)
      expect(grouped[0].hasMore).toBe(true)
    })

    it('returns empty for empty input', () => {
      expect(groupSearchResults([])).toEqual([])
    })
  })
})
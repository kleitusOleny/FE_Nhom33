import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import DateUtil from './DateUtil'

describe('DateUtil', () => {
  describe('parse', () => {
    it('returns null for null/undefined/empty', () => {
      expect(DateUtil.parse(null)).toBeNull()
      expect(DateUtil.parse(undefined)).toBeNull()
      expect(DateUtil.parse('')).toBeNull()
    })

    it('parses valid ISO string', () => {
      const d = DateUtil.parse('2026-01-01T00:00:00Z')
      expect(d).toBeInstanceOf(Date)
    })

    it('returns null for invalid string', () => {
      expect(DateUtil.parse('invalid')).toBeNull()
    })

    it('normalizes space-separated datetime', () => {
      const d = DateUtil.parse('2026-01-01 12:30:00')
      expect(d).toBeInstanceOf(Date)
    })
  })

  describe('formatTime', () => {
    it('returns empty for invalid input', () => {
      expect(DateUtil.formatTime('invalid')).toBe('')
    })
    it('formats time in vi-VN', () => {
      const d = new Date(2026, 0, 1, 14, 30)
      const formatted = DateUtil.formatTime(d)
      expect(formatted).toMatch(/\d{2}:\d{2}/)
    })
  })

  describe('formatChatTime', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0))
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('returns time for today', () => {
      const today = new Date(2026, 0, 15, 9, 30)
      const result = DateUtil.formatChatTime(today)
      expect(result).toMatch(/\d{2}:\d{2}/)
      expect(result).not.toBe('Hôm nay')
      expect(result).not.toBe('Hôm qua')
    })

    it('returns "Hôm qua" for yesterday', () => {
      const yesterday = new Date(2026, 0, 14, 9, 30)
      expect(DateUtil.formatChatTime(yesterday)).toBe('Hôm qua')
    })

    it('returns formatted date for older dates', () => {
      const older = new Date(2026, 0, 10, 9, 30)
      const result = DateUtil.formatChatTime(older)
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
    })

    it('returns empty for invalid', () => {
      expect(DateUtil.formatChatTime('invalid')).toBe('')
    })
  })

  describe('formatFullDateTime', () => {
    it('returns empty for invalid', () => {
      expect(DateUtil.formatFullDateTime('invalid')).toBe('')
    })
    it('includes time and date', () => {
      const d = new Date(2026, 0, 1, 14, 30)
      const result = DateUtil.formatFullDateTime(d)
      expect(result).toMatch(/\d{2}:\d{2}/)
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
    })
  })

  describe('formatRelative', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0))
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('returns "Vừa xong" for < 60 seconds', () => {
      const d = new Date(Date.now() - 30000)
      expect(DateUtil.formatRelative(d)).toBe('Vừa xong')
    })

    it('returns minutes ago', () => {
      const d = new Date(Date.now() - 120000)
      expect(DateUtil.formatRelative(d)).toBe('2 phút trước')
    })

    it('returns hours ago', () => {
      const d = new Date(Date.now() - 7200000)
      expect(DateUtil.formatRelative(d)).toBe('2 giờ trước')
    })

    it('returns days ago', () => {
      const d = new Date(Date.now() - 172800000)
      expect(DateUtil.formatRelative(d)).toBe('2 ngày trước')
    })
  })
})
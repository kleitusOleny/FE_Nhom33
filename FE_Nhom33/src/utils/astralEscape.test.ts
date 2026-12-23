import { describe, it, expect } from 'vitest'
import { escapeAstral } from './astralEscape'

describe('astralEscape', () => {
  it('escapes a single emoji to ASCII surrogate-pair escapes', () => {
    const out = escapeAstral('😊')
    expect(out).toBe('\\uD83D\\uDE0A')
    expect([...out].every((c) => c.charCodeAt(0) < 128)).toBe(true)
  })

  it('round-trips through JSON.parse back to the original emoji', () => {
    const original = '😊'
    expect(JSON.parse('"' + escapeAstral(original) + '"')).toBe(original)
  })

  it('leaves BMP characters untouched', () => {
    expect(escapeAstral('☺')).toBe('☺')
    expect(escapeAstral('café')).toBe('café')
    expect(escapeAstral('xin chào')).toBe('xin chào')
  })

  it('escapes only the emoji in a mixed string', () => {
    expect(escapeAstral('xin chào 😊 bạn')).toBe('xin chào \\uD83D\\uDE0A bạn')
  })

  it('leaves empty and long ASCII strings unchanged', () => {
    expect(escapeAstral('')).toBe('')
    const long = 'a'.repeat(4000)
    expect(escapeAstral(long)).toBe(long)
  })
})

import { describe, expect, it } from 'vitest'
import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_CODE_PATTERN,
  isValidRoomCode,
  normalizeRoomCode,
} from './roomCode'

describe('roomCode', () => {
  it('expone el alfabeto, la longitud y el patrón contratados', () => {
    expect(ROOM_CODE_ALPHABET).toBe('23456789ABCDEFGHJKMNPQRSTVWXYZ')
    expect(ROOM_CODE_LENGTH).toBe(8)
    expect(ROOM_CODE_PATTERN.test('ABCD2345')).toBe(true)
  })

  it('normaliza espacios y minúsculas', () => {
    expect(normalizeRoomCode('  abcd2345  ')).toBe('ABCD2345')
    expect(normalizeRoomCode('xYz7')).toBe('XYZ7')
  })

  it('valida el código después de normalizarlo', () => {
    expect(isValidRoomCode(' abcd2345 ')).toBe(true)
    expect(isValidRoomCode('23456789')).toBe(true)
    expect(isValidRoomCode('ABCD234')).toBe(false)
    expect(isValidRoomCode('ABCD23450')).toBe(false)
    expect(isValidRoomCode('ABCD0FGH')).toBe(false)
    expect(isValidRoomCode('ABCD1FGH')).toBe(false)
    expect(isValidRoomCode('ABCDIFGH')).toBe(false)
    expect(isValidRoomCode('ABCDLFGH')).toBe(false)
    expect(isValidRoomCode('ABCDOFGH')).toBe(false)
    expect(isValidRoomCode('ABCDFGUH')).toBe(false)
    expect(isValidRoomCode('ABCD1O45')).toBe(false)
    expect(isValidRoomCode('ABCDILOU')).toBe(false)
    expect(isValidRoomCode('')).toBe(false)
  })
})

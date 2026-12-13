import { describe, expect, it } from 'vitest'
import { pluralize } from './pluralize'

describe('pluralize', () => {
  it('returns the correct Russian form for a given number', () => {
    expect(pluralize(0, ['место', 'места', 'мест'])).toBe('0 мест')
    expect(pluralize(1, ['место', 'места', 'мест'])).toBe('1 место')
    expect(pluralize(2, ['место', 'места', 'мест'])).toBe('2 места')
    expect(pluralize(3, ['место', 'места', 'мест'])).toBe('3 места')
    expect(pluralize(4, ['место', 'места', 'мест'])).toBe('4 места')
    expect(pluralize(5, ['место', 'места', 'мест'])).toBe('5 мест')
    expect(pluralize(11, ['место', 'места', 'мест'])).toBe('11 мест')
    expect(pluralize(12, ['место', 'места', 'мест'])).toBe('12 мест')
    expect(pluralize(13, ['место', 'места', 'мест'])).toBe('13 мест')
    expect(pluralize(14, ['место', 'места', 'мест'])).toBe('14 мест')
    expect(pluralize(21, ['место', 'места', 'мест'])).toBe('21 место')
    expect(pluralize(22, ['место', 'места', 'мест'])).toBe('22 места')
    expect(pluralize(25, ['место', 'места', 'мест'])).toBe('25 мест')
    expect(pluralize(101, ['место', 'места', 'мест'])).toBe('101 место')
    expect(pluralize(111, ['место', 'места', 'мест'])).toBe('111 мест')
  })
})

import { describe, expect, it } from 'vitest'
import { cardRowSpans } from './cardGrid'

describe('cardRowSpans', () => {
  it.each([
    [2, [3, 3]],
    [4, [3, 3, 3, 3]],
    [5, [2, 2, 2, 3, 3]],
    [6, [2, 2, 2, 2, 2, 2]],
    [7, [2, 2, 2, 3, 3, 3, 3]],
    [12, Array(12).fill(2)],
  ])('balances %i cards into rows of at most three (6-column grid)', (count, spans) => {
    expect(cardRowSpans(count)).toEqual(spans)
  })

  it('gives a single card the full row', () => {
    expect(cardRowSpans(1)).toEqual([6])
  })
})

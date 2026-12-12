/**
 * Column spans (on a 6-column grid) for the application cards, including the trailing "add" card.
 * Rows hold at most three cards and are balanced, fuller rows first: 4 cards -> 2+2 (Figma B01),
 * 5 -> 3+2 (Figma B05), 7 -> 3+2+2. Each card spans 6 / cards-in-its-row.
 */
export function cardRowSpans(count: number): number[] {
  if (count <= 0) return []
  const rows = Math.ceil(count / 3)
  const base = Math.floor(count / rows)
  const fuller = count % rows
  return Array.from({ length: rows }, (_, row) => (row < fuller ? base + 1 : base)).flatMap(perRow => Array<number>(perRow).fill(6 / perRow))
}

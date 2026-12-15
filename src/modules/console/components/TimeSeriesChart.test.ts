import { fireEvent, render, screen } from '@testing-library/vue'
import { expect, it } from 'vitest'
import TimeSeriesChart from './TimeSeriesChart.vue'
const points = [{ date: '2026-12-05', value: 3 }, { date: '2026-12-06', value: 7 }, { date: '2026-12-07', value: 0 }]
const props = { title: 'Movimientos', points, format: (value: number) => String(value) }
it('shows the exact value and weekday of the hovered day and hides it on leave', async () => {
  render(TimeSeriesChart, { props })
  const days = screen.getAllByRole('listitem')
  await fireEvent.mouseEnter(days[1]!)
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('dom 06/12/2026')
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('7')
  await fireEvent.mouseEnter(days[2]!)
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('lun 07/12/2026')
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('0')
  await fireEvent.mouseLeave(screen.getByRole('list'))
  expect(screen.queryByTestId('series-tooltip')).not.toBeInTheDocument()
})
it('lets keyboard users read every day with the arrow keys', async () => {
  render(TimeSeriesChart, { props })
  const days = screen.getAllByRole('listitem')
  expect(days[0]).toHaveAccessibleName('sáb 05/12/2026: 3')
  days[0]!.focus()
  await fireEvent.focus(days[0]!)
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('3')
  await fireEvent.keyDown(days[0]!, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(days[1])
  expect(screen.getByTestId('series-tooltip')).toHaveTextContent('7')
})
it('labels the vertical axis with a rounded maximum, its half and zero', () => {
  render(TimeSeriesChart, { props })
  expect(screen.getByTestId('series-axis')).toHaveTextContent(/^1050$/)
})

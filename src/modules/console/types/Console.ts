export type Widget = 'KPI' | 'TIME_SERIES' | 'BREAKDOWN' | 'TABLE'
export type Unit = 'COUNT' | 'CURRENCY' | 'PERCENT' | 'DECIMAL'
export type ColumnType = 'TEXT' | 'NUMBER' | 'DATE' | 'DATETIME' | 'BOOLEAN' | 'STATUS'
export type FieldType = 'TEXT' | 'NUMBER' | 'DATE' | 'DATETIME' | 'BOOLEAN' | 'ENUM'
export interface ConsoleMetric { id: string; title: string; subtitle: string | null; section: string | null; widget: Widget; unit: Unit; currency: string | null; period: boolean }
export interface ConsoleColumn { id: string; label: string; type: ColumnType }
export interface ConsoleField { id: string; label: string; type: FieldType; required: boolean; options: string[] }
export interface ConsoleAction { id: string; title: string; scope: 'COLLECTION' | 'ITEM'; danger: boolean; confirmation: string | null; fields: ConsoleField[]; availableWhen?: { column: string; values: string[] } | null }
export interface ConsoleResource { id: string; title: string; subtitle: string | null; searchable: boolean; columns: ConsoleColumn[]; actions: ConsoleAction[] }
export interface ConsoleCatalog { available: boolean; metrics: ConsoleMetric[]; resources: ConsoleResource[] }
export type CellValue = string | number | boolean | null
export interface MetricData {
  metricId: string; widget: Widget; unit: Unit; currency: string | null
  value?: number | null
  points?: { date: string; value: number }[]
  items?: { label: string; value: number }[]
  columns?: ConsoleColumn[]
  rows?: Record<string, CellValue>[]
}
export interface ResourceRow { id: string; values: Record<string, CellValue> }
export interface ResourcePage { content: ResourceRow[]; page: number; size: number; totalElements: number; totalPages: number }
export interface ActionOutcome { status: 'CONFIRMED' | 'REJECTED' | 'UNCERTAIN'; message: string; fieldErrors: Record<string, string> }
export type FieldValue = string | number | boolean | null
export interface ConsoleApplication { id: string; name: string; code: string; status: string; verified: boolean }
export interface Period { from: string; to: string }

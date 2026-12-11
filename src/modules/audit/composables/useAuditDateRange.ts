import { computed, ref } from 'vue'
export function useAuditDateRange(apply: (from: string, to: string) => unknown) {
  const from = ref('')
  const to = ref('')
  const custom = ref(false)
  const error = computed(() => from.value && to.value && from.value > to.value ? 'La fecha final debe ser igual o posterior a la inicial.' : null)
  function select(value: string) {
    if (value === 'custom') { custom.value = true; return }
    if (value === 'all') { void apply('', ''); return }
    const end = new Date()
    end.setUTCHours(23, 59, 59, 999)
    const start = new Date(end)
    start.setUTCDate(start.getUTCDate() - 6)
    start.setUTCHours(0, 0, 0, 0)
    void apply(start.toISOString(), end.toISOString())
  }
  function submit() {
    if (!from.value || !to.value || error.value) return false
    void apply(`${from.value}T00:00:00.000Z`, `${to.value}T23:59:59.999Z`)
    custom.value = false
    return true
  }
  return { from, to, custom, error, select, submit }
}

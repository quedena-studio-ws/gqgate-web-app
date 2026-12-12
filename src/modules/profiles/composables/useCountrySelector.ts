import { computed, ref } from 'vue'
import { countries } from '../types/countries'
export function useCountrySelector() {
 const query = ref('')
 const filteredCountries = computed(() => {
  const term = query.value.trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('es')
  return countries.filter(country => (country.label + ' ' + country.value).normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('es').includes(term))
 })
 return { query, filteredCountries }
}

import { createApp, h } from 'vue'
import RoleSelector from '../../../src/modules/assignments/components/RoleSelector.vue'
import '../../../src/assets/main.css'
const labels = ['Todos los roles', 'Sin roles', 'revisor_nomina', 'auditor_lectura', 'operador_altas', 'administrador_nomina', 'soporte_nomina']
createApp({ render: () => h(RoleSelector, { open: true, title: 'Filtro de roles', options: labels.map(label => ({ value: label, label })) }) }).mount('#app')

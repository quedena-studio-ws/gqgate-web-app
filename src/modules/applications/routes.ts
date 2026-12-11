import type { RouteRecordRaw } from 'vue-router'
export const routes: RouteRecordRaw[] = [{ path: '/applications', name: 'applications', component: () => import('./views/ApplicationsView.vue') }]

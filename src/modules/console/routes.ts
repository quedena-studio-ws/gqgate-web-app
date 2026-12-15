import type { RouteRecordRaw } from 'vue-router'
export const routes: RouteRecordRaw[] = [
  { path: '/applications/:applicationId/console', name: 'application-console', component: () => import('./views/ApplicationConsoleView.vue') },
]

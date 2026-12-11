import type { RouteRecordRaw } from 'vue-router'
export const routes: RouteRecordRaw[] = [
  { path: '/applications', name: 'applications', component: () => import('./views/ApplicationsView.vue') },
  { path: '/applications/new', name: 'application-new', component: () => import('./views/ApplicationFormView.vue') },
  { path: '/applications/:applicationId', name: 'application-connection', component: () => import('./views/ApplicationConnectionView.vue') },
  { path: '/applications/:applicationId/edit', name: 'application-edit', component: () => import('./views/ApplicationFormView.vue') },
]

import type { RouteRecordRaw } from 'vue-router'
export const routes: RouteRecordRaw[] = [
  { path: '/applications/:applicationId/users', name: 'application-users', component: () => import('./views/ApplicationDirectoryView.vue') },
  { path: '/applications/:applicationId/roles', name: 'application-roles', component: () => import('./views/ApplicationDirectoryView.vue') },
  { path: '/applications/:applicationId/users/:userId', name: 'user-assignments', component: () => import('./views/UserAssignmentsView.vue') },
  { path: '/access-changes/:changeId', name: 'access-change', component: () => import('./views/AccessChangeView.vue') },
]

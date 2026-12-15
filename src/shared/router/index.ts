import { createRouter, createWebHistory } from 'vue-router'
import type { Pinia } from 'pinia'
import { routes as iamRoutes } from '@/modules/iam/routes'
import { routes as applicationRoutes } from '@/modules/applications/routes'
import { routes as auditRoutes } from '@/modules/audit/routes'
import { routes as profileRoutes } from '@/modules/profiles/routes'
import { routes as assignmentRoutes } from '@/modules/assignments/routes'
import { routes as consoleRoutes } from '@/modules/console/routes'
import { createAuthGuard } from './authGuard'
export function createAppRouter(pinia: Pinia) {
 const router = createRouter({
  history: createWebHistory(),
  routes: [{path:'/',redirect:'/applications'}, ...iamRoutes, ...applicationRoutes, ...auditRoutes, ...profileRoutes, ...assignmentRoutes, ...consoleRoutes, {path:'/:pathMatch(.*)*',redirect:'/applications'}],
 })
 router.beforeEach(createAuthGuard(pinia))
 return router
}

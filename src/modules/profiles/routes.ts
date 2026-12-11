import type { RouteRecordRaw } from 'vue-router'
export const routes: RouteRecordRaw[] = [
 { path: '/profile', name: 'profile', component: () => import('./views/ProfileView.vue') },
 { path: '/profile/edit', name: 'profile-edit', component: () => import('./views/ProfileEditView.vue') },
]

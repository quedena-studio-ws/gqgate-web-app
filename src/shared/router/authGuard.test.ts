import { expect, it, vi, beforeEach } from 'vitest'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import { createAuthGuard } from './authGuard'
import { profilesService } from '@/modules/profiles/services/profilesService'
vi.mock('@/modules/profiles/services/profilesService',()=>({ profilesService:{getMe:vi.fn()} }))
beforeEach(()=>vi.resetAllMocks())
function router() {
 const r=createRouter({history:createMemoryHistory(),routes:[
 {path:'/login',name:'login',component:{template:'<p>Login</p>'},meta:{public:true}},
 {path:'/applications',component:{template:'<p>Applications</p>'}},
 ]})
 r.beforeEach(createAuthGuard(createPinia()))
 return r
}
it('redirects an anonymous visitor to the named login route with return path',async()=>{
 vi.mocked(profilesService.getMe).mockRejectedValue({status:401})
 const r=router()
 await r.push('/applications')
 expect(r.currentRoute.value.name).toBe('login')
 expect(r.currentRoute.value.query.redirect).toBe('/applications')
})
it('keeps public login reachable without requesting a session',async()=>{
 const r=router()
 await r.push('/login')
 expect(r.currentRoute.value.name).toBe('login')
 expect(profilesService.getMe).not.toHaveBeenCalled()
})
it('allows an authenticated session',async()=>{
 vi.mocked(profilesService.getMe).mockResolvedValue({holderId:'h',firstName:null,lastName:null,countryCode:null,roles:[]})
 const r=router()
 await r.push('/applications')
 expect(r.currentRoute.value.path).toBe('/applications')
})

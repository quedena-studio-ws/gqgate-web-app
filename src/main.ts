import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createAppRouter } from './shared/router'
import { createToastPlugin } from './shared/composables/useToast'
import './assets/main.css'
const pinia = createPinia()
createApp(App).use(pinia).use(createAppRouter(pinia)).use(createToastPlugin()).mount('#app')

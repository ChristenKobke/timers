import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import TimerPage from './pages/TimerPage.vue'
import MeditationPage from './pages/MeditationPage.vue'
import './assets/styles.css'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', component: TimerPage },
        { path: '/meditation', component: MeditationPage }
    ]
})

createApp(App).use(router).mount('#app')
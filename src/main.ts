// 引入系统文件
import './assets/main.css'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './assets/element-theme.css'
import { createApp } from 'vue'

import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

// 状态管理
import { createPinia } from 'pinia'

// 路由
import router from './router/index'

// 注册组件
import setupComponents from '@/components'

// 入口组件
import App from './App.vue'
const app = createApp(App)

const pinia = createPinia()
app.use(pinia)
app.use(ElementPlus, { locale: zhCn })
app.use(router)
setupComponents(app)
app.mount('#app')

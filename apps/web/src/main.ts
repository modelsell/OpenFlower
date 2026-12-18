import { safeHtmlDirective } from '@openflower/ui/safe-html'
import { createApp } from 'vue'
import '@/styles/lib/viewer.css'
import VueViewer from 'v-viewer'
import App from './App.vue'
import { setupI18n } from './locales'
import { setupAssets, setupScrollbarStyle } from './plugins'
import { setupStore } from './store'
import { useAppStoreWithOut } from './store/modules/app'
import { setupRouter } from './router'
import { resolveLanguageFromSearch } from './locales/languages'
import { MotionPlugin } from '@vueuse/motion'
import '@/styles/transition.less'
import '@/styles/notice.less'
import 'vfonts/Lato.css'
// 等宽字体
import 'vfonts/FiraCode.css'
import 'animate.css'

async function bootstrap() {
	const app = createApp(App)
app.directive('safe-html', safeHtmlDirective)
	app.use(VueViewer)
	app.use(MotionPlugin)
	setupAssets()
	setupScrollbarStyle()
	setupStore(app)
	const requestedLanguage = resolveLanguageFromSearch(window.location.search)
	if (requestedLanguage) useAppStoreWithOut().setLanguage(requestedLanguage)
	setupI18n(app)
	await setupRouter(app)
	app.mount('#app')
}

bootstrap()

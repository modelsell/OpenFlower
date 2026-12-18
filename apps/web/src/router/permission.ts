import type { Router } from 'vue-router'
import { useAuthStoreWithout } from '@/store/modules/auth'
import { ss } from '@/utils/storage'
import { fetchInviteCodeAPI } from '@/api/user'
import { useToRefsAppStore } from '@/store/wishAppStore'
import { normalizeConfiguredRouteName, normalizeMenuPath, ROUTE_PATHS } from './paths'

export function setupPageGuard(router: Router) {
	router.beforeEach(async (to, from, next) => {
		const { inVitecode } = to.query
		inVitecode && ss.set('invitedBy', inVitecode as string)
		if (inVitecode) {
			await fetchInviteCodeAPI({ code: inVitecode as string })
			router.replace({ path: to.path, query: {} })
		}
		window.$loadingBar?.start()
		const authStore = useAuthStoreWithout()

		// 记录登录后的目标跳转（用于从静态首页进入 /projects 时，登录完成自动回跳）
		// 仅在受保护页面被拦截的场景写入，登录/激活成功后会被消费并清理
		const setPostLoginRedirect = () => {
			try {
				ss.set('loginRedirect', to.fullPath)
			} catch (e) {
				// ignore
			}
		}

		// 1. 排除授权页
		if (to.path.includes('accredit') || from.path.includes('accredit')) {
			return next()
		}

		// 2. 定义内部核心功能路径（柏林墙区域）
		const protectedPrefixes = ['/projects', '/explore', '/canvas', ROUTE_PATHS.chat, '/draw']
		const isProtected = to.meta.requiresAuth === true
			|| to.path === ROUTE_PATHS.image
			|| protectedPrefixes.some(path => to.path.startsWith(path))

		// 3. 执行强制拦截校验
		if (isProtected) {
			// 如果连 Token 都没有，直接踢回首页
			if (!authStore.token) {
				authStore.setLoginDialog(true)
				setPostLoginRedirect()
				return next({ path: '/home' })
			}
			// 如果有 Token 但没有用户信息，立刻同步拉取
			if (!authStore.userInfo.username) {
				try {
					await authStore.getUserInfo()
				} catch (error) {
					authStore.setLoginDialog(true)
					setPostLoginRedirect()
					return next({ path: '/home' })
				}
			}
			// 校验激活状态（已取消邀请码验证机制，保留代码供后续恢复）
		// if (authStore.userInfo.status === 0) {
		// 	authStore.setLoginDialog(true)
		// 	setPostLoginRedirect()
		// 	return next({ path: '/home' })
		// }
		}

		// 4. 处理页面标题和原有的菜单逻辑（兼容性保留）
		const { globalMenus } = useToRefsAppStore()
		const findRouter = globalMenus.value.find((item) => {
			const menuPath = normalizeMenuPath(item.menuPath).split(/[?#]/u, 1)[0]
			if (menuPath === to.path) return true
			return false
		})

		document.title = findRouter
			? authStore.globalConfig.siteName
				? `${authStore.globalConfig.siteName} ${findRouter.menuTipText}`
				: `${findRouter.menuTipText}`
			: authStore.globalConfig.siteName || 'Ai'

		// 5. 原有的初始化逻辑（如拉取全局配置）
		if (!authStore.userInfo.username) {
			try {
				authStore.token && (await authStore.getUserInfo())
				if (authStore.globalConfigLoading) {
					let domain = `${window.location.protocol}//${window.location.hostname}`
					if (window.location.port) domain += `:${window.location.port}`
					await authStore.getglobalConfig(domain)
					if (authStore.globalConfig.clientHomePath && import.meta.env.MODE !== 'development' && to.path === '/')
						return next({ path: authStore.globalConfig.clientHomePath })
					else return next()
				}
				if (to.path === '/500') return next({ path: '/' })
				else return next()
			} catch (error) {
				if (to.path === '/500') return next({ path: '/' })
				else return next()
			}
		} else {
			// 后续逻辑保持不变
			const clientMenuList = (authStore.globalConfig as any)?.clientMenuList
			const openMenuList = clientMenuList
				? JSON.parse(clientMenuList).map((name: string) => normalizeConfiguredRouteName(name))
				: []
			const routeName = normalizeConfiguredRouteName(to.name as string)
			if (openMenuList.length && !openMenuList.includes(routeName) && ['Chat', 'Draw', 'Image'].includes(routeName)) {
				if (authStore.globalConfig.clientHomePath && authStore.globalConfig.clientHomePath !== '' && !window.location.href.includes('accredit'))
					next({ path: authStore.globalConfig.clientHomePath })
				else return next()
			}
			return next()
		}
	})

	router.afterEach((to: any) => {
		window.$loadingBar?.finish()
	})
}

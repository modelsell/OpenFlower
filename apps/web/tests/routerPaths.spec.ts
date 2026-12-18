import { describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { router } from '@/router'
import {
	LEGACY_ROUTE_REDIRECTS,
	ROUTE_PATHS,
	isHomePath,
	normalizeConfiguredRouteName,
	normalizeMenuItems,
	normalizeMenuPath,
} from '@/router/paths'

vi.mock('@/layout', () => ({ Layout: {} }))
vi.mock('@/router/permission', () => ({ setupPageGuard: vi.fn() }))
vi.mock('@/views/liblib/CanvasHome.vue', () => ({ default: {} }))

describe('user-facing route contract', () => {
	it('distinguishes the configured root entry from direct product links', async () => {
		const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
		try {
			await router.push('/')
			expect(router.currentRoute.value.path).toBe('/home')
			expect(router.currentRoute.value.redirectedFrom?.path).toBe('/')
			for (const path of ['/home/pro/', '/home/standard', '/home']) {
				await router.push(path)
				expect(router.currentRoute.value.path).toBe(path)
				expect(router.currentRoute.value.redirectedFrom).toBeUndefined()
			}
		} finally {
			await flushPromises()
			scroll.mockRestore()
		}
	})

	it.each([
		['/home', 'Liblib', 'home'],
		['/home/standard', 'HomeStandard', 'standard'],
		['/home/pro', 'HomePro', 'pro'],
	])('resolves %s as a public product page with or without a trailing slash', (path, name, page) => {
		expect(router.resolve({ name }).path).toBe(path)
		for (const target of [path, `${path}/?lang=en-US`]) {
			const route = router.resolve(target)
			expect(route.name).toBe(name)
			expect(route.meta.requiresAuth).not.toBe(true)
			expect(route.matched.at(-1)?.props.default).toEqual({ page })
			expect(isHomePath(route.path)).toBe(true)
		}
	})

	it('keeps workspace and unrelated paths outside the product layout', () => {
		for (const path of ['/home/progress', '/home/standard/extra', '/image', '/projects'])
			expect(isHomePath(path)).toBe(false)
	})

	it('uses stable lowercase paths for creation surfaces', () => {
		expect(ROUTE_PATHS.chat).toBe('/chat')
		expect(ROUTE_PATHS.image).toBe('/image')
		expect(ROUTE_PATHS.video).toBe('/video')
		expect(ROUTE_PATHS.music).toBe('/music')
		expect(ROUTE_PATHS.audio).toBe('/audio')
		expect(ROUTE_PATHS.musicDetails).toBe('/music/details')
	})

	it('keeps legacy public links as redirects', () => {
		expect(LEGACY_ROUTE_REDIRECTS['/midjourney']).toBe('/image')
		expect(LEGACY_ROUTE_REDIRECTS['/aiVideo']).toBe('/video')
		expect(LEGACY_ROUTE_REDIRECTS['/aiMusic']).toBe('/music')
		expect(LEGACY_ROUTE_REDIRECTS['/llmchat']).toBe('/chat')
	})

	it('normalizes legacy menu paths without losing query strings', () => {
		expect(normalizeMenuPath('/midjourney?tab=2#result')).toBe('/image?tab=2#result')
		expect(normalizeMenuPath('/music')).toBe('/music')
	})

	it('normalizes fetched menu items without mutating the response', () => {
		const menus = [
			{ menuPath: '/aiMusic', menuName: 'Music' },
			{ menuPath: '/share', menuName: 'Referral' },
			{ menuPath: '/reseller', menuName: 'Reseller' },
			{ menuPath: '/ppt', menuName: 'PPT' },
		]
		expect(normalizeMenuItems(menus)).toEqual([
			{ menuPath: '/music', menuName: 'Music' },
			{ menuPath: '/share', menuName: 'Referral' },
			{ menuPath: '/reseller', menuName: 'Reseller' },
		])
		expect(menus[0].menuPath).toBe('/aiMusic')
	})

	it('does not expose camelCase canonical paths', () => {
		for (const path of Object.values(ROUTE_PATHS))
			expect(path).not.toMatch(/[A-Z]/)
	})

	it('does not assign one canonical path to multiple pages', () => {
		const paths = Object.values(ROUTE_PATHS)
		expect(new Set(paths).size).toBe(paths.length)
	})

	it('keeps legacy configured route names compatible', () => {
		expect(normalizeConfiguredRouteName('LLMChat')).toBe('Chat')
		expect(normalizeConfiguredRouteName('Midjourney')).toBe('Image')
	})
})

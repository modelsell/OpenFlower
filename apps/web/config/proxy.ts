import type { ProxyOptions } from "vite";

export function createViteProxy(isOpenProxy: boolean, viteEnv: ImportMetaEnv) {
	if (!isOpenProxy) return;

	const proxy: Record<string, string | ProxyOptions> = {
		"/api": {
			target: `http://127.0.0.1:9520`,
			changeOrigin: true,
			rewrite: (path) => path.replace("/api/", "/"),
		},
		'/dir': {
			target: 'https://rocket-1306847887.cos.ap-nanjing.myqcloud.com',
			changeOrigin: true,
			rewrite: (path) => path.replace(/^\/dir/, ''),
		},
	};

	return proxy;
}

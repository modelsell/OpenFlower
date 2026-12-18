import post, { get } from '@/utils/request'

/* query models list  */
export function fetchQueryModelsListAPI<T>() {
	return get<Tp.ModelListRspType>({
		url: '/models/list',
	})
}

/* query base model config  */
export function fetchModelBaseConfigAPI<T>() {
	return get<T>({
		url: '/models/baseConfig',
	})
}

// 查询互联网模型列表
export function fetchInternetModelListAPI<T>(keyword: string) {
	return get<T>({
		url: '/chatgpt/gptsSearch?keyword=' + keyword,
	})
}

// 添加模型
export const addModelAPI = (data: Tp.InternetModelInfo) => {
	return post<Tp.ModelInfoApp>({
		url: '/app/gptsSearchAddApp',
		data,
	})
}

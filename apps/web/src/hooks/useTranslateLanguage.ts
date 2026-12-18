import { useToRefsAppStore } from '@/store/wishAppStore'
export default function useTranslateLanguage() {
	const { globalLanguage } = useToRefsAppStore()
	// 获取translate的方法
	const isTranslate = async () => {
		let is = false
		// 最大重试次数
		let maxTimes = 10
		// 当前重试次数
		let times = 0
		while (!is && times < maxTimes) {
			await new Promise((resolve) => {
				setTimeout(() => {
					resolve(true)
				}, 1000)
			})
			try {
				is = translate ? true : false
			} catch (error) {}
			times++
		}
		if (!is) {
			console.error('translate is not ready')
		}
		return is
	}

	const changeLanguage = async (language: Translate.language) => {
		await isTranslate()
		globalLanguage.value = language
		translate.changeLanguage(language)
		execute()
		// 刷新页面
		location.reload()
	}

	const execute = async () => {
		await isTranslate()
		translate.execute()
	}
	const init = async () => {
		await isTranslate()
		translate.service.use('client.edge')
		//translate.ignore.tag.push('span'); //翻译时追加上自己想指定忽略的tag标签，凡是在这里面的，都不进行翻译。
		//translate.ignore.class.push('test');	//翻译时指定忽略的class name，凡是class name 在这里面的，都不进行翻译。如果不设置默认只有 ignore 这一个
		translate.setAutoDiscriminateLocalLanguage() //设置用户第一次用时，自动识别其所在国家的语种进行切换
		translate.listener.start()
		translate.request.listener.start()
		translate.ignore.class.push('translatePopSelect')
		translate.ignore.class.push('no-translate')
		translate.execute()
		globalLanguage.value = translate.to
		// console.log('globalLanguage.value', globalLanguage.value)
	}

	return {
		init,
		execute,
		changeLanguage,
	}
}

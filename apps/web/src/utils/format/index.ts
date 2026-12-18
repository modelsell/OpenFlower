/**
 * 转义 HTML 字符
 * @param source
 */
export function encodeHTML(source: string) {
	return source
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}

/**
 * 判断是否为代码块
 * @param text
 */
export function includeCode(text: string | null | undefined) {
	const regexp = /^(?:\s{4}|\t).+/gm
	return !!(text?.includes(' = ') || text?.match(regexp))
}

/**
 * 复制文本
 * @param options
 */
export function copyText(options: { text: string; origin?: boolean }) {
	// 数字没有 .length 不能执行selectText 需要转化成字符串
	const { text } = options
	if (!text) return
	const textString = text.toString()
	let input: HTMLInputElement | null = document.querySelector('#copy-input')
	if (!input) {
		//没有该元素，动态创建一个
		input = document.createElement('input')
		input.id = 'copy-input'
		input.setAttribute('readonly', 'readonly')
		//给定样式，给用户一个无感的效果
		// 设置样式
		input.style.position = 'absolute'
		input.style.left = '-1000px'
		input.style.zIndex = '-1000'
		document.body.appendChild(input)
	}
	input.value = textString
	// ios必须先选中文字且不支持 input.select();
	selectText(input, 0, textString.length)
	if (document.execCommand('copy')) {
		document.execCommand('copy')
	}
	input.blur()
	// input自带的select()方法在苹果端无法进行选择，所以需要自己去写一个类似的方法
	// 选择文本。createTextRange(setSelectionRange)是input方法
	function selectText(textbox: any, startIndex: number, stopIndex: number) {
		if (textbox.createTextRange) {
			//ie
			const range = textbox.createTextRange()
			range.collapse(true)
			range.moveStart('character', startIndex) //起始光标
			range.moveEnd('character', stopIndex - startIndex) //结束光标
			range.select() //不兼容苹果
		} else {
			//firefox/chrome
			textbox.setSelectionRange(startIndex, stopIndex)
			textbox.focus()
		}
	}
}

export function utcToShanghaiTime(utcTime: string, format: string): string {
	const date = new Date(utcTime)
	const shanghaiTime = date.getTime() + 8 * 60 * 60 * 1000
	const shanghaiDate = new Date(shanghaiTime)

	let result = format.replace('YYYY', shanghaiDate.getFullYear().toString())
	result = result.replace('MM', `0${shanghaiDate.getMonth() + 1}`.slice(-2))
	result = result.replace('DD', `0${shanghaiDate.getDate()}`.slice(-2))
	result = result.replace('hh', `0${shanghaiDate.getHours()}`.slice(-2))
	result = result.replace('mm', `0${shanghaiDate.getMinutes()}`.slice(-2))
	result = result.replace('ss', `0${shanghaiDate.getSeconds()}`.slice(-2))

	return result
}


export const openUrl = (url: string) => {
	// 判断是不是url
	const reg = new RegExp('^(http|https)://')
	if (!reg.test(url)) {
		return
	}
	window.open(url)
}
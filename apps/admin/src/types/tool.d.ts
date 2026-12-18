declare namespace ChatTool {
	type FormType =
		| FormManyLine
		| FormLine
		| FormSelect
		| FormRadio
		| FormManySelect

	/**
	 * @description:单行文本
	 */
	interface FormLine {
		name: 'line'
		title: string
		id: string
		props: Props
	}
	interface Props {
		title: string
		defaultValue: string
		placeholder: string
		maxlength: number
		isRequired: boolean
	}
	/**
	 * @description:多行文本
	 */
	interface FormManyLine {
		name: 'manyline'
		title: string
		id: string
		props: Props
	}

	interface Props {
		title: string
		placeholder: string
		rows: number
		defaultValue: string
		maxlength: number
		autosize: boolean
		isRequired: boolean
	}
	/**
	 * @description:下拉选择
	 */
	interface FormSelect {
		name: 'select'
		title: string
		id: string
		props: Props
	}

	interface Props {
		title: string
		options: string[]
		defaultValue: string
		isRequired: boolean
	}
	/**
	 * @description:单选
	 */
	interface FormRadio {
		name: 'radio'
		title: string
		id: string
		props: Props
	}

	interface Props {
		title: string
		options: string[]
		defaultValue: string
		isRequired: boolean
	}
	/**
	 * @description:多选
	 */
	interface FormManySelect {
		name: 'manyselect'
		title: string
		id: string
		props: Props
	}

	interface Props {
		title: string
		options: string[]
		defaultValue: string[]
		isRequired: boolean
	}

	interface ToolInfo {
		cover: string
		title: string
		sort: number
		tips: string
		status: number
		form: FormType[]
		categoryId: number
		comment: string
		replyCount: number
		wordAttribute: number
		randomAttribute: number
		topicAttribute: number
	}
}

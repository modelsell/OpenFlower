import type { WidgetMeta } from '../material'
import { createField, createIsRequired, createTitle } from './_public'

const meta: WidgetMeta = {
	name: 'manyline',
	title: '专业',
	props: [
		createField(),
		createTitle(),
		{
			name: 'placeholder',
			label: 'placeholder(占位提示文字)',
			type: 'string',
			setter: {
				name: 'String',
				props: {
					placeholder: '请输入',
				},
			},
		},

		{
			name: 'defaultValue',
			label: '默认值',
			type: 'string',
			condition: () => false,
			setter: 'String',
			defaultValue: '',
		},

		createIsRequired(),
	],
	sort: 2,
}

export default meta

import type { WidgetMeta } from '../material'
import { createField, createIsRequired, createTitle } from './_public'

const meta: WidgetMeta = {
	name: 'line',
	title: '输入框',
	props: [
		createField(),
		createTitle(),
		{
			name: 'defaultValue',
			label: '默认值',
			type: 'string',
			condition: () => false,
			setter: 'String',
			defaultValue: '',
		},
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

		createIsRequired(),
	],
	sort: 1,
}

export default meta

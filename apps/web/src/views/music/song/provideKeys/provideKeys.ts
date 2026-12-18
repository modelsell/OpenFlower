// musicState共享数据导出
export const musicStateProvideKey = Symbol('musicState')
export type musicStateType = {
	title: string
	prompt: string
	instrumental: boolean
	songMood: string
	category: string
	modelVersion: 'v6'
	continueClipId?: string
	singerGender: 'random' | 'male' | 'female'
	moodId: number
	styleId: number

	customStyleState: boolean
	customStyle: string

	customMoodState: boolean
	customMood: string
}
export const musicStateDefault = reactive<musicStateType>({
	title: '',
	prompt: '',
	instrumental: false,
	// 心情
	songMood: '',
	// 风格
	category: '',
	modelVersion: 'v6',
	singerGender: 'random',
	moodId: 0,
	styleId: 0,

	customStyleState: false,
	customStyle: '',
	customMoodState: false,
	customMood: ''
})

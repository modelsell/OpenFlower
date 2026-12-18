import { InjectionKey } from 'vue'

const isDev = import.meta.env.MODE === 'development'

export const sliderNumProvideKey = Symbol('sliderNum') as InjectionKey<
	Ref<number>
>
export const defaultSliderNum = ref(isDev ? 4 : 4)

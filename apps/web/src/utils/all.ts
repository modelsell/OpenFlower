import musicImg0 from '@/assets/music/0.png'
import musicImg1 from '@/assets/music/1.png'
import musicImg2 from '@/assets/music/2.png'
import musicImg3 from '@/assets/music/3.png'
import musicImg4 from '@/assets/music/4.png'
import musicImg5 from '@/assets/music/5.png'
import musicImg6 from '@/assets/music/6.png'
import musicImg7 from '@/assets/music/7.png'
import musicImg8 from '@/assets/music/8.png'
import musicImg9 from '@/assets/music/9.png'
import musicImg10 from '@/assets/music/10.png'
import musicImg11 from '@/assets/music/11.png'

export type MusicTitle =
	| '现代流行'
	| '民谣'
	| '电子'
	| '古典'
	| '乡村'
	| '摇滚'
	| '爵士'
	| '说唱'
	| 'Soul'
	| 'DJ嗨曲'
	| 'Hip-Hop'
	| 'R&B'

export const styleMode: {
	title: MusicTitle
	img: string
	engTitle: string
}[] = [
	{
		title: '现代流行',
		engTitle: 'Modern fashion',
		img: musicImg0,
	},
	{
		title: '民谣',
		engTitle: 'ballad',
		img: musicImg1,
	},
	{
		title: '电子',
		engTitle: 'Electronic',
		img: musicImg2,
	},
	{
		title: '古典',
		engTitle: 'classical',
		img: musicImg3,
	},
	{
		title: '乡村',
		engTitle: 'Country',
		img: musicImg4,
	},
	{
		title: '摇滚',
		engTitle: 'Rock',
		img: musicImg5,
	},
	{
		title: '爵士',
		engTitle: 'Jazz',
		img: musicImg6,
	},
	{
		title: '说唱',
		engTitle: 'Rap',
		img: musicImg7,
	},
	{
		title: 'Soul',
		engTitle: 'Soul',
		img: musicImg8,
	},
	{
		title: 'DJ嗨曲',
		engTitle: 'DJ',
		img: musicImg9,
	},
	{
		title: 'Hip-Hop',
		engTitle: 'Hip-Hop',
		img: musicImg10,
	},
	{
		title: 'R&B',
		engTitle: 'R&B',
		img: musicImg11,
	},
]

import songMoodImg1 from '@/assets/songMood/Rectangle 146.png'
import songMoodImg2 from '@/assets/songMood/Rectangle 147.png'
import songMoodImg3 from '@/assets/songMood/Rectangle 148.png'
import songMoodImg4 from '@/assets/songMood/Rectangle 149.png'
import songMoodImg5 from '@/assets/songMood/Rectangle 150.png'
import songMoodImg6 from '@/assets/songMood/Rectangle 151.png'
export const songMoodList = [
	{
		title: '快乐',
		engTitle: 'Happy',
		img: songMoodImg1,
	},
	{
		title: '安静',
		engTitle: 'Quiet',
		img: songMoodImg2,
	},
	{
		title: '励志',
		engTitle: 'Inspiration',
		img: songMoodImg3,
	},
	{
		img: songMoodImg4,
		engTitle: 'Sad',
		title: '伤感',
	},
	{
		title: '治愈',
		engTitle: 'Healing',
		img: songMoodImg5,
	},
	{
		title: '寂寞',
		engTitle: 'Lonely',
		img: songMoodImg6,
	},
]
// utc格式转换
export function formatUtcTime(utcTime: Date | string) {
	const date = new Date(utcTime)
	const shanghaiTime = date.getTime() + 8 * 60 * 60 * 1000
	const shanghaiDate = new Date(shanghaiTime).getTime()
	return shanghaiDate
}

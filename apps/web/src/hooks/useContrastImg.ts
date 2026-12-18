export default class BeforeAfter {
	beforeAfterContainer: HTMLElement
	constructor(el: HTMLElement) {
		this.beforeAfterContainer = el
		this.reset()
	}
	reset() {
		if (!this.beforeAfterContainer) {
			throw new Error('Element not found!')
		}
		const before = this.beforeAfterContainer.querySelector('.bal-before')
		const afterText =
			this.beforeAfterContainer.querySelector('.bal-afterPosition')
		const handle = this.beforeAfterContainer.querySelector('.bal-handle')
		var widthChange = 0
		this.beforeAfterContainer
			.querySelector('.bal-before-inset')
			?.setAttribute(
				'style',
				'width: ' + this.beforeAfterContainer.clientWidth + 'px;'
			)

		window.onresize = () => {
			this.beforeAfterContainer
				.querySelector('.bal-before-inset')
				?.setAttribute(
					'style',
					'width: ' + this.beforeAfterContainer.clientWidth + 'px;'
				)
		}
		if (before) {
			before.setAttribute('style', 'width: 50%;')
		}
		if (handle) {
			handle.setAttribute('style', 'left: 50%;')
		}
		//touch screen event listener
		this.beforeAfterContainer.addEventListener('touchstart', (e) => {
			this.beforeAfterContainer.addEventListener('touchmove', (e2) => {
				let containerWidth = this.beforeAfterContainer.clientWidth
				let currentPoint = (e2 as any).changedTouches[0]?.clientX
				let startOfDiv = (this.beforeAfterContainer as any).offsetLeft
				let modifiedCurrentPoint = currentPoint - startOfDiv
				if (
					modifiedCurrentPoint > 10 &&
					modifiedCurrentPoint < this.beforeAfterContainer.clientWidth - 10
				) {
					let newWidth = (modifiedCurrentPoint * 100) / containerWidth
					if (before) {
						before.setAttribute('style', 'width:' + newWidth + '%;')
					}
					if (afterText) {
						afterText.setAttribute('style', 'z-index: 1;')
					}
					if (handle) {
						handle.setAttribute('style', 'left:' + newWidth + '%;')
					}
				}
			})
		})
		//mouse move event listener
		this.beforeAfterContainer.addEventListener('mousemove', (e: any) => {
			let containerWidth = this.beforeAfterContainer.clientWidth
			widthChange = e.offsetX
			let newWidth = (widthChange * 100) / containerWidth

			if (
				e.offsetX > 10 &&
				e.offsetX < this.beforeAfterContainer.clientWidth - 10
			) {
				if (before) {
					before.setAttribute('style', 'width:' + newWidth + '%;')
				}
				if (afterText) {
					afterText.setAttribute('style', 'z-index:' + '1;')
				}
				if (handle) {
					handle.setAttribute('style', 'left:' + newWidth + '%;')
				}
			}
		})
	}
}

module.exports = {
	root: true,
	extends: ['@antfu'],
	rules: {
		'no-tabs': 0,
		semi: ['error', 'never'],
	},
	globals: {
		WeixinJSBridge: false,
		wx: false,
		loginCount: true,
	},
}

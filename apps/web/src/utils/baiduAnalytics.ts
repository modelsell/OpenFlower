const baiduAnalyticsScript = 'https://hm.baidu.com/hm.js'
const bundledDemoTrackingId = 'cb8c9a3bcadbc200e950b05f9c61a385'
const trackingIdPattern = /^[0-9a-f]{32}$/i
const legacyScriptPattern = /(?:^|["'])https:\/\/hm\.baidu\.com\/hm\.js\?([0-9a-f]{32})(?=$|["'])/i

export function resolveBaiduAnalyticsScript(config: unknown): string | undefined {
  if (typeof config !== 'string') return

  const value = config.trim()
  // Existing sites store the Baidu installation snippet in baiduCode.
  const trackingId = trackingIdPattern.test(value) ? value : legacyScriptPattern.exec(value)?.[1]
  if (trackingId && trackingId.toLowerCase() !== bundledDemoTrackingId) {
    return `${baiduAnalyticsScript}?${trackingId}`
  }
}

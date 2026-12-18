// A challenge belongs to one pending form submission. Only the script is reused.
const apiScript = 'https://challenges.cloudflare.com/turnstile/v0/api.js'
const challengeHeader = 'x-openflower-challenge'
let loadingScript
let openVerification

export function isTurnstileChallenge(error) {
  const response = error?.response
  if (response?.status !== 403) return false
  const headers = response.headers
  const challenge = typeof headers?.get === 'function'
    ? headers.get(challengeHeader)
    : Object.entries(headers ?? {}).find(([name]) => name.toLowerCase() === challengeHeader)?.[1]
  return typeof challenge === 'string' && challenge.trim().toLowerCase() === 'turnstile'
}

export async function submitWithTurnstile(action, apiBase, data, submit) {
  const payload = { ...data }
  delete payload.turnstileToken
  try {
    return await submit(payload)
  } catch (error) {
    if (!isTurnstileChallenge(error)) throw error
  }
  const token = await verifyAuthSubmission(action, apiBase)
  return submit({ ...payload, turnstileToken: token })
}

function loadTurnstile() {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile)
  if (loadingScript) return loadingScript

  loadingScript = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find(element => element.src.split('?')[0] === apiScript)
    const script = existing || document.createElement('script')
    const timeout = window.setTimeout(failed, 15000)
    function cleanup() {
      window.clearTimeout(timeout)
      script.removeEventListener('load', loaded)
      script.removeEventListener('error', failed)
    }
    function failed() {
      cleanup()
      if (!existing) script.remove()
      reject(new Error('Turnstile could not load'))
    }
    function loaded() {
      if (!window.turnstile?.render) return failed()
      cleanup()
      resolve(window.turnstile)
    }
    script.addEventListener('load', loaded)
    script.addEventListener('error', failed)
    if (!existing) {
      script.src = apiScript + '?render=explicit'
      script.async = true
      document.head.append(script)
    }
  }).catch(error => {
    loadingScript = undefined
    throw error
  })
  return loadingScript
}

async function getSiteKey(apiBase, signal) {
  const response = await fetch(apiBase.replace(/\/+$/, '') + '/auth/turnstile/config', {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  })
  if (!response.ok) throw new Error('Verification configuration unavailable')
  const payload = await response.json()
  const siteKey = (payload.data ?? payload).siteKey
  if (typeof siteKey !== 'string' || !siteKey.trim()) throw new Error('Missing verification site key')
  return siteKey.trim()
}

export function verifyAuthSubmission(action, apiBase = '/api') {
  // Two submits must never receive the same token.
  if (openVerification) return Promise.reject(new Error('Verification in progress'))
  const chinese = /^zh\b/i.test(document.documentElement.lang || navigator.language)
  const title = chinese ? '安全验证' : 'Security verification'
  const dialog = document.createElement('dialog')
  dialog.className = 'of-auth-verification'
  dialog.setAttribute('aria-label', title)
  const heading = document.createElement('h2')
  heading.textContent = title
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const widget = document.createElement('div')
  const actions = document.createElement('div')
  actions.className = 'of-auth-verification-actions'
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = chinese ? '重试' : 'Retry'
  const cancel = document.createElement('button')
  cancel.type = 'button'
  cancel.textContent = chinese ? '取消' : 'Cancel'
  actions.append(retry, cancel)
  dialog.append(heading, status, widget, actions)
  document.body.append(dialog)
  try {
    dialog.showModal()
  } catch (error) {
    dialog.remove()
    return Promise.reject(error)
  }
  openVerification = dialog
  return new Promise((resolve, reject) => {
    const lifetime = new AbortController()
    let widgetId
    let attempt = 0
    function removeWidget() {
      if (widgetId !== undefined) {
        window.turnstile.remove(widgetId)
        widgetId = undefined
      }
    }
    function finish(token) {
      if (lifetime.signal.aborted) return
      lifetime.abort()
      removeWidget()
      dialog.close()
      dialog.remove()
      openVerification = undefined
      if (token) resolve(token)
      else reject(new Error(chinese ? '验证已取消' : 'Verification cancelled'))
    }
    async function run() {
      const sequence = ++attempt
      const active = () => !lifetime.signal.aborted && sequence === attempt
      removeWidget()
      retry.hidden = true
      status.hidden = false
      status.textContent = chinese ? '正在加载验证…' : 'Loading verification…'
      const showError = () => {
        if (!active()) return
        status.hidden = false
        status.textContent = chinese ? '验证未完成，请重试。' : 'Verification could not be completed. Please retry.'
        retry.hidden = false
      }
      try {
        const sitekey = await getSiteKey(apiBase, lifetime.signal)
        if (!active()) return
        const turnstile = await loadTurnstile()
        if (!active()) return
        status.hidden = true
        widgetId = turnstile.render(widget, {
          sitekey, action, size: 'flexible', theme: 'auto', retry: 'never',
          'response-field': false,
          callback: token => { if (active() && retry.hidden && token) finish(token) },
          'error-callback': showError,
          'expired-callback': showError,
          'timeout-callback': showError,
          'unsupported-callback': showError,
        })
      } catch {
        showError()
      }
    }
    retry.onclick = run
    cancel.onclick = () => finish()
    dialog.oncancel = event => { event.preventDefault(); finish() }
    for (const event of ['pagehide', 'popstate', 'hashchange']) {
      window.addEventListener(event, () => finish(), { signal: lifetime.signal })
    }
    void run()
  })
}

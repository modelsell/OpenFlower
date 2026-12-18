'use strict';
const credentials = new URLSearchParams(location.hash.slice(1));
const userId = Number(credentials.get('userId'));
const resetToken = credentials.get('token');
history.replaceState(null, '', location.pathname);
const form = document.querySelector('form');
const statusText = document.querySelector('[role=status]');
if (!Number.isSafeInteger(userId) || userId <= 0 || !resetToken) {
  form.hidden = true;
  statusText.textContent = '请打开管理员提供的一次性重设链接。';
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const [password, confirm] = form.querySelectorAll('input');
  const button = form.querySelector('button');
  if (password.value !== confirm.value) { statusText.textContent = '两次输入的密码不一致。'; return; }
  button.disabled = true;
  try {
    const response = await fetch('/api/auth/complete-password-reset', {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, resetToken, password: password.value }),
    });
    const result = await response.json();
    if (!response.ok || result.success !== true) throw new Error(result.message || '链接已失效或密码不符合要求。');
    form.reset();
    form.hidden = true;
    statusText.textContent = '密码已更新，请使用新密码登录。';
  } catch (error) { statusText.textContent = error.message || '请求失败，请稍后重试。'; }
  finally { button.disabled = false; }
});

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  activationMailRequired,
  normalizeEmailSettings,
} from '../src/views/system/emailSettings.mjs'

test('activation mail fields are required only when registration and verification are enabled', () => {
  assert.equal(activationMailRequired({ emailRegisterStatus: '1', isVerifyEmail: '1' }), true)
  assert.equal(activationMailRequired({ emailRegisterStatus: '1', isVerifyEmail: '0' }), false)
  assert.equal(activationMailRequired({ emailRegisterStatus: '0', isVerifyEmail: '1' }), false)
})

test('missing email switches normalize to disabled values', () => {
  assert.deepEqual(normalizeEmailSettings({}), {
    emailLoginStatus: '0',
    emailRegisterStatus: '0',
    isVerifyEmail: '1',
  })
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { getUploadAuthorization } from '../src/api/upload-authorization.ts'

test('uploads include Bearer authentication for the configured API endpoint', () => {
  assert.deepEqual(getUploadAuthorization('/api/upload/file', 'https://app.example/api/upload/file', 'https://app.example/admin/', 'session-token'), { Authorization: 'Bearer session-token' })
  assert.deepEqual(getUploadAuthorization('https://api.example/upload/file', 'https://api.example/upload/file', 'https://app.example/admin/', 'session-token'), { Authorization: 'Bearer session-token' })
})
test('upload authentication is not forwarded to an arbitrary storage action', () => {
  for (const target of ['https://other.example/upload/file', '//other.example/api/upload/file', 'https://app.example.evil/api/upload/file', 'http://app.example/api/upload/file', 'https://[invalid']) {
    assert.deepEqual(getUploadAuthorization(target, '/api/upload/file', 'https://app.example/admin/', 'session-token'), {})
  }
  assert.deepEqual(getUploadAuthorization('/api/upload/file', '/api/upload/file', 'https://app.example/admin/', ''), {})
})

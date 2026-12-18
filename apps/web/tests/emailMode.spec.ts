import { describe, expect, it } from 'vitest'
import { resolveEmailMode } from '../src/views/login/components/Login/emailMode'

describe('resolveEmailMode', () => {
  it.each([
    ['0', '0', { visible: false, allowLogin: false, allowRegister: false, initialMode: 'login' }],
    ['1', '0', { visible: true, allowLogin: true, allowRegister: false, initialMode: 'login' }],
    ['0', '1', { visible: true, allowLogin: false, allowRegister: true, initialMode: 'register' }],
    ['1', '1', { visible: true, allowLogin: true, allowRegister: true, initialMode: 'login' }],
  ])('resolves login=%s register=%s', (login, register, expected) => {
    expect(resolveEmailMode(login, register)).toEqual(expected)
  })
})

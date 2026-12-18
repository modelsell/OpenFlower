import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'
import { useConfigNumber } from '../src/utils/composables/useConfigNumber.ts'

test('blank and invalid configuration values display as empty without changing the source', () => {
  for (const initial of ['', '  ', null, undefined, '***', 'Infinity', Number.NaN]) {
    const source = ref(initial)
    const input = useConfigNumber(source)
    assert.equal(input.value, undefined)
    assert.equal(source.value, initial)
  }
})

test('configured prices preserve zero, decimals and the stored string or number type', () => {
  for (const initial of [0, '0']) {
    const source = ref(initial)
    const input = useConfigNumber(source)
    assert.equal(input.value, 0)
    input.value = 1.25
    assert.equal(source.value, initial === '0' ? '1.25' : 1.25)
    assert.equal(input.value, 1.25)
  }
})

test('clearing the number input and setting it to zero produce distinct configuration values', () => {
  const source = ref('1.25')
  const input = useConfigNumber(source)
  input.value = null
  assert.equal(source.value, '')
  assert.equal(input.value, undefined)
  input.value = 0
  assert.equal(source.value, '0')
  assert.equal(input.value, 0)
})

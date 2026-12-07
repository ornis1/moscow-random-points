import { describe, expect, it } from 'vitest'
import { HIDDEN_COLOR, SAMPLE_SIZE } from './constants'

describe('constants', () => {
  it('sample size is 100', () => {
    expect(SAMPLE_SIZE).toBe(100)
  })

  it('hidden color is light grey', () => {
    expect(HIDDEN_COLOR).toBe('#c8c8c8')
  })
})

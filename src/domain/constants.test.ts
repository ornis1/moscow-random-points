import { describe, expect, it } from 'vitest'
import { HIDDEN_OPACITY, SAMPLE_SIZE } from './constants'

describe('constants', () => {
  it('sample size is 100', () => {
    expect(SAMPLE_SIZE).toBe(100)
  })

  it('hidden okrug keeps 15% of its colour', () => {
    expect(HIDDEN_OPACITY).toBe(0.15)
  })
})

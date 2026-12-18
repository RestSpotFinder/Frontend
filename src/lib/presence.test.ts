import { describe, expect, it } from 'vitest'
import { finishLeave, Presence, presenceFor } from './presence'

const a = { id: 'a' }
const b = { id: 'b' }
const empty: Presence<typeof a> = { shown: undefined, leaving: false }

describe('presenceFor', () => {
  it('값이 들어오면 바로 보여 준다', () => {
    expect(presenceFor(empty, a)).toEqual({ shown: a, leaving: false })
  })

  it('값이 없어지면 마지막 값을 남겨 둔 채 빠지는 중이 된다', () => {
    expect(presenceFor({ shown: a, leaving: false }, undefined)).toEqual({
      shown: a,
      leaving: true,
    })
  })

  it('빠지는 중에 새 값이 들어오면 새 값으로 바로 바뀐다', () => {
    expect(presenceFor({ shown: a, leaving: true }, b)).toEqual({
      shown: b,
      leaving: false,
    })
  })

  it('빠지는 중에 같은 값을 다시 고르면 다시 보여 준다', () => {
    expect(presenceFor({ shown: a, leaving: true }, a)).toEqual({
      shown: a,
      leaving: false,
    })
  })

  it('바뀐 것이 없으면 같은 객체를 돌려준다', () => {
    const shown: Presence<typeof a> = { shown: a, leaving: false }
    const leaving: Presence<typeof a> = { shown: a, leaving: true }
    expect(presenceFor(shown, a)).toBe(shown)
    expect(presenceFor(leaving, undefined)).toBe(leaving)
    expect(presenceFor(empty, undefined)).toBe(empty)
  })
})

describe('finishLeave', () => {
  it('빠지는 중이었으면 지운다', () => {
    expect(finishLeave({ shown: a, leaving: true })).toEqual(empty)
  })

  it('그사이 다시 보이게 됐으면 그대로 둔다', () => {
    const shown: Presence<typeof a> = { shown: b, leaving: false }
    expect(finishLeave(shown)).toBe(shown)
  })
})

/** 사라지는 움직임(animate-leave)이 끝날 때까지 화면에 남겨 두는 시간 */
export const LEAVE_MS = 150

/**
 * 화면에 보여 줄 값과, 그 값이 지금 빠지는 중인지.
 * 값이 없어져도 바로 지우지 않고 leaving 으로 잠시 남겨 사라지는 움직임을 보여 준다.
 */
export interface Presence<T> {
  shown: T | undefined
  leaving: boolean
}

/** 새 값이 들어왔을 때의 상태. 바뀐 것이 없으면 prev 를 그대로 돌려준다 */
export const presenceFor = <T>(
  prev: Presence<T>,
  value: T | undefined,
): Presence<T> => {
  if (value !== undefined) {
    return prev.shown === value && !prev.leaving
      ? prev
      : { shown: value, leaving: false }
  }
  if (prev.shown === undefined || prev.leaving) return prev

  return { shown: prev.shown, leaving: true }
}

/** 사라지는 시간이 지난 뒤. 그사이 새 값이 들어왔으면 그대로 둔다 */
export const finishLeave = <T>(prev: Presence<T>): Presence<T> =>
  prev.leaving ? { shown: undefined, leaving: false } : prev

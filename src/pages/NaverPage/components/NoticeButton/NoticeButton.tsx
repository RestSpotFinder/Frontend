import { useEffect, useRef, useState } from 'react'
import useGetAnnounces from '@/apis/hooks/useGetAnnounces'
import Icon from '@/components/Icon/Icon'
import { track } from '@/lib/analytics'

const SEEN_KEY = 'noticeSeenId'

const formatDate = (value: string) => {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? ''
    : `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
}

/** 머리말의 종 버튼. 안 읽은 공지가 있으면 빨간 점을 달고, 누르면 아래에 공지 목록을 연다 */
const NoticeButton = () => {
  const { data: notices = [] } = useGetAnnounces()
  const [open, setOpen] = useState(false)
  const [seenId, setSeenId] = useState(() =>
    Number(localStorage.getItem(SEEN_KEY) ?? 0),
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const latestId = notices.reduce((max, notice) => Math.max(max, notice.id), 0)
  const unread = latestId > seenId

  const toggle = () => {
    if (!open) track({ name: 'notices_opened', params: { has_unread: unread } })
    setOpen(value => !value)
    if (unread) {
      localStorage.setItem(SEEN_KEY, String(latestId))
      setSeenId(latestId)
    }
  }

  // 바깥을 누르거나 Esc 를 누르면 닫는다
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative ml-auto">
      <button
        type="button"
        aria-label={unread ? '공지사항, 새 공지 있음' : '공지사항'}
        aria-expanded={open}
        onClick={toggle}
        className="pressable text-fg hover:bg-bg-pressed relative flex size-10 items-center justify-center rounded-full"
      >
        <Icon name="bell" size={22} strokeWidth={1.8} />
        {unread && (
          <span className="bg-critical absolute top-2 right-2.5 size-1.5 rounded-full" />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="공지사항"
          className="animate-drop absolute top-full right-0 z-40 mt-1 max-h-[60vh] w-80 origin-top-right overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
        >
          {notices.length === 0 ? (
            <p className="text-fg-muted px-3 py-6 text-center text-sm">
              아직 공지가 없어요
            </p>
          ) : (
            notices.map(notice => (
              <article key={notice.id} className="rounded-xl px-3 py-3">
                <div className="text-fg-subtle text-[13px] leading-[18px]">
                  {formatDate(notice.createdAt)}
                </div>
                <h3 className="mt-0.5 text-[15px] leading-5 font-bold">
                  {notice.title}
                </h3>
                <p className="text-fg-muted mt-1 text-sm leading-5 whitespace-pre-line">
                  {notice.content}
                </p>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default NoticeButton

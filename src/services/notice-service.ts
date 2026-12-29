export type NoticeType = 'success' | 'error' | 'info'

type Notice = {
  readonly id: number
  readonly type: NoticeType
  readonly message: string
}

const DURATIONS: Record<NoticeType, number> = {
  success: 3000,
  info: 5000,
  error: 8000,
}
const MAX_VISIBLE_NOTICES = 4

let nextId = 0
let notices: readonly Notice[] = []
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const subscribers = new Set<() => void>()

const update = (next: readonly Notice[]) => {
  notices = next
  subscribers.forEach((subscriber) => subscriber())
}

export const hideNotice = (id: number) => {
  clearTimeout(timers.get(id))
  timers.delete(id)
  update(notices.filter((notice) => notice.id !== id))
}

const show = (type: NoticeType) => (content: unknown) => {
  const message = content instanceof Error ? content.message : String(content)
  // An identical notice that is still visible stays up longer instead.
  const visible = notices.find(
    (notice) => notice.type === type && notice.message === message,
  )
  const id = visible?.id ?? nextId++
  clearTimeout(timers.get(id))
  timers.set(
    id,
    setTimeout(() => hideNotice(id), DURATIONS[type]),
  )
  if (visible) return
  const kept = notices.slice(
    Math.max(0, notices.length + 1 - MAX_VISIBLE_NOTICES),
  )
  for (const { id: old } of notices)
    if (!kept.some((notice) => notice.id === old)) clearTimeout(timers.get(old))
  update([...kept, { id, type, message }])
}

export const showNotice = {
  success: show('success'),
  error: show('error'),
  info: show('info'),
}

export const subscribeNotices = (subscriber: () => void) => {
  subscribers.add(subscriber)
  return () => {
    subscribers.delete(subscriber)
  }
}

export const getSnapshotNotices = () => notices

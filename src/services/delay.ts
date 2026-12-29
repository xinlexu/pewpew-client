import { delayProxyByName } from 'tauri-plugin-mihomo-api'

import { isUsableDelay } from '@/utils/route-health'

type DelayUpdate = { delay: number; updatedAt: number }

// Besides a latency in ms: -1 not tested, -2 testing, 0 timed out, 1e6 failed.
const UNTESTED = -1
const TESTING = -2
const FAILED = 1e6

const TEST_URL = 'http://cp.cloudflare.com/generate_204'
const CACHE_TTL = 30 * 60 * 1000
const MAX_CONCURRENCY = 10
// Keeps the "testing" label readable instead of flashing.
const MIN_TEST_MS = 500

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const hashKey = (name: string, group: string) => `${group}::${name}`

const measure = async (name: string, timeout: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      delayProxyByName(name, TEST_URL, timeout).then(({ delay }) => delay),
      new Promise<number>((resolve) => {
        timer = setTimeout(() => resolve(0), timeout)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

const cache = new Map<string, DelayUpdate>()
const listeners = new Map<string, () => void>()
const pendingGroups = new Set<string>()

// Results arrive in bursts; the list re-renders at most once per frame.
const notifyGroup = (group: string) => {
  if (pendingGroups.size === 0) {
    requestAnimationFrame(() => {
      const groups = [...pendingGroups]
      pendingGroups.clear()
      for (const name of groups) listeners.get(name)?.()
    })
  }
  pendingGroups.add(group)
}

const setDelay = (name: string, group: string, delay: number) => {
  const update = { delay, updatedAt: Date.now() }
  cache.set(hashKey(name, group), update)
  return update
}

const getDelayUpdate = (name: string, group: string) => {
  const update = cache.get(hashKey(name, group))
  return update && Date.now() - update.updatedAt <= CACHE_TTL
    ? update
    : undefined
}

const checkDelay = async (name: string, group: string, timeout: number) => {
  setDelay(name, group, TESTING)
  const startedAt = Date.now()
  let delay: number
  try {
    // Confirm a timeout once, without doubling a full batch's wait time.
    const first = await measure(name, timeout).catch(() => 0)
    delay = isUsableDelay(first)
      ? first
      : await measure(name, Math.min(timeout, 1500))
  } catch (error) {
    console.error(`[Delay] 延迟测试出错，线路: ${name}`, error)
    delay = FAILED
  }
  const rest = MIN_TEST_MS - (Date.now() - startedAt)
  if (rest > 0) await sleep(rest)
  return setDelay(name, group, delay)
}

export default {
  testUrl: TEST_URL,
  setDelay,
  getDelayUpdate,
  checkDelay,

  getDelay: (name: string, group: string) =>
    getDelayUpdate(name, group)?.delay ?? UNTESTED,

  // The last result here, or else the one the core remembers.
  getDelayFix(proxy: IProxyItem, group: string) {
    if (!proxy.provider) {
      const delay = getDelayUpdate(proxy.name, group)?.delay
      if (delay !== undefined && delay !== UNTESTED) return delay
    }
    const last = proxy.history?.at(-1)
    return last ? last.delay || FAILED : UNTESTED
  },

  async checkListDelay(
    names: string[],
    group: string,
    timeout: number,
    concurrency = MAX_CONCURRENCY,
  ) {
    const queue = names.filter(Boolean)
    queue.forEach((name) => setDelay(name, group, TESTING))
    let index = 0
    const work = async () => {
      while (index < queue.length) {
        const position = index++
        // Spread the requests out; the first one starts right away.
        if (position > 0) await sleep(Math.random() * 200)
        await checkDelay(queue[position], group, timeout)
        notifyGroup(group)
      }
    }
    const workers = Math.min(concurrency, queue.length, MAX_CONCURRENCY)
    await Promise.all(Array.from({ length: workers }, work))
  },

  setGroupListener(group: string, listener: () => void) {
    listeners.set(group, listener)
  },
  removeGroupListener(group: string) {
    listeners.delete(group)
  },
}

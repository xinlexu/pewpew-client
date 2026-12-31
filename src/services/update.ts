import { check, type Update } from '@tauri-apps/plugin-updater'
import { getBaseConfig } from 'tauri-plugin-mihomo-api'

const UPDATE_CHECK_TIMEOUT_MS = 15_000

// The update channel has no package for this system yet (macOS test builds).
export const isUpdateUnsupported = (error: unknown) =>
  /platforms?\b.*\bfound in the response/i.test(String(error))

// Checks PewPew's GitHub update channel. GitHub is often unreachable directly,
// so the request first goes through PewPew's own core, then directly. The
// updater itself only reports versions newer than the installed one.
export const checkForPewPewUpdate = async (): Promise<Update | null> => {
  const port = await getBaseConfig()
    .then((config) => config.mixedPort)
    .catch(() => 0)
  const attempts = port > 0 ? [{ proxy: `http://127.0.0.1:${port}` }, {}] : [{}]
  let lastError: unknown
  for (const options of attempts) {
    try {
      return await check({
        ...options,
        timeout: UPDATE_CHECK_TIMEOUT_MS,
        allowDowngrades: false,
      })
    } catch (error) {
      if (isUpdateUnsupported(error)) throw error
      lastError = error
    }
  }
  throw lastError
}

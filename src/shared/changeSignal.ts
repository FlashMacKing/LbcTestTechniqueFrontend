import { EventEmitter } from 'events'

// Next.js bundles each API route apart: a variable of this module would exist once per route
const shared: typeof globalThis & { userChanges?: EventEmitter } = globalThis

// Wakes the live updates of these people at once. Only within this server: with several, or after a change made
// directly in the data, the regular check of live updates takes over
export const announceChange = (userIds: number[]): void => {
  userIds.forEach((userId) => shared.userChanges?.emit(String(userId)))
}

interface ChangeWatcher {
  // Ends at the next change, after the delay, or when the watcher stops. A change made since the last wait counts
  wait: (delay: number) => Promise<void>
  stop: () => void
}

export const watchChanges = (userId: number): ChangeWatcher => {
  // No limit: one listener per open page
  const emitter = (shared.userChanges ??= new EventEmitter().setMaxListeners(0))
  let hasChanged = false
  let wakeUp = () => {}

  const handleChange = () => {
    hasChanged = true
    wakeUp()
  }

  emitter.on(String(userId), handleChange)

  return {
    wait: async (delay) => {
      if (!hasChanged) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, delay)

          wakeUp = () => {
            clearTimeout(timer)
            resolve()
          }
        })
      }

      hasChanged = false
    },
    stop: () => {
      emitter.off(String(userId), handleChange)
      wakeUp()
    },
  }
}

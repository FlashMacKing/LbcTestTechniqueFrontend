import { useEffect, useRef, type RefObject } from 'react'

// Tells an answer that arrives late whether the user is still on the same screen
export const useIsMounted = (): RefObject<boolean> => {
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  return isMountedRef
}

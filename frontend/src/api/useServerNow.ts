import { useEffect, useState } from 'react'

/** 서버 시계에 맞춘 지금 시각(ms). interval(ms)마다 다시 그린다. */
export function useServerNow(clockOffset: number | undefined, interval: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(t)
  }, [interval])
  return now + (clockOffset ?? 0)
}

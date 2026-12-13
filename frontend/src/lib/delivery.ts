// 배달 시각: 12월 25일 0시(KST). 시안 Loading 화면의 계산을 옮겼다.

const KST = 9 * 3600000
/** 출발 후 도착까지 걸리는 최대 시간 */
const FLIGHT_MS = 5 * 60000

/** 다음 출발 시각(ms). 올해 배달이 끝났으면(0시 5분 이후) 내년 것. */
export function departureTime(now: number): number {
  const kstYear = new Date(now + KST).getUTCFullYear()
  const target = Date.UTC(kstYear, 11, 24, 15, 0, 0)
  return now > target + FLIGHT_MS ? Date.UTC(kstYear + 1, 11, 24, 15, 0, 0) : target
}

const p2 = (n: number) => (n < 10 ? '0' : '') + n

/** "11일 03:51:22" */
export function countdownText(now: number): string {
  const left = Math.max(0, Math.floor((departureTime(now) - now) / 1000))
  const d = Math.floor(left / 86400)
  const h = Math.floor((left % 86400) / 3600)
  const m = Math.floor((left % 3600) / 60)
  return `${d}일 ${p2(h)}:${p2(m)}:${p2(left % 60)}`
}

/** "12월 13일" (KST) */
export function kstDateText(ms: number): string {
  const d = new Date(ms + KST)
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`
}

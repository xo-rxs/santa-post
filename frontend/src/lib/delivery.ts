// 배달 시각. 썰매는 12월 25일 0시(KST)에 출발하고, 편지함마다 1~5분 뒤의 정해진 시각에 도착한다.
// 출발·도착 시각과 서버의 지금 시각은 서버(GET /api/inbox)가 준다.

const KST = 9 * 3600000

const p2 = (n: number) => (n < 10 ? '0' : '') + n

/** 출발까지 남은 시간 "11일 03:51:22" */
export function countdownText(now: number, departAt: number): string {
  const left = Math.max(0, Math.floor((departAt - now) / 1000))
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

/** "12월 25일 0시 3분" (KST) */
export function kstMinuteText(ms: number): string {
  const d = new Date(ms + KST)
  return `${kstDateText(ms)} ${d.getUTCHours()}시 ${d.getUTCMinutes()}분`
}

export type Schedule = {
  /** 출발 시각(ms) */
  departAt: number
  /** 이 편지함의 도착 시각(ms) */
  arriveAt: number
  /** 서버 시계와 기기 시계의 차이(ms). 서버 시각 = Date.now() + clockOffset */
  clockOffset: number
}

/** loading: 출발 전, flight: 날아오는 중, arrived: 도착함 */
export type Phase = 'loading' | 'flight' | 'arrived'

export const phaseAt = (s: Schedule, serverNow: number): Phase => (serverNow < s.departAt ? 'loading' : serverNow < s.arriveAt ? 'flight' : 'arrived')

export const PHASE_PATH: Record<Phase, string> = { loading: '/loading', flight: '/flight', arrived: '/inbox' }

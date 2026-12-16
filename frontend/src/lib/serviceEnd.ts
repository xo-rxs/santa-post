// 서비스 종료. 2027-01-31까지 열고(2026-12-14 결정), 2027-02-01 0시(KST)부터 서버가 모든 API에
// 410 SERVICE_ENDED로 답한다 (백엔드 santapost.closes-at). 그 응답을 한 번이라도 받으면 어느 주소로 오든 종료 화면만 보여준다.

import { useSyncExternalStore } from 'react'

let ended = false
const listeners = new Set<() => void>()

/** API가 SERVICE_ENDED로 답했을 때 부른다 (api/client.ts). */
export function markServiceEnded() {
  if (ended) return
  ended = true
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useServiceEnded() {
  return useSyncExternalStore(subscribe, () => ended)
}

/**
 * 랜딩처럼 API를 부르지 않는 화면도 종료를 알 수 있게, 이 시각(종료 하루 전)부터는 앱이 뜰 때 서버에 한 번 물어본다.
 * 종료 여부는 서버가 정하고, 이 값은 "물어볼 때가 됐는지"만 가린다.
 */
export const ASK_SERVER_FROM = Date.parse('2027-01-31T00:00:00+09:00')

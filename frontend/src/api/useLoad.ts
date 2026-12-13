import { useEffect, useState } from 'react'
import { ApiError } from './client'

type State<T> = { data?: T; error?: ApiError }

/** 화면이 열릴 때 한 번 불러온다. key가 바뀌면 다시 부른다. */
export function useLoad<T>(load: () => Promise<T>, key: string = ''): State<T> {
  const [state, setState] = useState<State<T> & { key: string }>({ key })

  useEffect(() => {
    let alive = true
    load().then(
      (data) => alive && setState({ key, data }),
      (e) => alive && setState({ key, error: e instanceof ApiError ? e : new ApiError(0, 'ERROR', String(e)) }),
    )
    return () => {
      alive = false
    }
    // load는 매번 새 함수라 key로만 다시 부른다.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // 다른 key의 결과가 남아 있으면 아직 불러오는 중으로 본다.
  return state.key === key ? state : {}
}

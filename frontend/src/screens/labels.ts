// 화면에 보이는 이름 붙이기 (시안 문구)

import type { GuessStatus } from '../api/client'

/** 편지함·읽기 화면에 보이는 보낸 사람 */
export function senderLabel(l: { guessStatus: GuessStatus; senderName: string | null }): string {
  if (l.guessStatus === 'revealed' && l.senderName) return l.senderName
  if (l.guessStatus === 'secret') return '비밀 산타'
  return '익명의 산타'
}

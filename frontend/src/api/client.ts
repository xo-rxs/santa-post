// 백엔드 API. 주소와 모양은 backend/src/main/java/com/santapost 의 컨트롤러·LetterDtos와 맞춘다.
// 로그인은 서버 세션 쿠키라 같은 주소(/api)로만 부른다.

import type { Letter } from '../components/fog/strokes'
import type { MusicChoice } from '../components/music/songs'
import type { Schedule } from '../lib/delivery'
import { markServiceEnded } from '../lib/serviceEnd'

export type GuessStatus = 'none' | 'guessing' | 'revealed' | 'secret'

export type Me = {
  loggedIn: boolean
  /** 개발용 로그인을 쓸 수 있는지 (로컬 서버만) */
  devLogin: boolean
  /** 카카오 로그인이 설정돼 있는지 */
  kakaoLogin: boolean
  /** 카카오톡 공유에 쓰는 JavaScript 키. 서버에 설정이 없으면 null (공유 버튼을 숨긴다) */
  kakaoJsKey: string | null
  /** homeLat·homeLon은 받는 사람 위치(0.1도 단위). 아직 고르지 않았으면 null */
  mailbox: { code: string; nickname: string; homeLat: number | null; homeLon: number | null } | null
}

export type MailboxInfo = {
  code: string
  nickname: string
  deliveryAt: string
  /** 지금 편지를 받는지 (12월 25일 0시 전까지) */
  accepting: boolean
}

export type SendRequest = {
  anonymous: boolean
  senderName: string | null
  hints: string[]
  music: MusicChoice
  /** 창문에 쓴 획. 쪽지가 있으면 비어도 된다. */
  strokes: Letter
  /** 창문 아래 끼워 두는 짧은 글 (100자까지). 쓰지 않았으면 null */
  note: string | null
}

export type Receipt = {
  receiptId: string
  /** 접수 번호 "1225-0001" */
  number: string
  /** 받는 사람 닉네임 */
  to: string
  /** 받는 편지함 코드 */
  toCode: string
  anonymous: boolean
  senderName: string | null
  music: MusicChoice
  hintCount: number
  sentAt: string
  deliveryAt: string
  strokes: Letter
}

export type LetterSummary = {
  id: number
  guessStatus: GuessStatus
  lives: number
  tries: number
  /** 정체가 공개됐을 때만 */
  senderName: string | null
  song: MusicChoice['song']
}

export type Inbox = {
  code: string
  nickname: string
  /** 썰매가 출발하는 시각 (12월 25일 0시) */
  deliveryAt: string
  /** 이 편지함에 썰매가 도착하는 시각 (출발 뒤 2~5분) */
  arrivalAt: string
  /** 서버의 지금 시각 */
  now: string
  /** 썰매가 도착했는지. 도착 전에는 letters가 비어 있고 count만 온다. */
  delivered: boolean
  /** 출발·도착 시각과 서버·기기 시계 차이 (응답을 받을 때 계산) */
  schedule: Schedule
  count: number
  letters: LetterSummary[]
}

export type LetterDetail = {
  id: number
  guessStatus: GuessStatus
  lives: number
  tries: number
  senderName: string | null
  hints: string[]
  music: MusicChoice
  strokes: Letter
  /** 창문 아래 끼워 둔 짧은 글. 없으면 null */
  note: string | null
}

export type GuessResult = Pick<LetterDetail, 'guessStatus' | 'lives' | 'tries' | 'senderName'>

/** 서버가 거절했을 때. code로 분기하고 message는 그대로 보여줄 수 있다. */
export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요')
  }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  // 서비스가 끝났다. 어느 화면에 있든 종료 화면으로 바꾼다.
  if (res.status === 410 && data?.code === 'SERVICE_ENDED') markServiceEnded()
  if (!res.ok) throw new ApiError(res.status, data?.code ?? 'ERROR', data?.message ?? '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요')
  return data as T
}

export const api = {
  me: () => call<Me>('GET', '/me'),
  /** 이름 없이 부르면 이미 만든 편지함으로 들어가는 로그인이다 (그 계정에 편지함이 없으면 400 NICKNAME_REQUIRED). */
  devLogin: (nickname?: string) => call<Me>('POST', '/auth/dev-login', { nickname }),
  /**
   * 카카오 로그인은 화면을 이 주소로 보내서 시작한다.
   * 이름을 주면 편지함을 만드는 로그인이고 끝나면 /created 로 돌아온다.
   * 이름이 없으면 이미 만든 편지함으로 들어가는 로그인이고 끝나면 /inbox 로 돌아온다.
   */
  kakaoStartUrl: (nickname?: string) => (nickname ? `/api/auth/kakao/start?nickname=${encodeURIComponent(nickname)}` : '/api/auth/kakao/start'),
  mailbox: (code: string) => call<MailboxInfo>('GET', `/mailboxes/${encodeURIComponent(code)}`),
  /** 썰매가 날아올 곳을 정한다. 서버가 0.1도 단위로 반올림해 저장한 값을 돌려준다. */
  setLocation: (lat: number, lon: number) => call<{ lat: number; lon: number }>('PUT', '/mailboxes/me/location', { lat, lon }),
  send: (code: string, body: SendRequest) => call<Receipt>('POST', `/mailboxes/${encodeURIComponent(code)}/letters`, body),
  receipt: (receiptId: string) => call<Receipt>('GET', `/receipts/${encodeURIComponent(receiptId)}`),
  inbox: async (): Promise<Inbox> => {
    const data = await call<Omit<Inbox, 'schedule'>>('GET', '/inbox')
    return {
      ...data,
      schedule: { departAt: Date.parse(data.deliveryAt), arriveAt: Date.parse(data.arrivalAt), clockOffset: Date.parse(data.now) - Date.now() },
    }
  },
  letter: (id: string | number) => call<LetterDetail>('GET', `/letters/${encodeURIComponent(id)}`),
  guess: (id: string | number, name: string) => call<GuessResult>('POST', `/letters/${encodeURIComponent(id)}/guesses`, { name }),
}

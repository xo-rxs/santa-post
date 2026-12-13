// ⚠ 임시 저장소. 서버 API가 생기면 이 파일을 API 호출로 바꾼다.
//
// 화면 흐름(쓰기 → 접수증 → 편지함 → 읽기 → 추리)이 이어지도록 이 브라우저의 localStorage에만 저장한다.
// 시안이 localStorage로 화면을 이어 붙였던 것과 같은 역할이다.
//
// 여기 있는 규칙은 전부 시안의 동작을 그대로 옮긴 것이고 확정된 서비스 규칙이 아니다:
// - 정답 판정(공백 빼고 소문자로 완전 일치), 익명 편지의 정답 → docs/03-open-questions.md 6·7번
// - 12월 25일 0시 전 열람 차단은 서버가 맡을 일이라 여기에는 없다.
// - 편지함이 하나뿐이다. 어느 링크로 쓰든 이 브라우저의 편지함에 쌓인다.

import { presetLetter } from '../components/fog/preset'
import type { Letter } from '../components/fog/strokes'
import { titleOf, type MusicChoice } from '../components/music/songs'

export const MAX_LIVES = 3

export type GuessStatus = 'guessing' | 'revealed' | 'secret'

export type GuessState = {
  status: GuessStatus
  /** 남은 기회 */
  lives: number
  /** 지금까지 시도한 횟수 */
  tries: number
}

export type LetterDraft = {
  /** 받는 사람 (편지함 이름) */
  to: string
  anonymous: boolean
  /** 보내는 닉네임. 익명이면 빈 문자열 */
  senderName: string
  hints: string[]
  music: MusicChoice
  strokes: Letter
}

export type StoredLetter = LetterDraft & {
  id: string
  /** 접수 시각 (ms) */
  sentAt: number
  /** 접수 번호 뒷자리 */
  seq: number
  guess: GuessState
}

type Saved = {
  owner: string
  written: Omit<StoredLetter, 'guess'>[]
  guesses: Record<string, GuessState>
}

const KEY = 'santa-post-demo-v1'

/** 시안의 가짜 값: 받는 사람 */
export const DEMO_OWNER = '겨울감자'
const DEMO_HINTS = ['같은 반', '안경 씀', '매일 아침 인사하는 사이']
const DEMO_SENT_AT = Date.UTC(2026, 11, 13, 3, 0, 0)

/** 시안의 편지함 카드 3장 (추리 중 / 정체 공개 / 영원히 비밀) */
function samples(): StoredLetter[] {
  const base = { to: DEMO_OWNER, anonymous: false, senderName: '눈사람 장인', hints: DEMO_HINTS, sentAt: DEMO_SENT_AT }
  return [
    { ...base, id: 'sample-1', seq: 317, strokes: presetLetter(), music: { song: 'silent', melody: [] }, guess: { status: 'guessing', lives: 2, tries: 1 } },
    { ...base, id: 'sample-2', seq: 318, strokes: presetLetter(), music: { song: 'jingle', melody: [] }, guess: { status: 'revealed', lives: 2, tries: 2 } },
    { ...base, id: 'sample-3', seq: 319, strokes: presetLetter(), music: { song: 'custom', melody: [72, 76, 79, 84, 79, 76, 72] }, guess: { status: 'secret', lives: 0, tries: 3 } },
  ]
}

function load(): Saved {
  try {
    const s = JSON.parse(window.localStorage.getItem(KEY) || 'null') as Saved | null
    if (s && Array.isArray(s.written)) return { owner: s.owner || '', written: s.written, guesses: s.guesses || {} }
  } catch {
    // 저장소를 못 읽으면 빈 상태로 시작한다.
  }
  return { owner: '', written: [], guesses: {} }
}

function save(s: Saved) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // 저장에 실패해도(용량 초과, 사생활 보호 모드) 화면은 계속 쓴다.
  }
}

export function getOwner(): string {
  return load().owner || DEMO_OWNER
}

export function setOwner(nick: string) {
  const s = load()
  s.owner = nick.trim()
  save(s)
}

/** 내가 쓴 편지가 먼저, 그 뒤에 시안의 예시 3통 */
export function listLetters(): StoredLetter[] {
  const s = load()
  const fresh: GuessState = { status: 'guessing', lives: MAX_LIVES, tries: 0 }
  const mine = s.written.map((l) => ({ ...l, guess: s.guesses[l.id] ?? fresh }))
  const demo = samples().map((l) => ({ ...l, guess: s.guesses[l.id] ?? l.guess }))
  return [...mine.reverse(), ...demo]
}

export function getLetter(id: string | undefined): StoredLetter | undefined {
  return listLetters().find((l) => l.id === id)
}

export function addLetter(draft: LetterDraft): StoredLetter {
  const s = load()
  const letter = {
    ...draft,
    id: Math.random().toString(36).slice(2, 10),
    sentAt: Date.now(),
    seq: 320 + s.written.length,
  }
  s.written.push(letter)
  save(s)
  return { ...letter, guess: { status: 'guessing', lives: MAX_LIVES, tries: 0 } }
}

const norm = (v: string) => v.replace(/\s+/g, '').toLowerCase()

/** 추리 한 번. 시안 규칙: 공백을 빼고 소문자로 바꿔 완전히 같을 때만 정답. */
export function submitGuess(id: string, name: string): GuessState {
  const letter = getLetter(id)
  if (!letter || letter.guess.status !== 'guessing') return letter?.guess ?? { status: 'secret', lives: 0, tries: MAX_LIVES }
  const g = { ...letter.guess, tries: letter.guess.tries + 1 }
  const answer = norm(letter.senderName)
  if (answer && norm(name) === answer) g.status = 'revealed'
  else {
    g.lives -= 1
    if (g.lives <= 0) {
      g.lives = 0
      g.status = 'secret'
    }
  }
  const s = load()
  s.guesses[id] = g
  save(s)
  return g
}

/** 편지함·접수증에 보이는 보낸 사람 이름 */
export function senderLabel(l: StoredLetter, forSender = false): string {
  if (forSender) return l.anonymous || !l.senderName ? '익명의 산타' : l.senderName
  if (l.guess.status === 'revealed') return l.senderName
  if (l.guess.status === 'secret') return '비밀 산타'
  return '익명의 산타'
}

export function musicLabel(l: StoredLetter): string {
  return titleOf(l.music.song)
}

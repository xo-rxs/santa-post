// Google Analytics 4 (방문 통계).
// 측정 ID가 빌드에 들어 있을 때만 켜진다 (배포 빌드의 VITE_GA_MEASUREMENT_ID). 로컬 개발에서는 아무것도 하지 않는다.
//
// 구글에 보내지 않는 것: 편지함 코드, 접수증 번호, 편지 번호, 닉네임, 편지 내용, 위치.
// 화면 주소는 실제 주소 대신 틀(`/to/:code`)로 바꿔 보내고, 주소 뒤의 `?…`는 버린다.
//
// ⚠ GA 관리 화면에서 향상된 측정의 "Page changes based on browser history events"를 꺼야 한다 (순서는 deploy/README.md).
//   켜 두면 GA가 화면이 바뀔 때마다 실제 주소로 page_view를 스스로 보낸다. 코드에서는 끌 수 없다.

import { useEffect } from 'react'
import { matchPath, useLocation } from 'react-router-dom'

const GA_ID: string = import.meta.env.VITE_GA_MEASUREMENT_ID ?? ''

/** 방문자를 구분하는 쿠키(_ga)를 두는 기간. 서비스가 2027-01-31에 끝나므로 GA 기본값(2년)보다 짧게 둔다. */
const COOKIE_DAYS = 60

/**
 * 화면 주소의 틀과 GA에 보일 이름. App.tsx의 화면 주소와 같아야 한다.
 * 여기 없는 주소는 틀을 알 수 없으므로 실제 주소를 보내지 않고 OTHER로 보낸다.
 */
const PAGES: [path: string, title: string][] = [
  ['/', '랜딩'],
  ['/login', '로그인 (편지함 만들 때)'],
  ['/login/return', '로그인 (이미 편지함 있음)'],
  ['/privacy', '개인정보 처리방침'],
  ['/created', '편지함 생성 완료'],
  ['/to/:code', '편지 쓰기'],
  ['/sent/:receiptId', '접수증'],
  ['/location', '위치'],
  ['/loading', '적재 중'],
  ['/flight', '비행'],
  ['/flight/preview', '비행 미리 보기'],
  ['/arrived', '굴뚝 도착'],
  ['/inbox', '편지함'],
  ['/letters/:id', '편지 읽기'],
  ['/letters/:id/guess', '추리'],
]
const OTHER: [string, string] = ['/other', '기타']

/** 실제 주소를 식별자가 빠진 틀과 화면 이름으로 바꾼다. */
export function pageOf(pathname: string): { path: string; title: string } {
  const [path, title] = PAGES.find(([p]) => matchPath({ path: p, end: true }, pathname)) ?? OTHER
  return { path, title }
}

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

function gtag(..._command: unknown[]) {
  // gtag.js는 배열이 아니라 arguments 객체로 들어온 것만 명령으로 읽는다.
  window.dataLayer?.push(arguments)
}

/** 지금 화면 (식별자를 지운 주소와 이름). 이벤트에 붙여 보낸다. */
let current: { page_location: string; page_title: string } | undefined
let started = false

/** 같은 사이트 안에서 넘어온 주소면 틀로 바꾸고, 밖에서 온 주소는 그대로 둔다. 없으면 undefined. */
function referrer(): string | undefined {
  if (!document.referrer) return undefined
  try {
    const from = new URL(document.referrer)
    return from.origin === window.location.origin ? from.origin + pageOf(from.pathname).path : document.referrer
  } catch {
    return undefined
  }
}

function start(first: { page_location: string; page_title: string }) {
  started = true
  window.dataLayer = window.dataLayer ?? []
  gtag('js', new Date())
  // config보다 먼저 정해 둔다. GA가 스스로 보내는 이벤트(첫 방문, 세션 시작 등)에도 지운 주소가 붙게 하려는 것이다.
  gtag('set', { ...first, page_referrer: referrer() })
  gtag('config', GA_ID, {
    // 화면 조회는 아래 page()가 지운 주소로 직접 보낸다.
    send_page_view: false,
    // 광고용 신호를 쓰지 않는다 (처리방침: 광고·마케팅에 쓰지 않음).
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: COOKIE_DAYS * 24 * 60 * 60,
  })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
  document.head.appendChild(script)
}

/** 직전에 센 실제 주소. 같은 화면을 연달아 두 번 세지 않으려고 기억만 하고, 보내지는 않는다. */
let lastPathname: string | undefined

/** 화면 조회 한 번. */
function page(pathname: string) {
  if (!GA_ID || pathname === lastPathname) return
  lastPathname = pathname
  const { path, title } = pageOf(pathname)
  const next = { page_location: window.location.origin + path, page_title: title }
  if (!started) {
    start(next)
    gtag('event', 'page_view', next)
  } else {
    // 앞 화면의 (지운) 주소가 이번 화면의 유입 경로가 된다.
    const page_referrer = current?.page_location
    gtag('set', { ...next, page_referrer })
    gtag('event', 'page_view', { ...next, page_referrer })
  }
  current = next
}

/** 화면 주소가 바뀔 때마다 화면 조회를 보낸다. App에서 한 번만 쓴다. */
export function usePageViews() {
  const { pathname } = useLocation()
  useEffect(() => page(pathname), [pathname])
}

/**
 * 행동 한 번. 횟수와 아래에 적힌 구분값만 보낸다.
 * - login_start / login: 카카오 로그인 버튼을 누름 / 로그인을 마치고 돌아옴
 * - share: 편지함 링크 공유 (method: kakaotalk·copy·system)
 * - write_step: 편지 쓰기에서 다음 단계로 감 (step: 2·3)
 * - letter_sent: 편지를 보냄 (kind: drawing·note·both)
 * - guess: 추리 한 번 (result: correct·wrong·out)
 */
export function track(
  name: 'login_start' | 'login' | 'share' | 'write_step' | 'letter_sent' | 'guess',
  params: Record<string, string | number> = {},
) {
  if (!GA_ID || !started) return
  gtag('event', name, { ...params, ...current })
}

// 카카오 로그인은 사이트를 떠났다가 돌아오므로, 시작했다는 표시를 탭에만 남겨 두었다가 돌아왔을 때 login을 한 번 보낸다.
const LOGIN_KEY = 'santa-post-login-started'

export function trackLoginStart() {
  track('login_start', { method: 'kakao' })
  try {
    window.sessionStorage.setItem(LOGIN_KEY, '1')
  } catch {
    // 저장소를 못 쓰면 login은 세지 못한다.
  }
}

export function trackLoginDone() {
  try {
    if (window.sessionStorage.getItem(LOGIN_KEY) === null) return
    window.sessionStorage.removeItem(LOGIN_KEY)
  } catch {
    return
  }
  track('login', { method: 'kakao' })
}

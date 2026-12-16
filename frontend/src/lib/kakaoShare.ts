// 카카오톡 공유. Kakao JavaScript SDK는 편지함 생성 완료 화면에서만, 서버에 JavaScript 키가 있을 때만 불러온다.
//
// SDK 버전과 주소는 카카오 문서(developers.kakao.com/docs/ko/javascript/download)에서 2026-12-14에 확인했다.
// integrity 해시는 문서에서 읽지 못해(복사 버튼만 있다) 그 파일을 받아 직접 계산한 값이다.
// 해시가 파일과 다르면 브라우저가 스크립트를 실행하지 않는다. 버전을 올릴 때 해시도 같이 바꾼다:
//   curl -s <주소> | openssl dgst -sha384 -binary | openssl base64 -A
//
// 카카오 앱에 필요한 설정은 두 곳이고 서로 다른 기능이다 (카카오 문서의 카카오톡 공유 FAQ에서 2026-12-16에 확인):
//  1. [앱] > [플랫폼 키] > [JavaScript 키] > [JavaScript SDK 도메인]에 서비스 주소 — 이 화면에서 SDK를 쓸 수 있게 한다.
//  2. [앱] > [제품 링크 관리] > [웹 도메인]에 서비스 주소 — 메시지 안의 버튼이 그 주소로 가게 한다.
//     빠져 있으면 메시지는 가는데 버튼을 눌러도 편지함 링크로 들어가지지 않는다.
// 배포 서버에서 메시지가 카카오톡으로 가는 것은 확인했다 (2026-12-14). 2번이 빠져 링크는 열리지 않았다 (2026-12-16).

const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
const SDK_INTEGRITY = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'

/** SDK에서 이 화면이 쓰는 부분만 */
export type KakaoSdk = {
  init: (jsKey: string) => void
  isInitialized: () => boolean
  Share: {
    sendDefault: (settings: {
      objectType: 'text'
      text: string
      link: { mobileWebUrl: string; webUrl: string }
      buttonTitle?: string
    }) => unknown
  }
}

declare global {
  interface Window {
    Kakao?: KakaoSdk
  }
}

let loading: Promise<KakaoSdk> | null = null

/** SDK를 한 번만 불러와 초기화한다. 실패하면 다음에 다시 시도할 수 있게 비운다. */
export function loadKakao(jsKey: string): Promise<KakaoSdk> {
  loading ??= new Promise<KakaoSdk>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = (message: string) => {
      loading = null
      script.remove()
      reject(new Error(message))
    }
    script.src = SDK_URL
    script.integrity = SDK_INTEGRITY
    script.crossOrigin = 'anonymous'
    script.async = true
    script.onload = () => {
      const kakao = window.Kakao
      if (!kakao) {
        fail('카카오톡 공유를 불러오지 못했어요')
        return
      }
      try {
        if (!kakao.isInitialized()) kakao.init(jsKey)
        resolve(kakao)
      } catch (e) {
        fail(String(e))
      }
    }
    script.onerror = () => fail('카카오톡 공유를 불러오지 못했어요')
    document.head.appendChild(script)
  })
  return loading
}

/** 카카오톡의 친구·채팅방 선택 화면을 연다. 글과 "링크로 가는 버튼" 하나가 있는 기본 메시지다. */
export function shareToKakaoTalk(kakao: KakaoSdk, text: string, url: string, buttonTitle: string) {
  kakao.Share.sendDefault({ objectType: 'text', text, link: { mobileWebUrl: url, webUrl: url }, buttonTitle })
}

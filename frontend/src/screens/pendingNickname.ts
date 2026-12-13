// 랜딩에서 적은 닉네임을 로그인 화면까지 들고 간다.
// 카카오 로그인이 실패해 돌아왔을 때도 남아 있도록 sessionStorage에 둔다 (탭을 닫으면 사라진다).

const KEY = 'santa-post-nickname'

export function savePendingNickname(nick: string) {
  try {
    window.sessionStorage.setItem(KEY, nick.trim())
  } catch {
    // 저장소를 못 쓰면 로그인 화면이 랜딩으로 돌려보낸다.
  }
}

export function pendingNickname(): string {
  try {
    return window.sessionStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

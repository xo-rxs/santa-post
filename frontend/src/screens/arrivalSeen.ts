// 굴뚝 도착 화면을 이 기기에서 이미 봤는지. 썰매가 도착한 뒤 처음 편지함에 오면 굴뚝 도착 화면을 한 번 보여준다.
// 저장소를 못 쓰는 브라우저에서는 매번 "아직 안 봄"이 되지 않도록 본 것으로 친다.

const key = (code: string) => `santa-post-arrived-${code}`

export function arrivalSeen(code: string): boolean {
  try {
    return localStorage.getItem(key(code)) !== null
  } catch {
    return true
  }
}

export function markArrivalSeen(code: string): void {
  try {
    localStorage.setItem(key(code), '1')
  } catch {
    // 저장하지 못해도 화면은 그대로 쓴다.
  }
}

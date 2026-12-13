// 개발 확인용 화면 (/dev/music). 오르골 곡 고르기와 재생 바를 본다.
// 실제 서비스 화면이 아니고 개발 서버에서만 열린다.

import { useState } from 'react'
import MusicBar from '../components/music/MusicBar'
import MusicPicker from '../components/music/MusicPicker'
import { DEFAULT_MUSIC, type MusicChoice } from '../components/music/songs'

export default function DevMusic() {
  const [music, setMusic] = useState<MusicChoice>(DEFAULT_MUSIC)
  const [playing, setPlaying] = useState(false)

  return (
    <main className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingLeft: 12, paddingRight: 12 }}>
      <h1 style={{ fontSize: 24, paddingLeft: 12 }}>오르골 확인</h1>

      <h2 style={{ fontSize: 18, paddingLeft: 12 }}>곡 고르기 (쓰기 화면)</h2>
      <MusicPicker value={music} onChange={setMusic} />
      <p data-testid="music-value" style={{ margin: 0, paddingLeft: 12, color: 'var(--text-sub)', fontSize: 14, wordBreak: 'break-all' }}>
        {JSON.stringify(music)}
      </p>

      <h2 style={{ fontSize: 18, paddingLeft: 12 }}>재생 바 (읽기 화면)</h2>
      <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <MusicBar music={music} playing={playing} />
        <button type="button" className="btn btn-secondary" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          편지 재생과 함께 {playing ? '멈추기' : '틀기'}
        </button>
      </div>
    </main>
  )
}

// 개발 확인용 화면 (/dev/scenes). 3D 장면 8종을 한곳에서 본다.
// 실제 서비스 화면이 아니고 개발 서버에서만 열린다.

import { useState } from 'react'
import Scene3D from '../components/scene3d/Scene3D'

const W = 350

export default function DevScenes() {
  const [mode, setMode] = useState<'loading' | 'flight'>('loading')
  const [progress, setProgress] = useState(0.37)
  const [follow, setFollow] = useState(false)
  /** 썰매에 실린 편지 수. undefined면 짐이 기본 모습이다. */
  const [letters, setLetters] = useState<number>()

  const h2 = { fontSize: 18, marginTop: 12 }
  return (
    <main className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h1 style={{ fontSize: 24 }}>3D 장면 확인</h1>

      <h2 style={h2}>globe</h2>
      <Scene3D scene="globe" width={W} height={420} mode={mode} progress={progress} follow={follow} letters={letters} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-secondary" aria-pressed={mode === 'flight'} onClick={() => setMode(mode === 'flight' ? 'loading' : 'flight')}>
          {mode === 'flight' ? '비행 중' : '적재 중'}
        </button>
        <button type="button" className="btn btn-secondary" aria-pressed={follow} onClick={() => setFollow(!follow)}>
          {follow ? '썰매 따라가기' : '자유 시점'}
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ whiteSpace: 'nowrap' }}>편지 수</span>
        {[undefined, 1, 7, 50].map((n) => (
          <button key={n ?? 'none'} type="button" className="btn btn-secondary" aria-pressed={letters === n} onClick={() => setLetters(n)} style={{ height: 44, fontSize: 15 }}>
            {n ?? '기본'}
          </button>
        ))}
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
        진행 {Math.round(progress * 100)}%
        <input type="range" min={0} max={1} step={0.01} value={progress} onChange={(e) => setProgress(Number(e.target.value))} style={{ flex: 1 }} />
      </label>

      <h2 style={h2}>sleigh</h2>
      <Scene3D scene="sleigh" width={W} height={230} />
      <h2 style={h2}>sleigh (moon)</h2>
      <Scene3D scene="sleigh" width={W} height={230} moon />
      <h2 style={h2}>postoffice</h2>
      <Scene3D scene="postoffice" width={W} height={280} />
      <h2 style={h2}>mailbox</h2>
      <Scene3D scene="mailbox" width={W} height={280} />
      <h2 style={h2}>arrival</h2>
      <Scene3D scene="arrival" width={W} height={320} />
      <h2 style={h2}>santa (reveal / secret)</h2>
      <div style={{ display: 'flex' }}>
        <Scene3D scene="santa" width={W / 2} height={240} variant="reveal" />
        <Scene3D scene="santa" width={W / 2} height={240} variant="secret" />
      </div>
      <h2 style={h2}>village</h2>
      <Scene3D scene="village" width={W} height={200} />
      <h2 style={h2}>window</h2>
      <Scene3D scene="window" width={314} height={392} />
    </main>
  )
}

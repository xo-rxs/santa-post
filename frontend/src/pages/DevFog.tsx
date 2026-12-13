// 개발 확인용 화면 (/dev/fog). 김 서린 창문의 쓰기·재생·썸네일을 한곳에서 본다.
// 실제 서비스 화면이 아니고 개발 서버에서만 열린다.

import { useEffect, useState } from 'react'
import FogWindow from '../components/fog/FogWindow'
import type { FogStage } from '../components/fog/FogEngine'
import { presetLetter } from '../components/fog/preset'
import type { Letter } from '../components/fog/strokes'

/** 완성 뒤 다시 김이 서리기까지 ms */
const REFOG_AFTER = 7000

export default function DevFog() {
  const [writeKey, setWriteKey] = useState(0)
  const [initial, setInitial] = useState<Letter>([])
  const [letter, setLetter] = useState<Letter>([])
  const [stage, setStage] = useState<FogStage>('fog')
  const [token, setToken] = useState(0)

  useEffect(() => {
    if (stage !== 'done') return
    const id = setTimeout(() => setStage('refog'), REFOG_AFTER)
    return () => clearTimeout(id)
  }, [stage])

  const load = (l: Letter) => {
    setInitial(l)
    setLetter(l)
    setWriteKey((k) => k + 1)
    setStage('fog')
  }
  const play = () => {
    setStage('playing')
    setToken((t) => t + 1)
  }
  const points = letter.reduce((n, s) => n + s.pts.length, 0)

  return (
    <main className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
      <h1 style={{ fontSize: 24, alignSelf: 'flex-start' }}>김 서린 창문 확인</h1>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 18 }}>쓰기</h2>
        <FogWindow
          key={writeKey}
          mode="write"
          strokes={initial}
          onChange={(l) => {
            setLetter(l)
            setStage('fog')
          }}
        />
        <button type="button" className="btn btn-secondary" onClick={() => load(presetLetter())}>
          예시 글씨 불러오기
        </button>
        <p style={{ margin: 0, color: 'var(--text-sub)', fontSize: 14 }}>
          획 {letter.length}개 · 점 {points}개 · {JSON.stringify(letter).length.toLocaleString()}바이트
        </p>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 18 }}>재생 ({stage})</h2>
        <FogWindow mode="play" strokes={letter} stage={stage} playToken={token} onDone={() => setStage('done')} />
        <button type="button" className="btn btn-primary" disabled={stage === 'playing' || letter.length === 0} onClick={play}>
          {stage === 'fog' ? '김 닦기' : '다시 닦기'}
        </button>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, alignSelf: 'stretch' }}>
        <h2 style={{ fontSize: 18 }}>썸네일</h2>
        <div style={{ display: 'flex', gap: 16 }}>
          <FogWindow mode="thumb" width={96} height={124} strokes={letter} stage="done" />
          <FogWindow mode="thumb" width={96} height={124} strokes={letter} stage="fog" />
          <FogWindow mode="thumb" width={96} height={124} strokes={letter} stage="refog" />
        </div>
      </section>
    </main>
  )
}

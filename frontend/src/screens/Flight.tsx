// 07 비행 중. 시안 design/source/Flight.dc.html
//
// ⚠ 거리·시간은 시안의 가짜 값이다 (5,843km 중 3,682km 남은 데서 시작해 25초 뒤 도착).
//   실제 값은 위치(docs/03-open-questions.md 12번)와 도착 시각(9번)이 정해져야 계산할 수 있다.
// 시안은 캔버스에서 계속 보여주려고 도착 12초 뒤 처음으로 되감았는데, 그 되감기는 옮기지 않았다.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import Screen from './Screen'

const TOTAL_KM = 5843
const START_KM = 3682
const SECS = 25

export default function Flight() {
  const [left, setLeft] = useState(SECS)
  const [follow, setFollow] = useState(true)

  useEffect(() => {
    const t0 = performance.now()
    const t = window.setInterval(() => {
      const next = Math.max(0, SECS - (performance.now() - t0) / 1000)
      setLeft(next)
      if (next <= 0) window.clearInterval(t)
    }, 200)
    return () => window.clearInterval(t)
  }, [])

  const km = Math.round((START_KM * left) / SECS)
  const progress = 1 - km / TOTAL_KM
  const percent = Math.round(progress * 100)
  const secs = Math.ceil(left)
  const arrived = left <= 0

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 0 }}>
          <Scene3D scene="globe" mode="flight" progress={progress} follow={follow} width={390} height={560} />
        </div>
      }
    >
      <div className="abs status-pill" style={{ left: 16, top: 16, height: 32, padding: '0 14px', background: 'rgba(8,18,38,0.72)', border: '1px solid rgba(229,72,77,0.7)' }}>
        <i aria-hidden="true" />
        {arrived ? '굴뚝 도착' : '비행 중 · 자정 출발'}
      </div>

      <div className="abs card col" style={{ left: 16, right: 16, bottom: 16, padding: 20, gap: 16, background: 'rgba(19,48,107,0.55)' }}>
        <div className="col" style={{ gap: 8 }}>
          <div className="jua" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, color: 'rgba(246,242,234,0.86)' }}>
            <span>북극 우체국</span>
            <span>우리 집</span>
          </div>
          <div role="progressbar" aria-label="배달 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="rel" style={{ height: 12, borderRadius: 6, background: 'rgba(8,18,38,0.7)', border: '1px solid rgba(246,242,234,0.14)' }}>
            <div className="abs" style={{ left: 0, top: 0, bottom: 0, width: `${percent}%`, borderRadius: 6, background: 'linear-gradient(90deg, #F5C451, #E5484D)' }} />
            <div aria-hidden="true" className="abs" style={{ top: '50%', left: `${percent}%`, width: 18, height: 18, margin: '-9px 0 0 -9px', borderRadius: '50%', background: '#F6F2EA', border: '3px solid #E5484D' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <div className="col" style={{ gap: 2 }}>
            <span className="small">남은 거리</span>
            <span className="figure" style={{ fontSize: 28 }}>
              {km.toLocaleString('en-US')}km
            </span>
          </div>
          <div className="col" style={{ gap: 2 }}>
            <span className="small">도착까지</span>
            <span role="timer" className="figure" style={{ fontSize: 28 }}>
              {Math.floor(secs / 60)}분 {secs % 60}초
            </span>
          </div>
        </div>

        <div role="group" aria-label="지구본 시점" className="seg" style={{ background: 'rgba(8,18,38,0.5)' }}>
          <button type="button" aria-pressed={follow} onClick={() => setFollow(true)}>
            썰매 따라가기
          </button>
          <button type="button" aria-pressed={!follow} onClick={() => setFollow(false)}>
            자유 시점
          </button>
        </div>

        {arrived && (
          <Link to="/arrived" className="btn btn-primary" style={{ boxShadow: 'none' }}>
            굴뚝 도착 보기
          </Link>
        )}
      </div>
    </Screen>
  )
}

// 06 북극 적재 중. 시안 design/source/Loading.dc.html
// 카운트다운은 실제 시계로 12월 25일 0시(KST)까지 센다.
//
// ⚠ "출발 순간 미리 보기"는 시안을 둘러보기 위한 링크다. 실제 서비스에서는 자정에 자동으로 넘어가야 한다.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import { listLetters } from '../data/demoStore'
import { countdownText } from '../lib/delivery'
import Screen from './Screen'
import { ICON } from './icons'
import { Envelope, Icon } from './ui'

export default function Loading() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const [count] = useState(() => listLetters().length)
  // 시안 값: 봉투는 1~7개까지만 그린다.
  const envelopes = Math.max(1, Math.min(7, count))

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 0 }}>
          <Scene3D scene="globe" mode="loading" width={390} height={506} />
        </div>
      }
    >
      <div className="abs card col" style={{ left: 16, right: 16, bottom: 16, padding: '20px 20px 8px', gap: 12, background: 'rgba(19,48,107,0.55)' }}>
        <div className="col" style={{ gap: 8 }}>
          <span className="status-pill" style={{ alignSelf: 'flex-start', height: 28, padding: '0 12px', borderRadius: 14, background: 'rgba(229,72,77,0.2)', border: '1px solid rgba(229,72,77,0.6)' }}>
            <i aria-hidden="true" />
            북극 적재 중
          </span>
          <h1 style={{ fontSize: 21, lineHeight: 1.3 }}>북극 우체국에서 편지를 싣는 중</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {Array.from({ length: envelopes }, (_, i) => (
            <Envelope key={i} />
          ))}
          <span className="jua" style={{ marginLeft: 4, fontSize: 16 }}>
            {count}통
          </span>
        </div>

        <div aria-hidden="true" style={{ height: 1, background: 'rgba(246,242,234,0.16)' }} />

        <div className="col" style={{ gap: 2 }}>
          <span className="sub">출발까지</span>
          <span role="timer" className="figure" style={{ fontSize: 40 }}>
            {countdownText(now)}
          </span>
          <span className="small">12월 25일 0시 정각에 썰매가 출발해요</span>
        </div>

        <Link to="/flight" className="text-link" style={{ fontSize: 15 }}>
          출발 순간 미리 보기
          <Icon size={18} d={ICON.next} />
        </Link>
      </div>
    </Screen>
  )
}

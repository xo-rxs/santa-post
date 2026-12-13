// 07 비행 중. 시안 design/source/Flight.dc.html
//
// 총 거리는 내 편지함에 저장된 위치로 계산한다 (lib/home.ts). 위치를 고르지 않았거나 로그인하지 않았으면 시안의 기본 위치를 쓴다.
// ⚠ 진행은 아직 시안의 가짜 값이다 (전체의 63%가 남은 데서 시작해 25초 뒤 도착).
//   실제 진행은 도착 시각(docs/03-open-questions.md 9번)이 정해져야 계산할 수 있다.
// 시안은 캔버스에서 계속 보여주려고 도착 12초 뒤 처음으로 되감았는데, 그 되감기는 옮기지 않았다.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import Scene3D from '../components/scene3d/Scene3D'
import { DEFAULT_HOME, flightKm, type Home } from '../lib/home'
import Screen from './Screen'

/** 시안 값: 5,843km 중 3,682km가 남은 데서 시작한다. */
const START_RATIO = 3682 / 5843
const SECS = 25

export default function Flight() {
  const [left, setLeft] = useState(SECS)
  const [follow, setFollow] = useState(true)
  const me = useLoad(api.me)
  const loaded = Boolean(me.data ?? me.error)
  const mailbox = me.data?.mailbox
  const home: Home = mailbox && mailbox.homeLat !== null && mailbox.homeLon !== null ? { lat: mailbox.homeLat, lon: mailbox.homeLon } : DEFAULT_HOME
  const totalKm = flightKm(home)

  useEffect(() => {
    const t0 = performance.now()
    const t = window.setInterval(() => {
      const next = Math.max(0, SECS - (performance.now() - t0) / 1000)
      setLeft(next)
      if (next <= 0) window.clearInterval(t)
    }, 200)
    return () => window.clearInterval(t)
  }, [])

  const remaining = (START_RATIO * left) / SECS
  const km = Math.round(totalKm * remaining)
  const progress = 1 - remaining
  const percent = Math.round(progress * 100)
  const secs = Math.ceil(left)
  const arrived = left <= 0

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 0 }}>
          {loaded && <Scene3D scene="globe" mode="flight" progress={progress} follow={follow} homeLat={home.lat} homeLon={home.lon} width={390} height={560} />}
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

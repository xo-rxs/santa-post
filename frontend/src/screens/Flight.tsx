// 07 비행 중. 시안 design/source/Flight.dc.html
//
// 썰매는 12월 25일 0시에 출발해 편지함마다 정해진 도착 시각(2~5분 뒤)에 맞춰 난다. 진행·남은 시간은 서버 시계를 따른다.
// 총 거리는 내 편지함에 저장된 위치로 계산한다 (lib/home.ts).
// 출발 전에 오면 적재 중 화면으로, 이미 도착한 뒤에 오면 편지함(→ 굴뚝 도착)으로 보낸다.
// 보고 있는 동안 도착하면 "굴뚝 도착 보기" 버튼이 나온다.

import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { useServerNow } from '../api/useServerNow'
import Scene3D from '../components/scene3d/Scene3D'
import { phaseAt } from '../lib/delivery'
import { flightKm } from '../lib/home'
import Notice from './Notice'
import Screen from './Screen'

export default function Flight() {
  const [follow, setFollow] = useState(true)
  const inbox = useLoad(api.inbox)
  const me = useLoad(api.me)
  const now = useServerNow(inbox.data?.schedule.clockOffset, 200)

  const error = inbox.error ?? me.error
  if (error) return <Notice error={error} />
  const mailbox = me.data?.mailbox
  if (!inbox.data || !mailbox) return <Screen snow={45}>{null}</Screen>
  // 열었을 때 이미 도착해 있었으면 비행은 건너뛴다.
  if (inbox.data.delivered) return <Navigate to="/inbox" replace />
  if (mailbox.homeLat === null || mailbox.homeLon === null) return <Navigate to="/location" replace />
  const { departAt, arriveAt } = inbox.data.schedule
  if (phaseAt(inbox.data.schedule, now) === 'loading') return <Navigate to="/loading" replace />

  const leftMs = Math.max(0, arriveAt - now)
  const progress = 1 - leftMs / (arriveAt - departAt)
  const km = Math.round(flightKm({ lat: mailbox.homeLat, lon: mailbox.homeLon }) * (1 - progress))
  const percent = Math.round(progress * 100)
  const secs = Math.ceil(leftMs / 1000)
  const arrived = leftMs <= 0

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 40 }}>
          <Scene3D scene="globe" mode="flight" progress={progress} follow={follow} zoom={1.36} tilt={42} homeLat={mailbox.homeLat} homeLon={mailbox.homeLon} width={390} height={760} />
        </div>
      }
    >
      <div className="abs status-pill" style={{ left: 16, top: 16, height: 32, padding: '0 14px', background: 'rgba(8,18,38,0.72)', border: '1px solid rgba(229,72,77,0.7)' }}>
        <i aria-hidden="true" />
        {arrived ? '굴뚝 도착' : '비행 중 · 자정 출발'}
      </div>

      <div className="abs glass col" style={{ left: 16, right: 16, bottom: 16, padding: 20, gap: 16 }}>
        <div className="col" style={{ gap: 8 }}>
          <div className="jua" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, color: 'rgba(246,242,234,0.86)' }}>
            <span>북극 우체국</span>
            <span>우리 집</span>
          </div>
          <div role="progressbar" aria-label="배달 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="rel" style={{ height: 12, borderRadius: 6, background: 'rgba(8,18,38,0.7)', border: '1px solid rgba(246,242,234,0.14)' }}>
            <div className="abs" style={{ left: 0, top: 0, bottom: 0, width: `${percent}%`, borderRadius: 6, background: '#E5484D' }} />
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

        {/* 도착하면 시점 고르기 자리에 "굴뚝 도착 보기"가 들어온다. */}
        {arrived ? (
          <Link to="/arrived" className="btn btn-primary" style={{ height: 52, boxShadow: 'none' }}>
            굴뚝 도착 보기
          </Link>
        ) : (
          <div role="group" aria-label="지구본 시점" className="seg" style={{ background: 'rgba(8,18,38,0.5)' }}>
            <button type="button" aria-pressed={follow} onClick={() => setFollow(true)}>
              썰매 따라가기
            </button>
            <button type="button" aria-pressed={!follow} onClick={() => setFollow(false)}>
              자유 시점
            </button>
          </div>
        )}
      </div>
    </Screen>
  )
}

// 06 북극 적재 중. 시안 design/source/Loading.dc.html
// 카운트다운은 서버 시계로 출발 시각(12월 25일 0시 KST)까지 센다.
//
// 위치를 아직 고르지 않았으면 위치 화면으로 먼저 보낸다. 지구본의 우리 집은 고른 위치에 그린다.
// 이 화면을 보고 있다가 출발 시각이 되면 비행 화면으로 넘어간다. 이미 출발했으면 비행 화면, 도착했으면 편지함으로 보낸다.
// 시안의 "출발 순간 미리 보기" 링크는 뺐다 (2026-12-14 결정).

import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { useServerNow } from '../api/useServerNow'
import Scene3D from '../components/scene3d/Scene3D'
import { PHASE_PATH, countdownText, phaseAt } from '../lib/delivery'
import Notice from './Notice'
import Screen from './Screen'
import { Envelope } from './ui'

export default function Loading() {
  const inbox = useLoad(api.inbox)
  const me = useLoad(api.me)
  const now = useServerNow(inbox.data?.schedule.clockOffset, 1000)

  const error = inbox.error ?? me.error
  if (error) return <Notice error={error} />
  const mailbox = me.data?.mailbox
  if (mailbox && (mailbox.homeLat === null || mailbox.homeLon === null)) return <Navigate to="/location" replace />
  const schedule = inbox.data?.schedule
  const phase = schedule ? phaseAt(schedule, now) : 'loading'
  if (phase !== 'loading') return <Navigate to={PHASE_PATH[phase]} replace />

  const count = inbox.data?.count ?? 0
  // 시안 값: 봉투는 1~7개까지만 그린다.
  const envelopes = Math.min(7, count)

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 0 }}>
          {mailbox && <Scene3D scene="globe" mode="loading" homeLat={mailbox.homeLat ?? undefined} homeLon={mailbox.homeLon ?? undefined} width={390} height={506} />}
        </div>
      }
    >
      <div className="abs card col" style={{ left: 16, right: 16, bottom: 16, padding: 20, gap: 12, background: 'rgba(19,48,107,0.55)' }}>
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
            {schedule ? countdownText(now, schedule.departAt) : ''}
          </span>
          <span className="small">12월 25일 0시 정각에 썰매가 출발해요</span>
        </div>
      </div>
    </Screen>
  )
}

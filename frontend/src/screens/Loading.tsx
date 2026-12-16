// 06 북극 적재 중. 시안 design/source/Loading.dc.html
// 카운트다운은 서버 시계로 출발 시각(12월 25일 0시 KST)까지 센다.
//
// 위치를 아직 고르지 않았으면 위치 화면으로 먼저 보낸다. 지구본의 우리 집은 고른 위치에 그린다.
// 이 화면을 보고 있다가 출발 시각이 되면 비행 화면으로 넘어간다. 이미 출발했으면 비행 화면, 도착했으면 편지함으로 보낸다.
// "출발 순간 미리 보기"는 25초짜리 가짜 비행(/flight/preview)을 보여준다. 2026-12-14에 뺐다가 2026-12-16에 다시 넣었다.
// 봉투는 5개까지만 그리고 넘는 만큼은 "+N통"으로 줄인다 (100통부터는 자리가 모자라 4개). 시안의 Loading10이 그 상태다.
// 지구본의 썰매는 받은 편지 수만큼 짐이 커지고, 우체국에서 편지가 날아와 실린다.
// 왼쪽 위의 "링크 공유"는 편지함 링크를 다시 공유할 수 있는 생성 완료 화면으로 간다.

import { Link, Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { useServerNow } from '../api/useServerNow'
import Scene3D from '../components/scene3d/Scene3D'
import { PHASE_PATH, countdownText, phaseAt } from '../lib/delivery'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Envelope, Icon } from './ui'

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
  const envelopes = count > 5 ? (count > 99 ? 4 : 5) : count
  const more = count - envelopes

  return (
    <Screen
      snow={45}
      back={
        <div className="abs" style={{ left: 0, top: 0 }}>
          {/* 편지 수가 바뀌면 장면을 새로 만들므로 편지 수를 받은 뒤에 그린다. */}
          {mailbox && inbox.data && (
            <Scene3D scene="globe" mode="loading" letters={count} zoom={1.36} tilt={42} zoomTop={10} homeLat={mailbox.homeLat ?? undefined} homeLon={mailbox.homeLon ?? undefined} width={390} height={760} />
          )}
        </div>
      }
    >
      <Link to="/created" className="abs jua share-pill" style={{ left: 12, top: 10 }}>
        <Icon size={22} d={ICON.back} />
        링크 공유
      </Link>

      <div className="abs glass col" style={{ left: 16, right: 16, bottom: 16, padding: '20px 20px 8px', gap: 12 }}>
        <div className="col" style={{ gap: 8 }}>
          <span className="status-pill" style={{ alignSelf: 'flex-start', height: 28, padding: '0 12px', borderRadius: 14, background: 'rgba(229,72,77,0.2)', border: '1px solid rgba(229,72,77,0.6)' }}>
            <i aria-hidden="true" />
            북극 적재 중
          </span>
          <h1 style={{ fontSize: 21, lineHeight: 1.3 }}>북극 우체국에서 편지를 싣는 중</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {Array.from({ length: envelopes }, (_, i) => (
            <Envelope key={i} />
          ))}
          {more > 0 && (
            <span className="more-pill" style={{ height: 28, padding: '0 10px', fontSize: 14 }}>
              +{more}통
            </span>
          )}
          <span className="jua" style={{ marginLeft: more > 0 ? 'auto' : 6, fontSize: 16, whiteSpace: 'nowrap' }}>
            {more > 0 ? '총 ' : ''}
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

        <Link to="/flight/preview" className="text-link">
          출발 순간 미리 보기
          <Icon size={18} d={ICON.next} />
        </Link>
      </div>
    </Screen>
  )
}

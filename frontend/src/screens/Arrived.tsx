// 08 굴뚝 도착. 시안 design/source/Arrived.dc.html
//
// ⚠ "12월 25일 0시 5분"은 시안의 가짜 값이다. 도착 시각은 정해지지 않았다 (docs/03-open-questions.md 9번).

import { Link } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Envelope, Icon } from './ui'

export default function Arrived() {
  const inbox = useLoad(api.inbox)
  if (inbox.error) return <Notice error={inbox.error} />
  const count = inbox.data?.count ?? 0
  // 배달 전에 미리 보기로 들어오면 목록이 비어 있어 편지함(→ 적재 중)으로 간다.
  const first = inbox.data?.letters[0]

  return (
    <Screen
      snow={60}
      back={
        <>
          <div aria-hidden="true" className="abs" style={{ left: -60, top: 60, width: 510, height: 420, background: 'radial-gradient(closest-side, rgba(245,196,81,0.16), rgba(245,196,81,0))' }} />
          <div className="abs" style={{ left: 0, top: 28 }}>
            <Scene3D scene="arrival" width={390} height={460} />
          </div>
        </>
      }
    >
      <div className="abs col" style={{ left: 24, right: 24, top: 496, alignItems: 'center', gap: 20, textAlign: 'center' }}>
        <div className="col" style={{ gap: 4 }}>
          <p className="jua" style={{ margin: 0, fontSize: 15, letterSpacing: '0.1em', color: 'rgba(246,242,234,0.86)' }}>
            12월 25일 0시 5분
          </p>
          <h1 className="gold" style={{ fontSize: 44, lineHeight: 1.15 }}>
            굴뚝 도착!
          </h1>
          <p className="jua" style={{ margin: 0, fontSize: 21, lineHeight: 1.4 }}>
            편지 <span className="gold">{count}통</span>이 도착했어요
          </p>
        </div>

        <div aria-hidden="true" style={{ display: 'flex', gap: 10 }}>
          {Array.from({ length: Math.min(5, count) }, (_, i) => (
            <Envelope key={i} width={44} />
          ))}
        </div>

        <div className="col" style={{ alignSelf: 'stretch', gap: 6 }}>
          <Link to={first ? `/letters/${first.id}` : '/inbox'} className="btn btn-primary">
            <Icon d={['M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z', 'm3 10 9 6 9-6']} />
            편지 열기
          </Link>
          <Link to="/inbox" className="text-link">
            내 편지함에서 보기
            <Icon size={18} d={ICON.next} />
          </Link>
        </div>
      </div>
    </Screen>
  )
}

// 11 내 편지함. 시안 design/source/Inbox.dc.html
//
// 썰매가 도착하기 전에는 서버가 편지 목록을 주지 않는다. 그 전의 편지함 모습은 시안에 없어서
// 출발 전에는 "북극 적재 중", 날아오는 중에는 "비행 중" 화면으로 보낸다.
// 도착한 뒤 이 기기에서 처음 오면 굴뚝 도착 화면을 한 번 보여준다.
// 익명으로 보낸 편지는 추리 대상이 아니라 상태 표시가 없다.

import { useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api, type LetterSummary } from '../api/client'
import { useLoad } from '../api/useLoad'
import FogWindow from '../components/fog/FogWindow'
import { titleOf } from '../components/music/songs'
import { trackLoginDone } from '../lib/analytics'
import { arrivalSeen } from './arrivalSeen'
import { senderLabel } from './labels'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Icon, TopBar } from './ui'

const COUNT_WORDS = ['', '한', '두', '세']

function badge(l: LetterSummary) {
  const g = { status: l.guessStatus, tries: l.tries, lives: l.lives }
  if (g.status === 'none') return { label: '', style: {}, icon: null, note: '', to: `/letters/${l.id}` }
  if (g.status === 'revealed')
    return {
      label: '정체 공개',
      style: { background: '#F5C451', color: '#081226' },
      icon: <Icon size={14} sw={2.8} d={ICON.check} />,
      note: g.tries === 1 ? '한 번에 맞힘' : `${COUNT_WORDS[g.tries] ?? g.tries} 번 만에 맞힘`,
      to: `/letters/${l.id}/guess`,
    }
  if (g.status === 'secret')
    return {
      label: '영원히 비밀',
      style: { background: 'rgba(246,242,234,0.08)', border: '1px solid rgba(246,242,234,0.4)', color: 'rgba(246,242,234,0.88)' },
      icon: (
        <Icon size={14} sw={2.4} d="M8 11V7a4 4 0 0 1 8 0v4">
          <rect x="5" y="11" width="14" height="10" rx="2" />
        </Icon>
      ),
      note: '기회 소진',
      to: `/letters/${l.id}/guess`,
    }
  return {
    label: '추리 중',
    style: { background: 'rgba(245,196,81,0.14)', border: '1px solid rgba(245,196,81,0.55)', color: '#F5C451' },
    icon: (
      <Icon size={14} sw={2.4} d="m20 20-4-4">
        <circle cx="11" cy="11" r="7" />
      </Icon>
    ),
    note: `남은 기회 ${g.lives}번`,
    to: `/letters/${l.id}`,
  }
}

export default function Inbox() {
  const inbox = useLoad(api.inbox)
  // "이미 편지함이 있어요" 로그인은 끝나면 여기로 돌아온다 (lib/analytics.ts의 login).
  const loaded = inbox.data != null
  useEffect(() => {
    if (loaded) trackLoginDone()
  }, [loaded])
  if (inbox.error) return <Notice error={inbox.error} />
  if (!inbox.data) return <Screen snow={45}>{null}</Screen>
  if (!inbox.data.delivered) {
    const serverNow = Date.parse(inbox.data.now)
    return <Navigate to={serverNow < inbox.data.schedule.departAt ? '/loading' : '/flight'} replace />
  }
  if (!arrivalSeen(inbox.data.code)) return <Navigate to="/arrived" replace />
  const letters = inbox.data.letters
  const owner = inbox.data.nickname

  return (
    <Screen snow={45}>
      <TopBar
        title="산타 우편"
        right={
          <Link to="/created" aria-label="내 편지함 링크 공유" className="icon-btn" style={{ right: 8 }}>
            <Icon d={ICON.share} />
          </Link>
        }
      />

      <div className="rel col" style={{ padding: '8px 24px 24px', gap: 18 }}>
        <div className="col" style={{ gap: 4 }}>
          <h1 style={{ fontSize: 26, lineHeight: 1.3 }}>{owner}님의 편지함</h1>
          <p className="sub">
            크리스마스 자정에 편지 <span className="jua gold">{letters.length}통</span>이 도착했어요
          </p>
        </div>

        <ul className="col" style={{ margin: 0, padding: 0, listStyle: 'none', gap: 12 }}>
          {letters.map((l) => {
            const b = badge(l)
            return (
              <li key={l.id}>
                <Link to={b.to} className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14, color: '#F6F2EA' }}>
                  <div style={{ flex: 'none' }}>
                    <FogWindow mode="thumb" stage="fog" width={84} height={106} />
                  </div>
                  <span className="col" style={{ flex: 1, minWidth: 0, gap: 8 }}>
                    {b.label && (
                      <span className="jua" style={{ alignSelf: 'flex-start', height: 28, padding: '0 10px', borderRadius: 14, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6, ...b.style }}>
                        {b.icon}
                        {b.label}
                      </span>
                    )}
                    <span className="jua" style={{ fontSize: 18, lineHeight: 1.3 }}>
                      {senderLabel(l)}
                    </span>
                    <span style={{ fontSize: 14, lineHeight: 1.4, color: 'rgba(246,242,234,0.8)' }}>
                      {titleOf(l.song)}
                      {b.note && ` · ${b.note}`}
                    </span>
                  </span>
                  <Icon size={20} color="rgba(246,242,234,0.7)" d={ICON.next} />
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="notice" style={{ padding: 16, gap: 12 }}>
          <div className="col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <span className="jua gold" style={{ fontSize: 16 }}>
              편지를 더 받고 싶다면
            </span>
            <span className="small">내 편지함 링크를 친구에게 보내요</span>
          </div>
          <Link to="/created" className="btn btn-secondary" style={{ flex: 'none', width: 'auto', height: 44, padding: '0 16px', borderRadius: 14, fontSize: 15 }}>
            링크 공유
          </Link>
        </div>
      </div>
    </Screen>
  )
}

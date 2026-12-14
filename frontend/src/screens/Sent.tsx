// 04 보내기 완료 (접수증). 시안 design/source/Sent.dc.html (SentHasInbox는 같은 화면의 상태)
// 카카오로 로그인했고 내 편지함이 이미 있는 사람에게는 "나도 편지함 만들기" 대신 "내 편지함 가기"를 보여준다.
// 로그인 여부를 아직 모를 때(불러오는 중·실패)는 게스트로 보고 "나도 편지함 만들기"를 보여준다.

import { Link, useParams } from 'react-router-dom'
import FogWindow from '../components/fog/FogWindow'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { titleOf } from '../components/music/songs'
import Notice from './Notice'
import { kstDateText } from '../lib/delivery'
import Screen from './Screen'
import { ICON } from './icons'
import { Icon } from './ui'

const INK = '#4A5368'
const STAMP = '#B3262C'

const STEP_ICONS = {
  load: ['M3 8l9-5 9 5v8l-9 5-9-5z', 'M3 8l9 5 9-5', 'M12 13v8'],
  sleigh: ['M4 6c0 5 2 8 6 8h6a3 3 0 0 0 3-3V8', 'M3 19h13a4 4 0 0 0 4-4', 'M8 14v5M15 14v5'],
  home: ['m3 11 9-7 9 7', 'M5 10v10h14V10', 'M15 6.3V3h3v5.6', 'M10 20v-5h4v5'],
}

function Step({ label, state, d, sw }: { label: string; state: 'done' | 'now' | 'todo'; d: string | string[]; sw?: number }) {
  const circle =
    state === 'done'
      ? { background: '#F5C451', color: '#081226' }
      : state === 'now'
        ? { background: '#E5484D', color: '#FFFFFF', boxShadow: '0 0 0 5px rgba(229,72,77,0.28), 0 0 18px rgba(229,72,77,0.6)' }
        : { background: '#0E2250', border: '1.5px solid rgba(246,242,234,0.35)', color: 'rgba(246,242,234,0.78)' }
  const color = state === 'done' ? '#F5C451' : state === 'now' ? '#F6F2EA' : 'rgba(246,242,234,0.78)'
  return (
    <li aria-current={state === 'now' ? 'step' : undefined} className="rel col" style={{ alignItems: 'center', gap: 8 }}>
      <span style={{ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', ...circle }}>
        <Icon d={d} sw={sw} />
      </span>
      <span className="jua" style={{ fontSize: 14, color }}>
        {label}
      </span>
    </li>
  )
}

export default function Sent() {
  const { receiptId = '' } = useParams()
  const receipt = useLoad(() => api.receipt(receiptId), receiptId)
  const me = useLoad(api.me)
  const hasInbox = Boolean(me.data?.mailbox)
  if (receipt.error) return <Notice error={receipt.error} />
  const letter = receipt.data
  if (!letter) return <Screen snow={50}>{null}</Screen>

  const rows: [string, string, string?][] = [
    ['받는 사람', letter.to],
    ['보낸 사람', letter.senderName ?? '익명의 산타'],
    ['오르골', titleOf(letter.music.song)],
    ['힌트', `${letter.hintCount}개 동봉`],
    ['배달 예정', '12월 25일 0시', STAMP],
  ]

  return (
    <Screen snow={50}>
      <div className="rel col" style={{ padding: '36px 24px 24px', gap: 18 }}>
        <div className="col" style={{ gap: 6, textAlign: 'center' }}>
          <p className="jua gold" style={{ margin: 0, fontSize: 15, letterSpacing: '0.14em' }}>
            접수 완료
          </p>
          <h1 style={{ fontSize: 26, lineHeight: 1.3 }}>
            편지가 북극 우체국에
            <br />잘 도착했어요
          </h1>
        </div>

        <div className="rel col" style={{ padding: 18, borderRadius: 20, background: '#F6F2EA', color: '#081226', gap: 14, boxShadow: '0 14px 30px rgba(0,0,0,0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <span className="jua" style={{ fontSize: 18 }}>
              북극 우체국 접수증
            </span>
            <span style={{ fontSize: 13, color: INK }}>No. {letter.number}</span>
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ flex: 'none' }}>
              <FogWindow mode="thumb" stage="done" strokes={letter.strokes} width={112} height={142} />
            </div>
            <dl style={{ margin: 0, flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', rowGap: 9, fontSize: 14, lineHeight: 1.4 }}>
              {rows.map(([k, v, color]) => (
                <div key={k} style={{ display: 'contents' }}>
                  <dt style={{ color: INK }}>{k}</dt>
                  <dd className="jua" style={{ margin: 0, color }}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div aria-hidden="true" style={{ height: 0, borderTop: '2px dashed rgba(8,18,38,0.22)' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, color: INK }}>
            <span>내가 쓴 창문 편지 1통</span>
            <span>{kstDateText(Date.parse(letter.sentAt))} 접수</span>
          </div>
          <svg role="img" aria-label="북극 우체국 소인" width="60" height="60" viewBox="0 0 78 78" fill="none" stroke={STAMP} strokeWidth="2" strokeLinejoin="round" style={{ position: 'absolute', right: 10, top: 106, transform: 'rotate(-14deg)', opacity: 0.8 }}>
            <circle cx="39" cy="39" r="35" strokeWidth="2.5" />
            <circle cx="39" cy="39" r="27" strokeWidth="1.2" strokeDasharray="2 3" />
            <path d="M22 44 L39 26 L56 44 Z" />
            <path d="M27 44 V54 H51 V44" />
            <path d="M36 54 V47 H42 V54" />
            <path d="M14 30 Q8 39 14 48 M64 30 Q70 39 64 48" strokeLinecap="round" />
          </svg>
        </div>

        <div className="card col" style={{ padding: '18px 14px', gap: 14 }}>
          <span className="jua" style={{ padding: '0 4px', fontSize: 17 }}>
            배송 단계
          </span>
          <ol className="rel" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            <li aria-hidden="true" className="abs" style={{ left: '12.5%', right: '12.5%', top: 21, height: 2, background: 'rgba(246,242,234,0.22)' }} />
            <li aria-hidden="true" className="abs" style={{ left: '12.5%', width: '25%', top: 21, height: 2, background: '#F5C451' }} />
            <Step label="접수" state="done" d={ICON.check} sw={2.4} />
            <Step label="북극 적재" state="now" d={STEP_ICONS.load} />
            <Step label="썰매 출발" state="todo" d={STEP_ICONS.sleigh} />
            <Step label="굴뚝 도착" state="todo" d={STEP_ICONS.home} />
          </ol>
          <p className="small" style={{ padding: '0 4px' }}>
            지금은 <span className="jua gold">북극 적재</span> 단계예요. 12월 25일 자정에 썰매가 출발해요.
          </p>
        </div>

        <div className="col" style={{ gap: 10 }}>
          {hasInbox ? (
            <Link to="/inbox" className="btn btn-primary">
              내 편지함 가기
            </Link>
          ) : (
            <Link to="/" className="btn btn-primary">
              나도 편지함 만들기
            </Link>
          )}
          <Link to={`/to/${letter.toCode}`} className="btn btn-secondary">
            편지 한 통 더 쓰기
          </Link>
        </div>
      </div>
    </Screen>
  )
}

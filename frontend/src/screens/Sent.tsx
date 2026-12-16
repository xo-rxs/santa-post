// 04 보내기 완료 (접수증). 시안 design/source/Sent.dc.html (SentHasInbox는 같은 화면의 상태)
// 카카오로 로그인했고 내 편지함이 이미 있는 사람에게는 "나도 편지함 만들기" 대신 "내 편지함 가기"를 보여준다.
// 로그인 여부를 아직 모를 때(불러오는 중·실패)는 게스트로 보고 "나도 편지함 만들기"를 보여준다.
//
// 보내기를 누르고 막 넘어왔을 때는 "편지를 보냈어요" 확인 팝업이 한 번 떴다가 사라진다 (시안의 confirm="play").
// 접수증을 다시 열거나 새로 고치거나 뒤로 가기로 돌아오면 뜨지 않는다.
// 개발 서버에서는 주소에 ?confirm을 붙이면 팝업이 뜨고, ?confirm=loop이면 계속 반복한다 (시안의 SentConfirm).

import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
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

type Confirm = 'play' | 'loop' | 'off'

/** state: 편지 쓰기 화면이 보내고 넘어올 때 주는 표시 `{ sent: true }` */
function confirmOf(state: unknown, search: string): Confirm {
  const q = new URLSearchParams(search)
  if (import.meta.env.DEV && q.has('confirm')) return q.get('confirm') === 'loop' ? 'loop' : 'play'
  return (state as { sent?: boolean } | null)?.sent ? 'play' : 'off'
}

/** 불꽃 여섯 개: [돌린 각도, 반지름, 색] */
const SPARKS: [number, number, string][] = [
  [20, 3.2, '#F5C451'],
  [80, 2.4, '#F6F2EA'],
  [140, 3.2, '#F5C451'],
  [200, 2.4, '#F6F2EA'],
  [260, 3.2, '#F5C451'],
  [320, 2.4, '#F6F2EA'],
]

const FILL_BOX = { transformBox: 'fill-box', transformOrigin: 'center' } as const

/** 보냄 확인 팝업. 고리가 그려지고 빨간 원이 튀어나온 뒤 체크가 그려지고, 불꽃이 퍼졌다가 사라진다. */
function SentConfirm({ loop }: { loop: boolean }) {
  // 단계: 0 시작 전, 1 그려지는 중, 2 다 그려짐, 3 사라지는 중, 4 없음
  const [ph, setPh] = useState(0)
  const [reduce] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

  useEffect(() => {
    let raf = 0
    const timers: number[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    const play = () => {
      // 시작 상태를 한 프레임 그린 뒤에 전환을 건다
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => setPh((p) => (p === 0 ? 1 : p)))
      })
      at(1150, () => setPh(2))
      if (loop) {
        at(3200, () => {
          setPh(0)
          play()
        })
      } else {
        at(1900, () => setPh(3))
        at(2300, () => setPh(4))
      }
    }
    play()
    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
    }
  }, [loop])

  if (ph >= 4) return null
  const on = ph >= 1
  const T = (s: string) => (ph === 0 || reduce ? 'none' : s)
  const spark = {
    ...FILL_BOX,
    transform: on ? 'translateY(-34px) scale(1)' : 'translateY(28px) scale(0.3)',
    opacity: ph === 1 ? 1 : 0,
    transition: ph >= 2 ? T('opacity 0.4s ease') : T('transform 0.6s cubic-bezier(0.2, 0.8, 0.3, 1) 0.5s, opacity 0.15s ease 0.5s'),
  }

  return (
    <div
      className="abs"
      style={{
        inset: 0,
        background: 'rgba(8,18,38,0.84)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        opacity: ph >= 3 ? 0 : 1,
        transition: ph >= 3 ? 'opacity 0.35s ease' : 'none',
        pointerEvents: ph >= 3 ? 'none' : 'auto',
      }}
    >
      {/* 프레임이 화면보다 길어도 카드는 지금 보이는 화면의 가운데에 둔다 */}
      <div style={{ height: 'var(--view-h)', maxHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          role="status"
          className="col"
          style={{
            width: 270,
            padding: '34px 24px 28px',
            borderRadius: 20,
            background: 'rgba(19,48,107,0.94)',
            border: '1px solid rgba(246,242,234,0.2)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
            alignItems: 'center',
            gap: 20,
            textAlign: 'center',
            opacity: on ? 1 : 0,
            transform: on ? 'scale(1)' : 'scale(0.9)',
            transition: T('opacity 0.25s ease, transform 0.3s cubic-bezier(0.2, 1.3, 0.4, 1)'),
          }}
        >
          <svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120" style={{ display: 'block', overflow: 'visible' }}>
            {SPARKS.map(([deg, r, fill]) => (
              <g key={deg} transform={`rotate(${deg} 60 60)`}>
                <circle cx="60" cy="16" r={r} fill={fill} style={spark} />
              </g>
            ))}
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#F5C451"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="340"
              transform="rotate(-90 60 60)"
              style={{ strokeDashoffset: on ? 0 : 340, transition: T('stroke-dashoffset 0.55s ease-out 0.15s') }}
            />
            <circle cx="60" cy="60" r="44" fill="#E5484D" style={{ ...FILL_BOX, transform: on ? 'scale(1)' : 'scale(0.3)', transition: T('transform 0.45s cubic-bezier(0.2, 1.5, 0.4, 1) 0.1s') }} />
            <path
              d="M41 62 L54 75 L80 47"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="58"
              style={{ strokeDashoffset: on ? 0 : 58, transition: T('stroke-dashoffset 0.3s ease-out 0.5s') }}
            />
          </svg>
          <div className="col" style={{ gap: 6, opacity: on ? 1 : 0, transform: on ? 'translateY(0)' : 'translateY(8px)', transition: T('opacity 0.3s ease 0.55s, transform 0.3s ease 0.55s') }}>
            <span className="jua" style={{ fontSize: 24, lineHeight: 1.3 }}>
              편지를 보냈어요
            </span>
            <span style={{ fontSize: 15, lineHeight: 1.5, color: 'rgba(246,242,234,0.86)' }}>북극 우체국에 잘 접수됐어요</span>
          </div>
        </div>
      </div>
    </div>
  )
}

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

  const location = useLocation()
  const navigate = useNavigate()
  const [confirm] = useState(() => confirmOf(location.state, location.search))
  // 보내고 넘어왔다는 표시는 한 번 쓰고 지운다. 남겨 두면 새로 고침·뒤로 가기에도 팝업이 다시 뜬다.
  useEffect(() => {
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location, navigate])
  // 접수증을 불러오는 동안에도 바로 띄운다
  const popup = confirm !== 'off' && <SentConfirm loop={confirm === 'loop'} />

  if (receipt.error) return <Notice error={receipt.error} />
  const letter = receipt.data
  if (!letter) return <Screen snow={50} overlay={popup}>{null}</Screen>

  const rows: [string, string, string?][] = [
    ['받는 사람', letter.to],
    ['보낸 사람', letter.senderName ?? '익명의 산타'],
    ['오르골', titleOf(letter.music.song)],
    ['힌트', `${letter.hintCount}개 동봉`],
    ['배달 예정', '12월 25일 0시', STAMP],
  ]

  return (
    <Screen snow={50} overlay={popup}>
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

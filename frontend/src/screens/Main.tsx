// 01 랜딩. 시안 design/source/Main.dc.html

import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PRIVACY_LINKED } from '../lib/privacy'
import Scene3D from '../components/scene3d/Scene3D'
import { savePendingNickname } from './pendingNickname'
import Screen from './Screen'
import { Icon } from './ui'

export default function Main() {
  const navigate = useNavigate()
  const [nick, setNick] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    // 시안에는 이름을 비웠을 때의 안내가 없다. 일단 입력칸으로 돌려보내기만 한다.
    if (!nick.trim()) {
      input.current?.focus()
      return
    }
    savePendingNickname(nick)
    navigate('/login')
  }

  return (
    <Screen
      snow={70}
      back={
        <>
          <div className="abs" style={{ left: 0, bottom: 0 }}>
            <Scene3D scene="village" width={390} height={300} />
          </div>
          <div className="abs" style={{ left: 0, top: 16 }}>
            <Scene3D scene="sleigh" moon width={390} height={290} />
          </div>
        </>
      }
    >
      <div className="abs col" style={{ left: 24, right: 24, top: 302, alignItems: 'center', gap: 12, textAlign: 'center', pointerEvents: 'none' }}>
        <p className="jua gold" style={{ margin: 0, fontSize: 15, letterSpacing: '0.18em' }}>
          북극 우체국 익명 편지
        </p>
        <h1 style={{ fontSize: 60, lineHeight: 1.05 }}>산타 우편</h1>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: 'rgba(246,242,234,0.86)' }}>
          김 서린 창문에 손가락으로 쓴 편지를
          <br />
          크리스마스 자정, 산타 썰매가 배달해요
        </p>
      </div>

      <div className="abs col" style={{ left: 24, right: 24, top: 480, gap: 12 }}>
        <form onSubmit={submit} className="card col" style={{ padding: 20, gap: 12 }}>
          <label htmlFor="nick" className="jua" style={{ fontSize: 17 }}>
            내 이름
          </label>
          <input ref={input} id="nick" className="input" type="text" maxLength={12} placeholder="예: 겨울감자" value={nick} onChange={(e) => setNick(e.target.value)} />
          <button type="submit" className="btn btn-primary">
            <Icon d="m3 7 9 6 9-6">
              <rect x="3" y="5" width="18" height="14" rx="2" />
            </Icon>
            내 편지함 만들기
          </button>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, textAlign: 'center', color: 'rgba(246,242,234,0.78)' }}>링크를 받은 친구가 익명이나 이름으로 편지를 보내요</p>
          {/* ⚠ 시안에 없는 링크. 처리방침 문의처가 정해지면 나온다 (lib/privacy.ts). */}
          {PRIVACY_LINKED && (
            <Link to="/privacy" className="privacy-link" style={{ margin: '-8px 0 -12px' }}>
              개인정보 처리방침
            </Link>
          )}
        </form>
        {/* 뒤의 마을 장면 위에 놓여서 다른 보조 버튼보다 바탕이 짙다. */}
        <Link to="/login/return" className="btn btn-secondary" style={{ background: 'rgba(8,18,38,0.78)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
          <Icon size={20} d={['M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4', 'M4 12h11', 'm11 8 4 4-4 4']} />
          이미 편지함이 있어요 · 로그인
        </Link>
      </div>
    </Screen>
  )
}

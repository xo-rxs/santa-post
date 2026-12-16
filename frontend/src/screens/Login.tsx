// 01-1 카카오 로그인 · 편지함 만들 때 (`/login`). 시안 design/source/Login.dc.html
// 01-2 카카오 로그인 · 이미 편지함 있는 사람 (`/login/return`, returning). 시안 design/source/LoginReturn.dc.html
//
// 만들 때는 랜딩에서 적은 이름을 들고 로그인해 생성 완료 화면으로 간다.
// 이미 있는 사람은 이름 없이 로그인해 내 편지함으로 간다 (서버는 이름 없이 온 로그인으로는 편지함을 만들지 않는다).
// 이 기기에 로그인이 남아 있으면 카카오를 거치지 않고 바로 편지함으로 보낸다.
//
// 서버에 카카오 키가 있으면 카카오 로그인으로 보내고, 없는 로컬 개발 서버에서는 개발용 로그인을 쓴다.
// 로그인 버튼은 카카오가 배포하는 공식 이미지다 (src/assets/kakao). 비율·색·문구를 바꾸지 않는다.
// 안내 문구와 실패 문구는 2026-12-14에 지금 것으로 확정했다 (실패 문구는 시안에 없던 것).
//
// ⚠ 시안에 없어 임시로 둔 것
// - 이미 있는 사람 로그인을 했는데 그 카카오 계정에 편지함이 없을 때의 문구 (NO_MAILBOX).

import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import kakaoLoginImage from '../assets/kakao/kakao_login_kr_large.svg'
import Scene3D from '../components/scene3d/Scene3D'
import { PRIVACY_LINKED } from '../lib/privacy'
import Screen from './Screen'
import { trackLoginStart } from '../lib/analytics'
import { pendingNickname } from './pendingNickname'
import { Icon, TopBar } from './ui'

const FAILED = '카카오 로그인에 실패했어요. 다시 시도해 주세요'
const NO_MAILBOX = '이 카카오 계정으로 만든 편지함이 없어요'

export default function Login({ returning = false }: { returning?: boolean }) {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const nickname = pendingNickname()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() => {
    const code = search.get('error')
    return code === null ? '' : returning && code === 'no-mailbox' ? NO_MAILBOX : FAILED
  })

  if (!returning && !nickname) return <Navigate to="/" replace />

  const login = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const me = await api.me()
      if (returning && me.mailbox) {
        navigate('/inbox')
        return
      }
      if (me.kakaoLogin) {
        trackLoginStart()
        window.location.assign(api.kakaoStartUrl(returning ? undefined : nickname))
        return
      }
      if (!me.devLogin) throw new ApiError(503, 'KAKAO_NOT_CONFIGURED', '카카오 로그인이 아직 준비되지 않았어요')
      trackLoginStart()
      await api.devLogin(returning ? undefined : nickname)
      navigate(returning ? '/inbox' : '/created')
    } catch (e) {
      // 개발용 로그인은 편지함이 없는 계정이면 "이름을 먼저 정해주세요"로 거절한다.
      const noMailbox = returning && e instanceof ApiError && e.code === 'NICKNAME_REQUIRED'
      setError(noMailbox ? NO_MAILBOX : e instanceof ApiError ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <Screen
      snow={50}
      back={
        <div className="abs" style={{ left: 0, top: 48 }}>
          <Scene3D scene="postoffice" width={390} height={320} />
        </div>
      }
    >
      <TopBar title="산타 우편" back={{ to: '/', label: '뒤로' }} />

      <div className="abs col" style={{ left: 24, right: 24, top: 376, gap: 22 }}>
        <div className="col" style={{ gap: 8, textAlign: 'center' }}>
          <h1 style={{ fontSize: 26, lineHeight: 1.3 }}>
            {returning ? '카카오로 로그인하면' : '편지함을 만들려면'}
            <br />
            {returning ? '내 편지함이 열려요' : '카카오 로그인이 필요해요'}
          </h1>
          <p className="sub">{returning ? '편지함을 만들 때 쓴 카카오 계정으로 로그인해 주세요' : '로그인하면 내 편지함을 언제든 다시 열 수 있어요'}</p>
        </div>

        <div className="col" style={{ gap: returning ? 6 : 12 }}>
          {!returning && (
            <div className="card" style={{ height: 52, padding: '0 16px', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 14, color: 'rgba(246,242,234,0.84)' }}>만들 편지함</span>
              <span className="jua" style={{ fontSize: 16 }}>
                {nickname}님의 편지함
              </span>
            </div>
          )}
          <button type="button" className="kakao-login" onClick={login} disabled={busy}>
            <img src={kakaoLoginImage} alt="카카오 로그인" width={336} height={46} />
          </button>
          {error && (
            <p role="alert" className="form-error" style={returning ? { marginTop: 6 } : undefined}>
              {error}
            </p>
          )}
          {returning && (
            <p className="sub" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              아직 편지함이 없나요?
              <Link to="/" className="text-link" style={{ display: 'inline-flex', padding: '0 8px' }}>
                편지함 만들기
              </Link>
            </p>
          )}
          {/* ⚠ 시안에 없는 링크. 처리방침 문의처가 정해지면 나온다 (lib/privacy.ts). */}
          {PRIVACY_LINKED && (
            <Link to="/privacy" className="privacy-link" style={{ marginTop: -8 }}>
              개인정보 처리방침
            </Link>
          )}
        </div>
      </div>

      <div className="abs notice" style={{ left: 24, right: 24, bottom: 24, padding: 16 }}>
        <div className="notice-icon">
          <Icon d={['M4 20l1-4L16 5l3 3L8 19l-4 1Z', 'M14 7l3 3']} />
        </div>
        <div className="col" style={{ gap: 4 }}>
          <span className="notice-title">편지 쓰기는 로그인 없이도 돼요</span>
          <span className="small">편지함 링크를 받은 친구는 게스트로 바로 쓸 수 있어요</span>
        </div>
      </div>
    </Screen>
  )
}

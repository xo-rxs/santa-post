// 01-1 카카오 로그인. 시안 design/source/Login.dc.html
//
// 서버에 카카오 키가 있으면 카카오 로그인으로 보내고, 없는 로컬 개발 서버에서는 개발용 로그인을 쓴다.
// 로그인 버튼은 카카오가 배포하는 공식 이미지다 (src/assets/kakao). 비율·색·문구를 바꾸지 않는다.
// ⚠ 안내 문구는 임시다 (docs/03-open-questions.md 15번). 실패 문구는 시안에 없어 임시로 넣었다.

import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import kakaoLoginImage from '../assets/kakao/kakao_login_kr_large.svg'
import Scene3D from '../components/scene3d/Scene3D'
import Screen from './Screen'
import { pendingNickname } from './pendingNickname'
import { Icon, TopBar } from './ui'

export default function Login() {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const nickname = pendingNickname()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(search.has('error') ? '카카오 로그인에 실패했어요. 다시 시도해 주세요' : '')

  if (!nickname) return <Navigate to="/" replace />

  const login = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const me = await api.me()
      if (me.kakaoLogin) {
        window.location.assign(api.kakaoStartUrl(nickname))
        return
      }
      if (!me.devLogin) throw new ApiError(503, 'KAKAO_NOT_CONFIGURED', '카카오 로그인이 아직 준비되지 않았어요')
      await api.devLogin(nickname)
      navigate('/created')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e))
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
            편지함을 만들려면
            <br />
            카카오 로그인이 필요해요
          </h1>
          <p className="sub">로그인하면 내 편지함을 언제든 다시 열 수 있어요</p>
        </div>

        <div className="col" style={{ gap: 12 }}>
          <div className="card" style={{ height: 52, padding: '0 16px', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: 14, color: 'rgba(246,242,234,0.84)' }}>만들 편지함</span>
            <span className="jua" style={{ fontSize: 16 }}>
              {nickname}님의 편지함
            </span>
          </div>
          <button type="button" className="kakao-login" onClick={login} disabled={busy}>
            <img src={kakaoLoginImage} alt="카카오 로그인" width={336} height={46} />
          </button>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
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

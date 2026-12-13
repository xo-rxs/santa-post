// 01-1 카카오 로그인. 시안 design/source/Login.dc.html
//
// ⚠ 아직 진짜 로그인이 아니다. 버튼을 누르면 바로 다음 화면으로 넘어간다 (서버의 카카오 로그인이 생기면 연결).
// ⚠ 노란 버튼은 자리 표시다. 출시 전에 카카오가 배포하는 공식 로그인 버튼 이미지로 바꿔야 한다.
// ⚠ 안내 문구는 임시다 (docs/03-open-questions.md 15번).

import { useNavigate } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import { getOwner } from '../data/demoStore'
import Screen from './Screen'
import { Icon, TopBar } from './ui'

export default function Login() {
  const navigate = useNavigate()
  const owner = getOwner()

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
              {owner}님의 편지함
            </span>
          </div>
          <button type="button" className="kakao-placeholder" onClick={() => navigate('/created')}>
            카카오 로그인
          </button>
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

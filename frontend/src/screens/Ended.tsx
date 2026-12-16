// 서비스 종료 화면. 2027-02-01 0시(KST)부터 어느 주소로 오든 이 화면만 나온다 (lib/serviceEnd.ts).
//
// ⚠ 시안에 없는 화면이라 기존 부품과 스타일만으로 만들었다. 문구도 임시다.

import Scene3D from '../components/scene3d/Scene3D'
import Screen from './Screen'

export default function Ended() {
  return (
    <Screen
      snow={50}
      back={
        <div className="abs" style={{ left: 0, top: 96 }}>
          <Scene3D scene="postoffice" width={390} height={320} />
        </div>
      }
    >
      <div className="abs col" style={{ left: 24, right: 24, top: 440, gap: 12, textAlign: 'center' }}>
        <p className="jua gold" style={{ margin: 0, fontSize: 15, letterSpacing: '0.18em' }}>
          북극 우체국
        </p>
        <h1 style={{ fontSize: 30, lineHeight: 1.3 }}>산타 우편은 문을 닫았어요</h1>
        <p className="sub">
          2027년 1월 31일까지 운영했어요.
          <br />
          편지함과 받은 편지는 이제 열 수 없어요.
        </p>
        <p className="sub">함께해 주셔서 고마워요</p>
      </div>
    </Screen>
  )
}

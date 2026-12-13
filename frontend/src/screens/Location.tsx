// 05 위치 요청. 시안 design/source/Location.dc.html
//
// ⚠ 위치를 어떻게 받고 어디에 쓸지는 정해지지 않았다 (docs/03-open-questions.md 12번).
//   시안처럼 두 버튼 모두 다음 화면으로 넘어가기만 한다. 기기 위치를 묻지 않고, 고른 도시도 아직 어디에도 쓰지 않는다.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import Screen from './Screen'
import { Icon } from './ui'

const CITIES = ['서울', '대전', '부산', '인천', '대구', '광주', '울산', '제주']

export default function Location() {
  const [city, setCity] = useState('서울')

  return (
    <Screen
      snow={50}
      back={
        <div className="abs" style={{ left: 0, top: 8 }}>
          <Scene3D scene="globe" mode="loading" width={390} height={316} />
        </div>
      }
    >
      <div className="abs col" style={{ left: 24, right: 24, top: 338, gap: 18 }}>
        <div className="col" style={{ gap: 6, textAlign: 'center' }}>
          <h1 style={{ fontSize: 26, lineHeight: 1.3 }}>편지가 도착할 곳은 어디예요?</h1>
          <p className="sub">산타 썰매가 날아올 곳을 알려주세요</p>
        </div>

        <Link to="/loading" className="btn btn-primary">
          <Icon d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z">
            <circle cx="12" cy="9.5" r="2.5" />
          </Icon>
          내 위치로 받기
        </Link>

        <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: 'rgba(246,242,234,0.78)' }}>
          <span style={{ flex: 1, height: 1, background: 'rgba(246,242,234,0.2)' }} />
          또는 도시 고르기
          <span style={{ flex: 1, height: 1, background: 'rgba(246,242,234,0.2)' }} />
        </div>

        <div role="group" aria-label="도시 고르기" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
          {CITIES.map((name) => {
            const on = city === name
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setCity(on ? '' : name)}
                className="jua"
                style={{
                  height: 44,
                  borderRadius: 22,
                  border: on ? '1.5px solid #F5C451' : '1.5px solid rgba(246,242,234,0.5)',
                  background: on ? '#F5C451' : 'rgba(246,242,234,0.06)',
                  color: on ? '#081226' : '#F6F2EA',
                  fontSize: 16,
                  cursor: 'pointer',
                }}
              >
                {name}
              </button>
            )
          })}
        </div>

        {city && (
          <Link to="/loading" className="btn btn-secondary">
            {city}에서 받기
          </Link>
        )}

        <p className="small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Icon size={16} color="#F5C451" d="M8 11V7a4 4 0 0 1 8 0v4">
            <rect x="5" y="11" width="14" height="10" rx="2" />
          </Icon>
          위치는 저장하지 않아요. 썰매 경로에만 써요
        </p>
      </div>
    </Screen>
  )
}

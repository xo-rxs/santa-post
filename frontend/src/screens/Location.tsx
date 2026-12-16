// 05 위치 요청. 시안 design/source/Location.dc.html
//
// 받은 위치는 0.1도(약 10km) 단위로 반올림해 서버의 내 편지함에 저장하고, 썰매 경로와 비행 거리에만 쓴다.
// "내 위치로 받기"는 브라우저 위치 권한을 묻는다. 거절하거나 받지 못하면 도시를 고르게 한다.
// 위치를 받지 못했을 때의 문구는 시안에 없던 것으로, 2026-12-14에 지금 것으로 확정했다.
// 지구본이 화면을 채우고 고르는 칸은 아래 유리 카드에 들어 있다. 맨 아래 안내 문구는 시안("저장하지 않아요")과 다르다:
// 실제로는 0.1도 단위로 저장하므로 2026-12-14에 지금 문구로 확정했다.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { useLoad } from '../api/useLoad'
import Scene3D from '../components/scene3d/Scene3D'
import { CITIES, DEFAULT_HOME, roundHome, type Home } from '../lib/home'
import Notice from './Notice'
import Screen from './Screen'
import { Icon } from './ui'

/** 기기 위치를 한 번 묻는다. 정확한 좌표는 여기서 바로 반올림하고 버린다. */
function askDevice(): Promise<Home> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('이 브라우저에서는 위치를 받을 수 없어요. 도시를 골라 주세요'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(roundHome(pos.coords.latitude, pos.coords.longitude)),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? '위치 권한이 꺼져 있어요. 도시를 골라 주세요'
              : '위치를 받지 못했어요. 도시를 골라 주세요',
          ),
        ),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    )
  })
}

export default function Location() {
  const navigate = useNavigate()
  const me = useLoad(api.me)
  const [picked, setPicked] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (me.error) return <Notice error={me.error} />
  if (me.data && !me.data.mailbox) return <Notice error={new ApiError(401, 'LOGIN_REQUIRED', '')} />

  const mailbox = me.data?.mailbox
  const saved: Home | undefined = mailbox && mailbox.homeLat !== null && mailbox.homeLon !== null ? { lat: mailbox.homeLat, lon: mailbox.homeLon } : undefined
  // 고른 적이 있으면 그 도시를, 처음이면 시안처럼 서울을 골라 둔다.
  const savedCity = saved && CITIES.find((c) => c.home.lat === saved.lat && c.home.lon === saved.lon)?.name
  const city = picked ?? (saved ? (savedCity ?? '') : '서울')
  const cityHome = CITIES.find((c) => c.name === city)?.home
  const shown = cityHome ?? saved ?? DEFAULT_HOME

  const save = async (get: () => Promise<Home>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const home = await get()
      await api.setLocation(home.lat, home.lon)
      navigate('/loading')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <Screen
      snow={50}
      back={
        <div className="abs" style={{ left: 0, top: 16 }}>
          {me.data && <Scene3D scene="globe" mode="loading" zoom={1.2} tilt={28} zoomTop={-6} homeLat={shown.lat} homeLon={shown.lon} width={390} height={680} />}
        </div>
      }
    >
      <div className="abs glass col" style={{ left: 16, right: 16, bottom: 16, padding: '20px 18px', gap: 16 }}>
        <div className="col" style={{ gap: 6, textAlign: 'center' }}>
          <h1 style={{ fontSize: 24, lineHeight: 1.3 }}>편지가 도착할 곳은 어디예요?</h1>
          <p className="sub">산타 썰매가 날아올 곳을 알려주세요</p>
        </div>

        <button type="button" className="btn btn-primary" disabled={busy || !me.data} onClick={() => save(askDevice)}>
          <Icon d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z">
            <circle cx="12" cy="9.5" r="2.5" />
          </Icon>
          내 위치로 받기
        </button>

        <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: 'rgba(246,242,234,0.78)' }}>
          <span style={{ flex: 1, height: 1, background: 'rgba(246,242,234,0.2)' }} />
          또는 도시 고르기
          <span style={{ flex: 1, height: 1, background: 'rgba(246,242,234,0.2)' }} />
        </div>

        <div role="group" aria-label="도시 고르기" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
          {CITIES.map(({ name }) => {
            const on = city === name
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(on ? '' : name)}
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

        {cityHome && (
          <button type="button" className="btn btn-secondary" disabled={busy || !me.data} onClick={() => save(() => Promise.resolve(cityHome))}>
            {city}에서 받기
          </button>
        )}

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <p className="small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Icon size={16} color="#F5C451" d="M8 11V7a4 4 0 0 1 8 0v4">
            <rect x="5" y="11" width="14" height="10" rx="2" />
          </Icon>
          위치는 썰매 경로를 그리는 데만 써요
        </p>
      </div>
    </Screen>
  )
}

// 불러오지 못했을 때 보여주는 화면. 시안에 없는 화면이라 기존 스타일만으로 최소한으로 만들었다.
// - 로그인이 필요한 화면에 로그인 없이 오면 랜딩으로 보낸다. 거기서 편지함을 만들거나 "이미 편지함이 있어요"로 로그인한다.
// - 그 밖에는 서버가 준 문구를 그대로 보여준다.

import { Link, Navigate } from 'react-router-dom'
import type { ApiError } from '../api/client'
import Screen from './Screen'
import { TopBar } from './ui'

export default function Notice({ error }: { error: ApiError }) {
  if (error.code === 'LOGIN_REQUIRED' || error.code === 'NO_MAILBOX') return <Navigate to="/" replace />
  return (
    <Screen>
      <TopBar title="산타 우편" />
      <div className="rel col" style={{ padding: '160px 24px 24px', gap: 24, textAlign: 'center' }}>
        <h1 role="alert" style={{ fontSize: 24, lineHeight: 1.4 }}>
          {error.message}
        </h1>
        <Link to="/" className="btn btn-secondary">
          처음으로
        </Link>
      </div>
    </Screen>
  )
}

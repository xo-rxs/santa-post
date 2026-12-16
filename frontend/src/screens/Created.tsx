// 02 편지함 생성 완료. 시안 design/source/Created.dc.html
//
// 링크는 "지금 주소/to/<편지함 코드>"다.
// 공유는 세 가지: 카카오톡으로 공유(노란 버튼) · 링크 복사 · 다른 앱 공유(기기의 공유 시트).
// 카카오톡 공유는 서버에 카카오 JavaScript 키가 있을 때만 버튼이 나온다 (lib/kakaoShare.ts).
// 카카오톡을 열지 못하면(SDK를 못 불러왔거나 오류) 기기의 공유 시트로 대신 연다.
//
// ⚠ 시안에 없어 임시로 둔 것
// - 카카오톡 버튼의 아이콘: 시안은 그림 자리만 비워 두었다. 카카오 로고를 직접 그리지 않기로 해서 지금은 글자만 있다.
// - 카카오톡 메시지의 버튼 문구 "편지 쓰러 가기". 본문은 다른 앱 공유와 같은 문구다.

import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Scene3D from '../components/scene3d/Scene3D'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { track, trackLoginDone } from '../lib/analytics'
import { loadKakao, shareToKakaoTalk, type KakaoSdk } from '../lib/kakaoShare'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Icon, TopBar } from './ui'

const SHARE_TEXT = '내 편지함에 편지를 보내줘!'

export default function Created() {
  const me = useLoad(api.me)
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  const [opening, setOpening] = useState(false)
  const openTimer = useRef(0)
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      window.clearTimeout(openTimer.current)
    },
    [],
  )

  // 버튼을 누른 순간 바로 카카오톡을 열 수 있게, 화면이 뜰 때 SDK를 미리 불러 둔다.
  const jsKey = me.data?.kakaoJsKey
  const [kakao, setKakao] = useState<KakaoSdk>()
  useEffect(() => {
    if (!jsKey) return
    let alive = true
    loadKakao(jsKey).then(
      (k) => alive && setKakao(k),
      (e) => console.warn('카카오톡 공유를 준비하지 못했어요', e),
    )
    return () => {
      alive = false
    }
  }, [jsKey])

  const mailbox = me.data?.mailbox
  const hasMailbox = mailbox != null
  useEffect(() => {
    if (hasMailbox) trackLoginDone()
  }, [hasMailbox])
  const owner = mailbox?.nickname ?? ''
  const shown = `${window.location.host}/to/${mailbox?.code ?? ''}`
  const url = `${window.location.origin}/to/${mailbox?.code ?? ''}`

  const copy = () => {
    track('share', { method: 'copy' })
    try {
      navigator.clipboard?.writeText(url).catch(() => {})
    } catch {
      // 클립보드를 못 쓰는 환경. 표시만 바꾼다 (시안 동작 그대로).
    }
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1800)
  }

  const share = () => {
    if (typeof navigator.share === 'function') {
      track('share', { method: 'system' })
      navigator.share({ title: '산타 우편', text: SHARE_TEXT, url }).catch(() => {})
      return
    }
    copy()
  }

  const shareKakao = () => {
    if (!kakao) {
      share()
      return
    }
    try {
      shareToKakaoTalk(kakao, SHARE_TEXT, url, '편지 쓰러 가기')
    } catch (e) {
      console.warn('카카오톡 공유를 열지 못했어요', e)
      share()
      return
    }
    track('share', { method: 'kakaotalk' })
    setOpening(true)
    window.clearTimeout(openTimer.current)
    openTimer.current = window.setTimeout(() => setOpening(false), 1600)
  }

  if (me.error) return <Notice error={me.error} />
  if (me.data && !mailbox) return <Navigate to="/" replace />
  if (!mailbox) return <Screen snow={55}>{null}</Screen>

  return (
    <Screen snow={55}>
      <TopBar title="산타 우편" back={{ to: '/', label: '뒤로' }} />

      <div className="rel col" style={{ alignItems: 'center', padding: '12px 24px 24px', gap: 16 }}>
        <div style={{ margin: '-8px 0 -14px' }}>
          <Scene3D scene="mailbox" width={300} height={228} />
        </div>

        <h1 style={{ fontSize: 28, lineHeight: 1.3, textAlign: 'center' }}>
          {owner}님의 편지함이
          <br />
          생겼어요
        </h1>

        <div className="card col" style={{ width: 342, padding: 20, gap: 12, background: 'rgba(19,48,107,0.45)', borderColor: 'rgba(246,242,234,0.14)' }}>
          <span className="jua" style={{ fontSize: 16, color: 'rgba(246,242,234,0.86)' }}>
            내 편지함 링크
          </span>
          <div
            className="gold"
            style={{ height: 50, padding: '0 16px', borderRadius: 14, background: 'rgba(8,18,38,0.6)', border: '1px dashed rgba(245,196,81,0.55)', display: 'flex', alignItems: 'center', fontSize: 15, overflow: 'hidden', whiteSpace: 'nowrap' }}
          >
            {shown}
          </div>
          {jsKey && (
            <button type="button" className="btn kakao-share" onClick={shareKakao}>
              {opening ? '카카오톡 여는 중…' : '카카오톡으로 공유'}
            </button>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={copy} style={{ flex: 1, height: 48 }}>
              <Icon size={20} d="M5 15V5a2 2 0 0 1 2-2h8">
                <rect x="9" y="9" width="11" height="11" rx="2" />
              </Icon>
              {copied ? '복사됐어요' : '링크 복사'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={share} style={{ flex: 1, height: 48 }}>
              <Icon size={20} d={ICON.share} />
              다른 앱 공유
            </button>
          </div>
        </div>

        <div className="notice" style={{ width: 342, padding: 18 }}>
          <div className="notice-icon">
            <Icon size={24} d="M12 7v5l3 2">
              <circle cx="12" cy="12" r="9" />
            </Icon>
          </div>
          <div className="col" style={{ gap: 4 }}>
            <span className="notice-title">12월 25일 자정에 산타가 배달해요</span>
            <span className="small" style={{ color: 'rgba(246,242,234,0.8)' }}>
              그 전까지 편지는 북극 우체국에 차곡차곡 모여요
            </span>
          </div>
        </div>

        <Link to="/inbox" className="text-link" style={{ gap: 6 }}>
          내 편지함 미리 보기
          <Icon size={18} d={ICON.next} />
        </Link>
      </div>
    </Screen>
  )
}

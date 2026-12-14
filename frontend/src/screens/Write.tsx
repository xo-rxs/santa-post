// 03 편지 쓰기. 시안 design/source/Write.dc.html (WriteFilled는 같은 화면의 채워진 상태)
//
// ⚠ 단계로 나누기로 했지만(2026-12-14) 단계 구성이 정해지지 않아 아직 시안대로 한 화면이다 (docs/03-open-questions.md 27번).
// 빈 창문·빈 힌트는 시안대로 그대로 보내진다. 닉네임으로 보낼 때 이름이 비면 서버가 거절한다(추리 정답이 없어지므로).
// 서버가 거절하면 그 문구를 버튼 위에 보여준다 (시안에 없는 자리라 임시).
// 개발 서버에서 주소 뒤에 ?filled 를 붙이면 시안의 "손글씨 쓴 창문" 상태로 열린다.

import { useRef, useState } from 'react'
import { ApiError, api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import FogWindow from '../components/fog/FogWindow'
import { presetLetter } from '../components/fog/preset'
import { serializeLetter, type Letter } from '../components/fog/strokes'
import MusicPicker from '../components/music/MusicPicker'
import { DEFAULT_MUSIC, type MusicChoice } from '../components/music/songs'
import Notice from './Notice'
import Screen from './Screen'
import { Icon } from './ui'

const HINT_PLACEHOLDERS = ['예: 같은 반', '예: 안경 씀', '예: 매일 아침 인사하는 사이']

export default function Write() {
  const navigate = useNavigate()
  const { code = '' } = useParams()
  const [search] = useSearchParams()
  const mailbox = useLoad(() => api.mailbox(code), code)
  const filled = import.meta.env.DEV && search.has('filled')

  const [initial] = useState<Letter>(() => (filled ? presetLetter() : []))
  const strokes = useRef<Letter>(initial)
  const [anon, setAnon] = useState(!filled)
  const [nick, setNick] = useState(filled ? '눈사람 장인' : '')
  const [hints, setHints] = useState<string[]>(filled ? ['같은 반', '안경 씀', '매일 아침 인사하는 사이'] : ['', '', ''])
  const [music, setMusic] = useState<MusicChoice>(DEFAULT_MUSIC)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const receipt = await api.send(code, {
        anonymous: anon,
        senderName: anon ? null : nick.trim(),
        hints: hints.map((h) => h.trim()),
        music,
        strokes: serializeLetter(strokes.current),
      })
      navigate(`/sent/${receipt.receiptId}`)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e))
      setBusy(false)
    }
  }

  if (mailbox.error) return <Notice error={mailbox.error} />
  if (!mailbox.data) return <Screen snow={60}>{null}</Screen>
  // 12월 25일 0시가 지나면 편지를 받지 않는다.
  if (!mailbox.data.accepting) return <Notice error={new ApiError(403, 'CLOSED', '12월 25일 0시에 접수가 마감됐어요')} />
  const to = mailbox.data.nickname

  return (
    <Screen snow={60}>
      <div className="topbar">
        <h1 style={{ fontSize: 20 }}>{to}님에게 편지 쓰기</h1>
      </div>
      <p className="sub rel" style={{ margin: '0 24px 14px', textAlign: 'center' }}>
        손가락으로 창문을 닦아 마음을 적어보세요
      </p>

      <div className="rel col" style={{ padding: '0 24px 32px', gap: 28 }}>
        <FogWindow mode="write" width={342} height={430} strokes={initial} onChange={(l) => (strokes.current = l)} />

        <section className="col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 18, lineHeight: 1.3 }}>보내는 이름</h2>
          <div role="group" aria-label="보내는 이름 방식" className="seg">
            <button type="button" aria-pressed={anon} onClick={() => setAnon(true)}>
              <Icon size={18} d={['M3 11c3-6 15-6 18 0', 'M3 11c1.5 5 5 6 7 3.5 1-1.2 3-1.2 4 0 2 2.5 5.5 1.5 7-3.5']} />
              익명
            </button>
            <button type="button" aria-pressed={!anon} onClick={() => setAnon(false)}>
              <Icon size={18} d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6">
                <circle cx="12" cy="8" r="4" />
              </Icon>
              닉네임
            </button>
          </div>
          {!anon && <input className="input" type="text" aria-label="보내는 닉네임" maxLength={12} placeholder="예: 눈사람 장인" value={nick} onChange={(e) => setNick(e.target.value)} />}
        </section>

        <section className="col" style={{ gap: 10 }}>
          <div className="col" style={{ gap: 4 }}>
            <h2 style={{ fontSize: 18, lineHeight: 1.3 }}>정체 힌트 3개</h2>
            <p className="small" style={{ color: 'rgba(246,242,234,0.8)' }}>
              받는 사람이 이 힌트로 나를 추리해요
            </p>
          </div>
          <div className="col" style={{ gap: 8 }}>
            {hints.map((h, i) => (
              <div key={i} className="rel">
                <label htmlFor={`hint${i + 1}`} className="num abs" style={{ left: 12, top: 12, width: 28, height: 28 }}>
                  {i + 1}
                </label>
                <input
                  id={`hint${i + 1}`}
                  className="input"
                  type="text"
                  aria-label={`힌트 ${i + 1}`}
                  maxLength={20}
                  placeholder={HINT_PLACEHOLDERS[i]}
                  value={h}
                  onChange={(e) => setHints(hints.map((v, j) => (j === i ? e.target.value : v)))}
                  style={{ paddingLeft: 52 }}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 18, lineHeight: 1.3 }}>음악 고르기</h2>
          <div style={{ margin: '0 -12px' }}>
            <MusicPicker value={music} onChange={setMusic} width={366} />
          </div>
        </section>

        {error && (
          <p role="alert" className="form-error" style={{ marginBottom: -12 }}>
            {error}
          </p>
        )}
        <button type="button" className="btn btn-primary" onClick={send} disabled={busy}>
          <Icon d={['M21 3 10 14', 'm21 3-7 18-4-7-7-4Z']} />
          북극 우체국으로 보내기
        </button>
      </div>
    </Screen>
  )
}

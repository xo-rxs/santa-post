// 03 편지 쓰기. 시안 design/source/Write.dc.html (WriteFilled는 같은 화면의 채워진 상태)
//
// ⚠ 한 화면에 다 둘지 단계로 나눌지는 정해지지 않았다 (docs/03-open-questions.md 17번). 시안대로 한 화면이다.
// ⚠ 시안에 입력 검증이 없어서 빈 창문·빈 힌트도 그대로 보내진다 (14번과 함께 정해야 한다).
// 개발 서버에서 주소 뒤에 ?filled 를 붙이면 시안의 "손글씨 쓴 창문" 상태로 열린다.

import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import FogWindow from '../components/fog/FogWindow'
import { presetLetter } from '../components/fog/preset'
import type { Letter } from '../components/fog/strokes'
import MusicPicker from '../components/music/MusicPicker'
import { DEFAULT_MUSIC, type MusicChoice } from '../components/music/songs'
import { addLetter, getOwner } from '../data/demoStore'
import Screen from './Screen'
import { Icon } from './ui'

const HINT_PLACEHOLDERS = ['예: 같은 반', '예: 안경 씀', '예: 매일 아침 인사하는 사이']

export default function Write() {
  const navigate = useNavigate()
  const { slug } = useParams()
  const [search] = useSearchParams()
  const to = slug || getOwner()
  const filled = import.meta.env.DEV && search.has('filled')

  const [initial] = useState<Letter>(() => (filled ? presetLetter() : []))
  const strokes = useRef<Letter>(initial)
  const [anon, setAnon] = useState(!filled)
  const [nick, setNick] = useState(filled ? '눈사람 장인' : '')
  const [hints, setHints] = useState<string[]>(filled ? ['같은 반', '안경 씀', '매일 아침 인사하는 사이'] : ['', '', ''])
  const [music, setMusic] = useState<MusicChoice>(DEFAULT_MUSIC)

  const send = () => {
    const letter = addLetter({
      to,
      anonymous: anon,
      senderName: anon ? '' : nick.trim(),
      hints: hints.map((h) => h.trim()),
      music,
      strokes: strokes.current,
    })
    navigate(`/sent/${letter.id}`)
  }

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

        <button type="button" className="btn btn-primary" onClick={send}>
          <Icon d={['M21 3 10 14', 'm21 3-7 18-4-7-7-4Z']} />
          북극 우체국으로 보내기
        </button>
      </div>
    </Screen>
  )
}

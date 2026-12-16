// 03 편지 쓰기. 시안 design/source/Write.dc.html
// (WriteFilled·WriteSender·WriteMusic은 같은 화면의 단계·상태라 따로 없다)
//
// 세 단계로 나뉜다: ① 창문과 짧은 글 → ② 보내는 이름·힌트 → ③ 음악 고르고 보내기.
// 창문 그림과 짧은 글 중 하나는 있어야 ①을 넘어간다 (서버도 같은 규칙으로 거절한다).
// 창문은 단계를 오가도 그린 것이 남도록 숨기기만 하고 떼지 않는다.
// 머리(제목·단계 표시)는 고정이고 그 아래만 스크롤한다. 단계를 옮기면 맨 위로 올린다.
//
// ⚠ 시안에 없어 임시로 둔 것
// - 이름으로 보내면서 이름을 비우면 ②에서 막는다 (추리 정답이 없어져 서버가 거절하므로).
// - 서버가 거절하면 그 문구를 버튼 위에 보여준다.
// - 받는 사람 이름이 길면 제목에서 이름만 말줄임한다 (뒤로 버튼·단계 숫자와 겹치지 않게).
// 개발 서버에서 주소 뒤에 ?filled 를 붙이면 시안의 채워진 상태로, &step=2·3 을 붙이면 그 단계로 열린다.

import { useEffect, useRef, useState } from 'react'
import { ApiError, api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { track } from '../lib/analytics'
import { NOTE_LIMIT, NoteInput } from '../components/Note'
import FogWindow from '../components/fog/FogWindow'
import { presetLetter } from '../components/fog/preset'
import { serializeLetter, type Letter } from '../components/fog/strokes'
import MusicPicker from '../components/music/MusicPicker'
import { DEFAULT_MUSIC, type MusicChoice } from '../components/music/songs'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Icon } from './ui'

const STEPS = [1, 2, 3] as const
type Step = (typeof STEPS)[number]

const HINT_PLACEHOLDERS = ['예: 같은 반', '예: 안경 씀', '예: 매일 아침 인사하는 사이']
const FILLED_NOTE =
  '올해는 네 덕분에 학교 가는 길이 훨씬 덜 지루했어. 말로는 한 번도 못 했지만 늘 고맙게 생각하고 있어. 추운데 감기 조심하고, 누구보다 따뜻한 크리스마스 보내길 바랄게!'

function StepHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="col" style={{ gap: 4 }}>
      <h2 style={{ fontSize: 22, lineHeight: 1.3 }}>{title}</h2>
      <p className="sub">{sub}</p>
    </div>
  )
}

export default function Write() {
  const navigate = useNavigate()
  const { code = '' } = useParams()
  const [search] = useSearchParams()
  const mailbox = useLoad(() => api.mailbox(code), code)
  const filled = import.meta.env.DEV && search.has('filled')
  const firstStep = import.meta.env.DEV ? (STEPS.find((s) => String(s) === search.get('step')) ?? 1) : 1

  const [step, setStep] = useState<Step>(firstStep)
  const [initial] = useState<Letter>(() => (filled ? presetLetter() : []))
  const strokes = useRef<Letter>(initial)
  const [hasDrawing, setHasDrawing] = useState(initial.length > 0)
  const [note, setNote] = useState(filled ? FILLED_NOTE.slice(0, NOTE_LIMIT) : '')
  const [anon, setAnon] = useState(!filled)
  const [nick, setNick] = useState(filled ? '눈사람 장인' : '')
  const [hints, setHints] = useState<string[]>(filled ? ['같은 반', '안경 씀', '매일 아침 인사하는 사이'] : ['', '', ''])
  const [music, setMusic] = useState<MusicChoice>(DEFAULT_MUSIC)

  const [busy, setBusy] = useState(false)
  /** 다음으로 넘어가지 못한 이유나 서버가 거절한 이유 */
  const [warn, setWarn] = useState('')

  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
  }, [step])

  const go = (n: Step) => {
    setWarn('')
    setStep(n)
  }
  const next = () => {
    if (step === 1 && !hasDrawing && !note.trim()) {
      setWarn('그림이나 글 중 하나는 있어야 보낼 수 있어요')
      return
    }
    if (step === 2 && !anon && !nick.trim()) {
      setWarn('보내는 이름은 1~12자로 적어주세요')
      return
    }
    if (step < 3) {
      track('write_step', { step: step + 1 })
      go((step + 1) as Step)
    }
  }

  const send = async () => {
    if (busy) return
    setBusy(true)
    setWarn('')
    try {
      const receipt = await api.send(code, {
        anonymous: anon,
        senderName: anon ? null : nick.trim(),
        hints: hints.map((h) => h.trim()),
        music,
        strokes: serializeLetter(strokes.current),
        note: note.trim() || null,
      })
      track('letter_sent', { kind: hasDrawing ? (note.trim() ? 'both' : 'drawing') : 'note' })
      // sent: 보내기 완료 화면이 "편지를 보냈어요" 팝업을 한 번 띄우게 하는 표시
      navigate(`/sent/${receipt.receiptId}`, { state: { sent: true } })
    } catch (e) {
      setWarn(e instanceof ApiError ? e.message : String(e))
      setBusy(false)
    }
  }

  if (mailbox.error) return <Notice error={mailbox.error} />
  if (!mailbox.data) return <Screen snow={50}>{null}</Screen>
  // 12월 25일 0시가 지나면 편지를 받지 않는다.
  if (!mailbox.data.accepting) return <Notice error={new ApiError(403, 'CLOSED', '12월 25일 0시에 접수가 마감됐어요')} />
  const to = mailbox.data.nickname

  return (
    <Screen snow={50} fit>
      <div className="topbar" style={{ flex: 'none' }}>
        {step > 1 && (
          <button type="button" aria-label="이전 단계" className="icon-btn" onClick={() => go((step - 1) as Step)} style={{ left: 8, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}>
            <Icon size={24} d={ICON.back} />
          </button>
        )}
        <h1 style={{ maxWidth: 262, display: 'flex', fontSize: 20, whiteSpace: 'nowrap' }}>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{to}</span>
          <span style={{ flex: 'none' }}>님에게 편지 쓰기</span>
        </h1>
        <span className="abs jua" style={{ right: 20, top: 18, fontSize: 15, color: 'rgba(246,242,234,0.8)' }}>
          {step} / 3
        </span>
      </div>

      <div role="progressbar" aria-label="편지 쓰기 단계" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} className="rel" style={{ flex: 'none', margin: '0 24px', display: 'flex', gap: 6 }}>
        {STEPS.map((n) => (
          <span key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: n <= step ? '#F5C451' : 'rgba(246,242,234,0.22)' }} />
        ))}
      </div>

      <div ref={scroller} className="frame-scroll">
        <div className="col" style={{ minHeight: '100%', padding: '20px 24px 28px', gap: 24 }}>
          <div className="col" style={{ display: step === 1 ? 'flex' : 'none', gap: 24 }}>
            <StepHead title="창문에 쓰기" sub="손가락으로 창문을 닦아 마음을 적어보세요" />
            <FogWindow
              mode="write"
              width={342}
              height={430}
              strokes={initial}
              onChange={(l) => {
                strokes.current = l
                setHasDrawing(l.length > 0)
                setWarn('')
              }}
            />
            <div className="col" style={{ gap: 8 }}>
              <NoteInput
                value={note}
                onChange={(v) => {
                  setNote(v)
                  setWarn('')
                }}
              />
              <p className="small" style={{ color: 'rgba(246,242,234,0.8)' }}>
                창문 아래에 끼워 두는 쪽지예요. 그림과 글 중 하나만 있어도 보낼 수 있어요
              </p>
            </div>
          </div>

          {step === 2 && (
            <div className="col" style={{ gap: 24 }}>
              <StepHead title="보내는 이름과 힌트" sub="받는 사람이 힌트 3개로 나를 추리해요" />

              <section className="col" style={{ gap: 10 }}>
                <h3 style={{ fontSize: 18, lineHeight: 1.3 }}>보내는 이름</h3>
                <div role="group" aria-label="보내는 이름 방식" className="seg">
                  <button
                    type="button"
                    aria-pressed={anon}
                    onClick={() => {
                      setAnon(true)
                      setWarn('')
                    }}
                  >
                    <Icon size={18} d={['M3 11c3-6 15-6 18 0', 'M3 11c1.5 5 5 6 7 3.5 1-1.2 3-1.2 4 0 2 2.5 5.5 1.5 7-3.5']} />
                    익명
                  </button>
                  <button type="button" aria-pressed={!anon} onClick={() => setAnon(false)}>
                    <Icon size={18} d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6">
                      <circle cx="12" cy="8" r="4" />
                    </Icon>
                    이름
                  </button>
                </div>
                {!anon && (
                  <input
                    className="input"
                    type="text"
                    aria-label="보내는 이름"
                    maxLength={12}
                    placeholder="예: 눈사람 장인"
                    value={nick}
                    onChange={(e) => {
                      setNick(e.target.value)
                      setWarn('')
                    }}
                  />
                )}
              </section>

              <section className="col" style={{ gap: 10 }}>
                <h3 style={{ fontSize: 18, lineHeight: 1.3 }}>정체 힌트 3개</h3>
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
            </div>
          )}

          {step === 3 && (
            <div className="col" style={{ gap: 24 }}>
              <StepHead title="음악 고르기" sub="편지를 열 때 오르골 소리로 흘러나와요" />
              <div style={{ margin: '0 -12px' }}>
                <MusicPicker value={music} onChange={setMusic} width={366} />
              </div>
            </div>
          )}

          <div className="col" style={{ marginTop: 'auto', gap: 8 }}>
            {warn && (
              <p role="status" className="form-error">
                {warn}
              </p>
            )}
            {step < 3 ? (
              <button type="button" className="btn btn-primary" onClick={next} style={{ gap: 6 }}>
                다음
                <Icon size={20} sw={2.2} d={ICON.next} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={send} disabled={busy}>
                <Icon d={['M21 3 10 14', 'm21 3-7 18-4-7-7-4Z']} />
                북극 우체국으로 보내기
              </button>
            )}
          </div>
        </div>
      </div>
    </Screen>
  )
}

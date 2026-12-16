// 10 추리. 시안 design/source/Guess.dc.html (GuessCorrect·GuessFail은 같은 화면의 결과 상태)
//
// 정답 판정은 서버가 한다. 보낸 이름은 맞힌 뒤에만 응답에 들어온다.
// 익명으로 보낸 편지는 추리 대상이 아니라 편지 화면으로 돌려보낸다.

import { useEffect, useState, type KeyboardEvent } from 'react'
import { ApiError, api, type GuessResult } from '../api/client'
import { useLoad } from '../api/useLoad'
import { Link, Navigate, useParams } from 'react-router-dom'
import { track } from '../lib/analytics'
import FogWindow from '../components/fog/FogWindow'
import Scene3D from '../components/scene3d/Scene3D'
import Notice from './Notice'
import Screen from './Screen'
import { Hearts, TopBar } from './ui'

export default function Guess() {
  const { id = '' } = useParams()
  const loaded = useLoad(() => Promise.all([api.letter(id), api.inbox()]), id)
  const letter = loaded.data?.[0]
  const letters = loaded.data?.[1].letters ?? []
  const index = letters.findIndex((l) => String(l.id) === id)

  // 이 화면에서 추리한 결과가 있으면 그것이, 없으면 불러온 상태가 지금 상태다.
  const [result, setResult] = useState<GuessResult>()
  const guess = result ?? letter
  const [name, setName] = useState('')
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const [burst, setBurst] = useState(1)

  const correct = guess?.guessStatus === 'revealed'
  useEffect(() => {
    if (!correct) return
    const t = window.setInterval(() => setBurst((b) => b + 1), 4200)
    return () => window.clearInterval(t)
  }, [correct])

  if (loaded.error?.code === 'NOT_DELIVERED' || loaded.error?.code === 'NOT_FOUND') return <Navigate to="/inbox" replace />
  if (loaded.error) return <Notice error={loaded.error} />
  if (!letter || !guess) return <Screen snow={45}>{null}</Screen>
  if (guess.guessStatus === 'none') return <Navigate to={`/letters/${letter.id}`} replace />

  const readPath = `/letters/${letter.id}`
  const next = letters[index + 1]

  const check = async () => {
    if (busy) return
    if (!name.trim()) {
      setWrong('이름을 먼저 적어주세요')
      return
    }
    setBusy(true)
    try {
      const g = await api.guess(letter.id, name)
      track('guess', { result: g.guessStatus === 'revealed' ? 'correct' : g.guessStatus === 'guessing' ? 'wrong' : 'out' })
      setResult(g)
      if (g.guessStatus === 'revealed') setBurst((b) => b + 1)
      else if (g.guessStatus === 'guessing') {
        setWrong(`아쉬워요, 그 산타가 아니에요. 기회가 ${g.lives}번 남았어요`)
        setName('')
      }
    } catch (e) {
      setWrong(e instanceof ApiError ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') check()
  }

  return (
    <Screen snow={correct ? 110 : 45} snowGold={correct ? 0.3 : 0} snowBurst={correct ? burst : 0}>
      <TopBar title="보낸 산타 맞혀보기" size={19} heading fade back={{ to: readPath, label: '편지로 돌아가기' }} />

      {guess.guessStatus === 'guessing' && (
        <div className="rel col" style={{ padding: '12px 24px 24px', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ flex: 'none' }}>
              <FogWindow mode="thumb" stage="refog" strokes={letter.strokes} width={84} height={106} />
            </div>
            <div className="col" style={{ gap: 6 }}>
              <h2 style={{ fontSize: 23, lineHeight: 1.3 }}>
                이 편지를 쓴 산타는
                <br />
                누구일까요?
              </h2>
              <p className="small">힌트 3개를 보고 세 번 안에 맞혀보세요</p>
            </div>
          </div>

          <ol className="col" style={{ margin: 0, padding: 0, listStyle: 'none', gap: 8 }}>
            {letter.hints.filter(Boolean).map((h, i) => (
              <li key={i} style={{ minHeight: 54, padding: '8px 16px 8px 12px', borderRadius: 20, background: 'rgba(19,48,107,0.5)', border: '1px solid rgba(246,242,234,0.16)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span aria-hidden="true" className="num" style={{ width: 30, height: 30 }}>
                  {i + 1}
                </span>
                <span className="jua" style={{ fontSize: 17 }}>
                  {h}
                </span>
              </li>
            ))}
          </ol>

          <div className="col" style={{ gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label htmlFor="guess" className="jua" style={{ fontSize: 17 }}>
                산타의 이름
              </label>
              <span role="img" aria-label={`남은 기회 ${guess.lives}번`} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span aria-hidden="true" className="small">
                  남은 기회
                </span>
                <Hearts lives={guess.lives} />
              </span>
            </div>
            <input
              id="guess"
              className="input"
              type="text"
              maxLength={12}
              placeholder="이름을 적어보세요"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setWrong('')
              }}
              onKeyDown={onKey}
              style={wrong ? { border: '1.5px solid #E5484D' } : undefined}
            />
            <p role="status" style={{ margin: 0, minHeight: 21, fontSize: 14, lineHeight: 1.5, color: '#FFB3B6' }}>
              {wrong}
            </p>
          </div>

          <button type="button" className="btn btn-primary" onClick={check} disabled={busy} style={{ opacity: name.trim() ? 1 : 0.6 }}>
            정답 확인
          </button>
        </div>
      )}

      {guess.guessStatus === 'revealed' && (
        <div className="rel col" style={{ padding: '0 24px 24px', alignItems: 'center', gap: 18, textAlign: 'center' }}>
          <div aria-hidden="true" className="abs" style={{ left: 15, top: 20, width: 360, height: 320, background: 'radial-gradient(closest-side, rgba(245,196,81,0.2), rgba(245,196,81,0))' }} />
          <div className="rel">
            <Scene3D scene="santa" variant="reveal" width={300} height={320} />
          </div>
          <div className="rel">
            {/* 터지는 금색 눈 위에서도 글자가 읽히도록 뒤를 어둡게 받친다. */}
            <div aria-hidden="true" className="abs" style={{ left: -48, right: -48, top: -26, bottom: -26, background: 'radial-gradient(closest-side, rgba(8,18,38,0.94) 58%, rgba(8,18,38,0))' }} />
            <div className="rel col" style={{ gap: 6 }}>
              <p className="jua gold" style={{ margin: 0, fontSize: 17, letterSpacing: '0.08em' }}>
                정답이에요!
              </p>
              <p style={{ margin: 0, fontSize: 16, color: 'rgba(246,242,234,0.86)' }}>이 편지를 보낸 산타는</p>
              <h2 className="gold" style={{ fontSize: 42, lineHeight: 1.2 }}>
                {guess.senderName}
              </h2>
              <p className="sub">{guess.tries === 1 ? '한 번에' : `${guess.tries}번 만에`} 맞혔어요. 이제 편지함에 이름이 보여요</p>
            </div>
          </div>
          <div className="rel col" style={{ alignSelf: 'stretch', gap: 10 }}>
            {next && (
              <Link to={`/letters/${next.id}`} className="btn btn-primary">
                다음 편지 열기
              </Link>
            )}
            <Link to="/inbox" className={next ? 'btn btn-secondary' : 'btn btn-primary'} style={next ? { background: 'rgba(8,18,38,0.86)' } : undefined}>
              내 편지함으로
            </Link>
          </div>
        </div>
      )}

      {guess.guessStatus === 'secret' && (
        <div className="rel col" style={{ padding: '0 24px 24px', alignItems: 'center', gap: 18, textAlign: 'center' }}>
          <Scene3D scene="santa" variant="secret" width={300} height={320} />
          <div className="col" style={{ alignItems: 'center', gap: 10 }}>
            <span role="img" aria-label="남은 기회 없음" style={{ display: 'flex', gap: 6 }}>
              <Hearts lives={0} />
            </span>
            <h2 style={{ fontSize: 28, lineHeight: 1.3 }}>
              이 산타는
              <br />
              영원히 비밀이에요
            </h2>
            <p className="sub" style={{ lineHeight: 1.6 }}>
              기회 세 번을 모두 썼어요.
              <br />
              누군지는 몰라도 마음은 잘 도착했어요
            </p>
          </div>
          <div className="col" style={{ alignSelf: 'stretch', gap: 10 }}>
            <Link to="/inbox" className="btn btn-primary">
              내 편지함으로
            </Link>
            <Link to={readPath} className="btn btn-secondary">
              편지 다시 보기
            </Link>
          </div>
        </div>
      )}
    </Screen>
  )
}

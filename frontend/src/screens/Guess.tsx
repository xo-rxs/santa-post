// 10 추리. 시안 design/source/Guess.dc.html (GuessCorrect·GuessFail은 같은 화면의 결과 상태)
//
// ⚠ 정답 판정은 지금 브라우저 안의 임시 저장소가 한다. 실제로는 서버가 맡을 일이다 (정답이 화면 코드에 오면 안 된다).
// ⚠ 익명으로 보낸 편지는 정답이 없어서 맞힐 수 없다 (docs/03-open-questions.md 6번이 정해져야 한다).

import { useEffect, useState, type KeyboardEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import FogWindow from '../components/fog/FogWindow'
import Scene3D from '../components/scene3d/Scene3D'
import { listLetters, submitGuess } from '../data/demoStore'
import Screen from './Screen'
import { Hearts, TopBar } from './ui'

export default function Guess() {
  const { id } = useParams()
  const [letters] = useState(listLetters)
  const index = letters.findIndex((l) => l.id === id)
  const letter = letters[index]

  const [guess, setGuess] = useState(letter?.guess)
  const [name, setName] = useState('')
  const [wrong, setWrong] = useState('')
  const [burst, setBurst] = useState(guess?.status === 'revealed' ? 1 : 0)

  const correct = guess?.status === 'revealed'
  useEffect(() => {
    if (!correct) return
    const t = window.setInterval(() => setBurst((b) => b + 1), 4200)
    return () => window.clearInterval(t)
  }, [correct])

  if (!letter || !guess) return <Navigate to="/inbox" replace />

  const readPath = `/letters/${letter.id}`
  const next = letters[index + 1]

  const check = () => {
    if (!name.trim()) {
      setWrong('이름을 먼저 적어주세요')
      return
    }
    const g = submitGuess(letter.id, name)
    setGuess(g)
    if (g.status === 'revealed') setBurst((b) => b + 1)
    else if (g.status === 'guessing') {
      setWrong(`아쉬워요, 그 산타가 아니에요. 기회가 ${g.lives}번 남았어요`)
      setName('')
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') check()
  }

  return (
    <Screen snow={correct ? 110 : 45} snowGold={correct ? 0.3 : 0} snowBurst={burst}>
      <TopBar title="보낸 산타 맞혀보기" size={19} heading back={{ to: readPath, label: '편지로 돌아가기' }} />

      {guess.status === 'guessing' && (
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
              placeholder="이름이나 닉네임을 적어보세요"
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

          <button type="button" className="btn btn-primary" onClick={check} style={{ opacity: name.trim() ? 1 : 0.6 }}>
            정답 확인
          </button>
        </div>
      )}

      {guess.status === 'revealed' && (
        <div className="rel col" style={{ padding: '0 24px 24px', alignItems: 'center', gap: 18, textAlign: 'center' }}>
          <div aria-hidden="true" className="abs" style={{ left: 15, top: 20, width: 360, height: 320, background: 'radial-gradient(closest-side, rgba(245,196,81,0.2), rgba(245,196,81,0))' }} />
          <div className="rel">
            <Scene3D scene="santa" variant="reveal" width={300} height={320} />
          </div>
          <div className="rel col" style={{ gap: 6 }}>
            <p className="jua gold" style={{ margin: 0, fontSize: 17, letterSpacing: '0.08em' }}>
              정답이에요!
            </p>
            <p style={{ margin: 0, fontSize: 16, color: 'rgba(246,242,234,0.86)' }}>이 편지를 보낸 산타는</p>
            <h2 className="gold" style={{ fontSize: 42, lineHeight: 1.2 }}>
              {letter.senderName}
            </h2>
            <p className="sub">{guess.tries === 1 ? '한 번에' : `${guess.tries}번 만에`} 맞혔어요. 이제 편지함에 이름이 보여요</p>
          </div>
          <div className="rel col" style={{ alignSelf: 'stretch', gap: 10 }}>
            {next && (
              <Link to={`/letters/${next.id}`} className="btn btn-primary">
                다음 편지 열기
              </Link>
            )}
            <Link to="/inbox" className={next ? 'btn btn-secondary' : 'btn btn-primary'}>
              내 편지함으로
            </Link>
          </div>
        </div>
      )}

      {guess.status === 'secret' && (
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

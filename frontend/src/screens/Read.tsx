// 09 편지 읽기. 시안 design/source/Read.dc.html
// 김 서림 → 김 닦기(쓴 순서·속도 그대로 재생, 오르골 시작) → 완성(쪽지·힌트) → 7초 뒤 다시 김 서림.
// 시안의 ReadPlaying·ReadDone·ReadRefog는 이 화면의 정지 상태라 따로 만들지 않았다.
// 쪽지(짧은 글)는 재생이 끝난 뒤에 나타난다. 창문 그림 없이 쪽지만 쓴 편지는 김을 닦으면 바로 쪽지가 나온다.
// 머리와 아래 오르골 바는 고정이고 그 사이만 스크롤한다.

import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { useLoad } from '../api/useLoad'
import { Link, Navigate, useParams } from 'react-router-dom'
import { NoteCard } from '../components/Note'
import FogWindow from '../components/fog/FogWindow'
import type { FogStage } from '../components/fog/FogEngine'
import MusicBar from '../components/music/MusicBar'
import Notice from './Notice'
import Screen from './Screen'
import { ICON } from './icons'
import { Icon, TopBar } from './ui'

const REFOG_MS = 7000
const ORDINALS = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']

export default function Read() {
  const { id = '' } = useParams()
  // 편지 내용과, "1 / 3"을 보여주기 위한 편지함 목록
  const loaded = useLoad(() => Promise.all([api.letter(id), api.inbox()]), id)
  const letter = loaded.data?.[0]
  const letters = loaded.data?.[1].letters ?? []
  const index = letters.findIndex((l) => String(l.id) === id)

  const [stage, setStage] = useState<FogStage>('fog')
  const [token, setToken] = useState(0)
  const [music, setMusic] = useState(false)
  const refog = useRef(0)
  useEffect(() => () => window.clearTimeout(refog.current), [])

  // 배달 전이거나 내 편지가 아니면 편지함으로 돌려보낸다.
  if (loaded.error?.code === 'NOT_DELIVERED' || loaded.error?.code === 'NOT_FOUND') return <Navigate to="/inbox" replace />
  if (loaded.error) return <Notice error={loaded.error} />
  if (!letter) return <Screen snow={45}>{null}</Screen>

  const wipe = () => {
    window.clearTimeout(refog.current)
    setStage('playing')
    setToken((t) => t + 1)
    setMusic(true)
  }
  const done = () => {
    if (stage !== 'playing') return
    setStage('done')
    window.clearTimeout(refog.current)
    // 창문에 쓴 것이 없는 편지(쪽지만 있는 편지)는 닦인 데가 없어 다시 김이 서릴 것도 없다.
    if (letter.strokes.length) refog.current = window.setTimeout(() => setStage('refog'), REFOG_MS)
  }

  const hints = letter.hints.filter(Boolean)
  const title = `${ORDINALS[index] ?? index + 1} 번째 편지`

  return (
    <Screen snow={45} fit>
      <TopBar
        title={title}
        size={19}
        heading
        back={{ to: '/inbox', label: '내 편지함으로' }}
        right={
          <span className="abs jua" style={{ right: 20, top: 18, fontSize: 15, color: 'rgba(246,242,234,0.8)' }}>
            {index + 1} / {letters.length}
          </span>
        }
      />

      <div className="frame-scroll">
        <div className="col" style={{ padding: '4px 24px 16px', gap: 16 }}>
          <FogWindow mode="play" stage={stage} playToken={token} onDone={done} progress={0.5} strokes={letter.strokes} width={342} height={430} />

          {stage === 'fog' && (
            <div className="col" style={{ gap: 14 }}>
              <p className="sub" style={{ textAlign: 'center' }}>
                창문에 김이 서려 있어요. 닦으면 편지가 보여요
              </p>
              <button type="button" className="btn btn-primary" onClick={wipe}>
                <Icon d={ICON.finger} />김 닦기
              </button>
            </div>
          )}

          {stage === 'playing' && (
            <div className="col" style={{ gap: 14 }}>
              <p className="sub" style={{ textAlign: 'center' }}>
                보낸 사람이 쓴 순서와 속도 그대로 닦이는 중이에요
              </p>
              <div role="status" className="jua gold" style={{ height: 56, borderRadius: 16, background: 'rgba(246,242,234,0.06)', border: '1.5px dashed rgba(245,196,81,0.6)', fontSize: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFF6D8', boxShadow: '0 0 0 4px rgba(245,196,81,0.35), 0 0 14px #F5C451' }} />
                손가락이 지나가는 중
              </div>
            </div>
          )}

          {(stage === 'done' || stage === 'refog') && (
            <div className="col" style={{ gap: 14 }}>
              {letter.note && (
                <div style={{ paddingTop: 8 }}>
                  <NoteCard text={letter.note} width={342} />
                </div>
              )}
              {/* 힌트를 하나도 남기지 않은 편지(익명 편지 등)는 힌트 제목을 띄우지 않는다. 다시 김이 서린 것만 알린다. */}
              {(hints.length > 0 || stage === 'refog') && (
                <div className="col" style={{ gap: 8 }}>
                  <span className="jua" style={{ fontSize: 15, color: 'rgba(246,242,234,0.86)' }}>
                    {stage === 'refog'
                      ? hints.length > 0
                        ? '창문에 다시 김이 서렸어요 · 보낸 사람 힌트'
                        : '창문에 다시 김이 서렸어요'
                      : '보낸 사람이 남긴 힌트'}
                  </span>
                  {hints.length > 0 && (
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {hints.map((h, i) => (
                        <li key={i} className="chip">
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                {stage === 'refog' && (
                  <button type="button" className="btn btn-secondary" onClick={wipe} style={{ flex: 'none', width: 124, height: 56, gap: 6 }}>
                    <Icon size={18} d={ICON.refresh} />
                    다시 닦기
                  </button>
                )}
                {/* 익명으로 보낸 편지는 추리 대상이 아니다. */}
                {letter.guessStatus !== 'none' && (
                  <Link to={`/letters/${letter.id}/guess`} className="btn btn-primary" style={{ flex: 1 }}>
                    보낸 산타 맞혀보기
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rel" style={{ flex: 'none', padding: '16px 24px' }}>
        <MusicBar music={letter.music} playing={music} width={342} />
      </div>
    </Screen>
  )
}

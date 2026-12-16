// 음악 고르기: 옛 캐럴 오르골 4곡 카드 + 직접 멜로디 만들기(8음 건반).
// 시안 design/source/Music.dc.html의 mode="picker". 편지 쓰기 화면이 쓴다.
// 시안은 localStorage에 저장했지만 여기서는 value/onChange로 주고받는다.

import { useEffect, useRef, useState } from 'react'
import { barHeight, ping, useMusicBox } from './musicBox'
import { KEYS, MAX_MELODY, SONGS, SONG_IDS, sequenceOf, type MusicChoice, type SongId } from './songs'
import './Music.css'

type Props = {
  value: MusicChoice
  onChange: (value: MusicChoice) => void
  width?: number
}

const PLAY = 'M7 5v14l12-7Z'
const PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z'

export default function MusicPicker({ value, onChange, width }: Props) {
  const { playing, beat, play, stop } = useMusicBox()
  const [hit, setHit] = useState(-1)
  const hitTimer = useRef(0)
  useEffect(() => () => clearTimeout(hitTimer.current), [])

  const { song, melody } = value
  const hasMelody = melody.length > 0
  const customPlaying = playing === 'custom'

  const pickSong = (id: SongId) => {
    onChange({ song: id, melody })
    if (playing === id) stop()
    else play(id, SONGS[id])
  }

  const hitKey = (i: number) => {
    if (playing) stop()
    ping(KEYS[i].midi)
    const next = melody.length < MAX_MELODY ? [...melody, KEYS[i].midi] : melody
    onChange({ song: 'custom', melody: next })
    setHit(i)
    clearTimeout(hitTimer.current)
    hitTimer.current = window.setTimeout(() => setHit(-1), 180)
  }

  const playCustom = () => {
    if (!hasMelody) return
    if (customPlaying) {
      stop()
      return
    }
    onChange({ song: 'custom', melody })
    play('custom', sequenceOf('custom', melody))
  }

  const undoCustom = () => {
    if (!hasMelody) return
    stop()
    const next = melody.slice(0, -1)
    // 마지막 한 음까지 지웠고 직접 만든 멜로디를 고른 상태였다면 기본 곡으로 돌아간다.
    onChange({ song: !next.length && song === 'custom' ? 'silent' : song, melody: next })
  }

  const clearCustom = () => {
    stop()
    // 직접 만든 멜로디를 고른 상태였다면 기본 곡으로 돌아간다.
    onChange({ song: song === 'custom' ? 'silent' : song, melody: [] })
  }

  return (
    <div className="music music-picker" style={{ width }}>
      <div className="music-songs" role="radiogroup" aria-label="오르골 곡 고르기">
        {SONG_IDS.map((id) => {
          const s = SONGS[id]
          const on = playing === id
          return (
            <button key={id} type="button" className="music-song" role="radio" aria-checked={song === id} onClick={() => pickSong(id)}>
              <span className="music-song-top">
                <span className="music-song-icon">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={s.icon} />
                  </svg>
                </span>
                {on ? (
                  <span className="music-bars" aria-hidden="true" style={{ height: 20 }}>
                    {[0, 1, 2].map((k) => (
                      <span key={k} style={{ height: barHeight(true, beat, k) }} />
                    ))}
                  </span>
                ) : (
                  <svg className="music-song-mark" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d={PLAY} />
                  </svg>
                )}
              </span>
              <span className="music-song-title">{s.title}</span>
            </button>
          )
        })}
      </div>

      <div className={`music-custom${song === 'custom' ? ' is-on' : ''}`}>
        <div className="music-custom-head">
          <span className="music-custom-title">직접 멜로디 만들기</span>
          <span className="music-custom-sub">건반을 눌러 {MAX_MELODY}음까지 적으면 내 오르골이 돼요</span>
        </div>
        <div className="music-keys" role="group" aria-label="미니 건반 8음">
          {KEYS.map((k, i) => (
            <button key={k.midi} type="button" className={`music-key${hit === i ? ' is-hit' : ''}`} aria-label={k.label + (i === KEYS.length - 1 ? ' (높은 음)' : '')} onClick={() => hitKey(i)}>
              {k.label}
            </button>
          ))}
        </div>
        <div className="music-notes" role="img" aria-label={hasMelody ? `적은 멜로디 ${melody.length}음` : '아직 적은 음이 없어요'}>
          {Array.from({ length: MAX_MELODY }, (_, i) => {
            const m = melody[i]
            const idx = KEYS.findIndex((k) => k.midi === m)
            return (
              <span key={i} className={`music-slot${m === undefined ? '' : ' is-filled'}`}>
                <span style={{ top: m === undefined ? 16 : 27 - idx * 3.2 }} />
              </span>
            )
          })}
        </div>
        <div className="music-custom-actions">
          <button type="button" className="music-action" disabled={!hasMelody} onClick={playCustom}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d={customPlaying ? PAUSE : PLAY} />
            </svg>
            {customPlaying ? '멈추기' : '들어보기'}
          </button>
          <button type="button" className="music-action music-action-icon" aria-label="마지막 음 하나 지우기" disabled={!hasMelody} onClick={undoCustom}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
          </button>
          <button type="button" className="music-action" disabled={!hasMelody} onClick={clearCustom}>
            멜로디 지우기
          </button>
        </div>
      </div>
    </div>
  )
}

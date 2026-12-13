// 오르골 곡 데이터. 시안 design/source/Music.dc.html 값 그대로.
// 음 데이터는 아직 귀로 검수하지 않았다 (docs/03-open-questions.md 18번).

/** [MIDI 음, 박자] */
export type Note = [number, number]

export type Song = {
  title: string
  /** 박자당 초 */
  tempo: number
  /** 24×24 스트로크 아이콘 path */
  icon: string
  /** 앞 소절만 들어 있고 반복해서 튼다 */
  notes: Note[]
}

export type SongId = 'jingle' | 'silent' | 'joy' | 'wish'

/** 편지에 함께 저장할 음악 선택 */
export type MusicChoice = {
  song: SongId | 'custom'
  /** 직접 만든 멜로디 (MIDI 음, 최대 16개). song이 custom이 아니어도 남겨 둔다. */
  melody: number[]
}

export const DEFAULT_MUSIC: MusicChoice = { song: 'silent', melody: [] }

export const MAX_MELODY = 16
/** 직접 만든 멜로디의 박자당 초 */
export const CUSTOM_TEMPO = 0.34
export const CUSTOM_TITLE = '직접 만든 멜로디'

export const SONG_IDS: SongId[] = ['jingle', 'silent', 'joy', 'wish']

export const SONGS: Record<SongId, Song> = {
  jingle: {
    title: '징글벨',
    tempo: 0.25,
    icon: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
    notes: [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]],
  },
  silent: {
    title: '고요한 밤',
    tempo: 0.42,
    icon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
    notes: [[79, 1.5], [81, 0.5], [79, 1], [76, 3], [79, 1.5], [81, 0.5], [79, 1], [76, 3], [86, 2], [86, 1], [83, 3], [84, 2], [84, 1], [79, 3]],
  },
  joy: {
    title: '기쁘다 구주 오셨네',
    tempo: 0.21,
    icon: 'M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8Z',
    notes: [[84, 2], [83, 1.5], [81, 0.5], [79, 3], [77, 1], [76, 2], [74, 2], [72, 3], [79, 1], [81, 3], [81, 1], [83, 3], [83, 1], [84, 4]],
  },
  wish: {
    title: 'We Wish You a Merry Christmas',
    tempo: 0.3,
    icon: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
    notes: [[74, 1], [79, 1], [79, 0.5], [81, 0.5], [79, 0.5], [78, 0.5], [76, 1], [76, 1], [76, 1], [81, 1], [81, 0.5], [83, 0.5], [81, 0.5], [79, 0.5], [78, 1], [74, 1], [74, 1], [83, 1], [83, 0.5], [84, 0.5], [83, 0.5], [81, 0.5], [79, 1], [76, 1], [74, 0.5], [74, 0.5], [76, 1], [81, 1], [78, 1], [79, 3]],
  },
}

/** 미니 건반 8음: 도~높은 도 */
export const KEYS: { midi: number; label: string }[] = [
  { midi: 72, label: '도' },
  { midi: 74, label: '레' },
  { midi: 76, label: '미' },
  { midi: 77, label: '파' },
  { midi: 79, label: '솔' },
  { midi: 81, label: '라' },
  { midi: 83, label: '시' },
  { midi: 84, label: '도' },
]

export type Sequence = { tempo: number; notes: Note[] }

/** 선택에 해당하는 연주 데이터. custom인데 멜로디가 없으면 notes가 비어 있다. */
export function sequenceOf(song: MusicChoice['song'], melody: number[]): Sequence {
  if (song === 'custom') return { tempo: CUSTOM_TEMPO, notes: melody.map((m) => [m, 1]) }
  return SONGS[song] ?? SONGS.silent
}

export function titleOf(song: MusicChoice['song']): string {
  return song === 'custom' ? CUSTOM_TITLE : (SONGS[song] ?? SONGS.silent).title
}

// 시안의 예시 손글씨 "메리 크리스마스 ♡". 개발 확인용이고 실제 편지 데이터가 아니다.

import { cloneLetter, rng, type Letter } from './strokes'

type Poly = [number, number][]

let cached: Letter | null = null

export function presetLetter(): Letter {
  if (cached) return cloneLetter(cached)
  const R = rng(1225)
  const strokes: Letter = []
  let T = 0
  const PW = 11
  const r1 = (v: number) => Math.round(v * 10) / 10

  const add = (poly: Poly) => {
    const P = poly.map((p) => [p[0] + (R() - 0.5) * 2.2, p[1] + (R() - 0.5) * 2.2])
    const sp = 0.24 + R() * 0.12
    let t = 0
    const pts = [{ x: r1(P[0][0]), y: r1(P[0][1]), t: 0 }]
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1]
      const b = P[i]
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const L = Math.hypot(dx, dy) || 1
      const n = Math.max(1, Math.ceil(L / 3))
      const amp = (R() - 0.5) * L * 0.07
      const nx = -dy / L
      const ny = dx / L
      for (let k = 1; k <= n; k++) {
        const u = k / n
        const bow = Math.sin(u * Math.PI) * amp
        const ease = 0.75 + 0.5 * Math.sin(u * Math.PI)
        t += L / n / (sp * ease)
        pts.push({ x: r1(a[0] + dx * u + nx * bow), y: r1(a[1] + dy * u + ny * bow), t: Math.round(t) })
      }
      t += P.length > 6 ? 2 : 40
    }
    strokes.push({ w: PW, start: Math.round(T), pts })
    T += t + 130 + R() * 120
  }

  const box = (poly: Poly, x0: number, y0: number, w: number, h: number): Poly =>
    poly.map((q) => [x0 + q[0] * w, y0 + q[1] * h])

  const J: Record<string, Poly[]> = {
    ㅁ: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [0, 1],
        [1, 1],
      ],
    ],
    ㄹ: [
      [
        [0, 0],
        [1, 0],
        [1, 0.5],
        [0, 0.5],
        [0, 1],
        [1.05, 1],
      ],
    ],
    ㅋ: [
      [
        [0, 0.02],
        [0.95, 0],
        [0.9, 0.48],
        [0.72, 1],
      ],
      [
        [0.1, 0.5],
        [0.88, 0.5],
      ],
    ],
    ㅅ: [
      [
        [0.55, 0],
        [0.38, 0.5],
        [0, 1],
      ],
      [
        [0.46, 0.42],
        [1, 1],
      ],
    ],
  }

  const syl = (c: string, v: string, x: number, y: number, S: number) => {
    if (v === 'ㅡ') {
      J[c].forEach((p) => add(box(p, x + 0.2 * S, y + 0.06 * S, 0.6 * S, 0.44 * S)))
      add([
        [x + 0.04 * S, y + 0.74 * S],
        [x + 0.96 * S, y + 0.72 * S],
      ])
    } else {
      const cw = v === 'ㅔ' ? 0.4 : 0.46
      J[c].forEach((p) => add(box(p, x + 0.06 * S, y + 0.2 * S, cw * S, 0.6 * S)))
      if (v === 'ㅣ') {
        add([
          [x + 0.74 * S, y + 0.06 * S],
          [x + 0.75 * S, y + 0.96 * S],
        ])
      }
      if (v === 'ㅏ') {
        add([
          [x + 0.68 * S, y + 0.06 * S],
          [x + 0.69 * S, y + 0.96 * S],
        ])
        add([
          [x + 0.7 * S, y + 0.5 * S],
          [x + 0.9 * S, y + 0.49 * S],
        ])
      }
      if (v === 'ㅔ') {
        add([
          [x + 0.52 * S, y + 0.47 * S],
          [x + 0.68 * S, y + 0.47 * S],
        ])
        add([
          [x + 0.68 * S, y + 0.06 * S],
          [x + 0.69 * S, y + 0.94 * S],
        ])
        add([
          [x + 0.88 * S, y + 0.02 * S],
          [x + 0.89 * S, y + 0.98 * S],
        ])
      }
    }
    T += 200
  }

  syl('ㅁ', 'ㅔ', 105, 52, 66)
  syl('ㄹ', 'ㅣ', 171, 52, 66)
  T += 250
  syl('ㅋ', 'ㅡ', 26, 160, 58)
  syl('ㄹ', 'ㅣ', 84, 160, 58)
  syl('ㅅ', 'ㅡ', 142, 160, 58)
  syl('ㅁ', 'ㅏ', 200, 160, 58)
  syl('ㅅ', 'ㅡ', 258, 160, 58)
  T += 300

  const heart: Poly = []
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2
    const hx = 16 * Math.pow(Math.sin(t), 3)
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    heart.push([171 + hx * 3.1, 312 + hy * 3.1])
  }
  add(heart)

  cached = strokes
  return cloneLetter(strokes)
}

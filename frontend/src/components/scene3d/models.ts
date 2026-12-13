// 여러 장면이 같이 쓰는 모델: 편지, 산타, 순록, 썰매. 시안 Scene3D.dc.html의 build()에서 옮겼다.
// 순록은 빨간 코가 없는 일반 순록이다.

import * as T from 'three'
import { C, type Kit, type Vec3 } from './kit'

export type Models = ReturnType<typeof createModels>

export function createModels(k: Kit) {
  const { PI, M, GOLD, G, put, group, limb, ring, tube } = k

  const letter = (parent: T.Object3D, p: Vec3, r?: Vec3 | null, s?: number) => {
    const l = group(parent, p)
    if (r) l.rotation.set(r[0], r[1], r[2])
    l.scale.setScalar(s ?? 1)
    put(l, G.box, C.snow, null, [0.36, 0.24, 0.035])
    put(l, G.cyl, C.red, [0, -0.01, 0.02], [0.045, 0.02, 0.045], [PI / 2, 0, 0])
    put(l, G.box, 0xcfc2aa, [-0.088, 0.05, 0.019], [0.2, 0.012, 0.004], [0, 0, -0.52])
    put(l, G.box, 0xcfc2aa, [0.088, 0.05, 0.019], [0.2, 0.012, 0.004], [0, 0, 0.52])
    return l
  }

  /** seated: 썰매에 앉은 자세(다리 없음). userData.arms에 두 팔 그룹이 있다. */
  const santa = (seated: boolean) => {
    const s = group()
    put(s, G.sph, C.red, [0, 0.56, 0], [0.5, 0.56, 0.5])
    ring(s, 0.455, 0.06, C.dark, [0, 0.46, 0], [0, 1, 0])
    put(s, G.box, GOLD, [0.49, 0.46, 0], [0.07, 0.15, 0.17])
    ring(s, 0.4, 0.085, C.snow, [0, 0.15, 0], [0, 1, 0])
    put(s, G.sph, C.skin, [0.06, 1.2, 0], 0.27)
    put(s, G.sph, C.snow, [0.13, 1.04, 0], [0.25, 0.27, 0.28])
    put(s, G.sph, C.snow, [0.3, 1.13, 0.075], [0.07, 0.05, 0.1])
    put(s, G.sph, C.snow, [0.3, 1.13, -0.075], [0.07, 0.05, 0.1])
    put(s, G.sph, 0xe8a387, [0.33, 1.19, 0], 0.052)
    put(s, G.sph, C.dark, [0.285, 1.27, 0.1], 0.03)
    put(s, G.sph, C.dark, [0.285, 1.27, -0.1], 0.03)
    ring(s, 0.245, 0.075, C.snow, [0.03, 1.38, 0], [-0.12, 1, 0])
    put(s, G.cone, C.red, [-0.02, 1.6, 0], [0.24, 0.44, 0.24], [0, 0, 0.22])
    put(s, G.cone, C.red, [-0.17, 1.77, 0], [0.13, 0.34, 0.13], [0, 0, 1.15])
    put(s, G.sph, C.snow, [-0.35, 1.85, 0], 0.095)
    const arms: T.Group[] = []
    ;[1, -1].forEach((z) => {
      const a = group(s, [0.04, 0.92, 0.42 * z])
      const hand: Vec3 = seated ? [0.46, -0.2, -0.1 * z] : [0.16, -0.42, 0.14 * z]
      limb(a, [0, 0, 0], hand, 0.115, C.red)
      ring(a, 0.12, 0.045, C.snow, [hand[0] * 0.86, hand[1] * 0.86, hand[2] * 0.86], hand)
      put(a, G.sph, 0x274684, [hand[0] * 1.12, hand[1] * 1.12, hand[2] * 1.12], 0.125)
      arms.push(a)
    })
    if (!seated) {
      ;[1, -1].forEach((z) => {
        limb(s, [0.04, 0.2, 0.2 * z], [0.06, -0.2, 0.22 * z], 0.14, C.red)
        ring(s, 0.15, 0.05, C.snow, [0.06, -0.16, 0.22 * z], [0, 1, 0])
        put(s, G.sph, C.dark, [0.13, -0.32, 0.22 * z], [0.24, 0.13, 0.16])
      })
    }
    s.userData.arms = arms
    return s
  }

  /** userData.legs에 다리 그룹 네 개가 있다. */
  const deer = (alt: boolean) => {
    const d = group()
    const fur = alt ? 0x9a6a47 : C.fur
    limb(d, [-0.36, 0.78, 0], [0.34, 0.82, 0], 0.27, fur)
    put(d, G.sph, C.furL, [0.42, 0.84, 0], [0.24, 0.28, 0.25])
    limb(d, [0.4, 0.95, 0], [0.6, 1.3, 0], 0.15, fur)
    put(d, G.sph, fur, [0.7, 1.42, 0], [0.22, 0.19, 0.185])
    put(d, G.sph, C.furL, [0.88, 1.36, 0], [0.14, 0.11, 0.125])
    put(d, G.sph, 0x3a2418, [1.0, 1.39, 0], 0.05)
    put(d, G.sph, C.snow, [-0.62, 0.92, 0], 0.09)
    ring(d, 0.2, 0.036, C.red, [0.5, 1.12, 0], [0.5, 0.87, 0])
    put(d, G.sph, GOLD, [0.63, 0.97, 0], 0.058)
    ring(d, 0.285, 0.03, GOLD, [-0.02, 0.8, 0], [1, 0.05, 0])
    const legs: T.Group[] = []
    ;[1, -1].forEach((z) => {
      put(d, G.sph, C.dark, [0.8, 1.48, 0.135 * z], 0.03)
      put(d, G.cone, fur, [0.58, 1.56, 0.2 * z], [0.055, 0.2, 0.04], [0.95 * z, 0, 0])
      limb(d, [0.62, 1.56, 0.09 * z], [0.5, 1.98, 0.27 * z], 0.032, C.antler)
      limb(d, [0.572, 1.728, 0.162 * z], [0.74, 1.86, 0.26 * z], 0.026, C.antler)
      limb(d, [0.53, 1.875, 0.225 * z], [0.68, 2.1, 0.37 * z], 0.026, C.antler)
      limb(d, [0.5, 1.98, 0.27 * z], [0.34, 2.16, 0.36 * z], 0.026, C.antler)
      limb(d, [0.5, 1.98, 0.27 * z], [0.52, 2.22, 0.3 * z], 0.024, C.antler)
      ;[0.3, -0.3].forEach((x) => {
        const l = group(d, [x, 0.66, 0.15 * z])
        limb(l, [0, 0, 0], [0, -0.52, 0], 0.065, fur)
        put(l, G.cyl, C.dark, [0, -0.6, 0], [0.075, 0.1, 0.075])
        legs.push(l)
      })
    })
    d.userData.legs = legs
    return d
  }

  const sleigh = () => {
    const s = group()
    const sh = new T.Shape()
    sh.moveTo(-1.2, 0.32)
    sh.lineTo(0.8, 0.32)
    sh.quadraticCurveTo(1.3, 0.32, 1.36, 0.9)
    sh.quadraticCurveTo(1.38, 1.22, 1.12, 1.18)
    sh.quadraticCurveTo(1.12, 0.86, 0.7, 0.8)
    sh.lineTo(-0.2, 0.8)
    sh.quadraticCurveTo(-0.5, 0.82, -0.62, 1.1)
    sh.quadraticCurveTo(-0.8, 1.5, -1.2, 1.42)
    sh.quadraticCurveTo(-1.42, 1.36, -1.34, 0.9)
    sh.quadraticCurveTo(-1.3, 0.5, -1.2, 0.32)
    const side = new T.ExtrudeGeometry(sh, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 14,
    })
    put(s, side, C.red, [0, 0, 0.42])
    put(s, side, C.red, [0, 0, -0.49])
    put(s, G.box, C.redD, [-0.2, 0.42, 0], [2.3, 0.18, 0.9])
    put(s, G.box, C.redD, [-1.22, 0.86, 0], [0.12, 1.0, 0.9], [0, 0, 0.1])
    put(s, G.box, C.redD, [1.14, 0.68, 0], [0.12, 0.72, 0.9], [0, 0, -0.32])
    put(s, G.box, C.wood, [0.05, 0.54, 0], [0.72, 0.12, 0.84])
    ;[1, -1].forEach((z) => {
      put(s, G.box, GOLD, [-0.2, 0.37, 0.545 * z], [2.0, 0.05, 0.03])
      ring(s, 0.13, 0.028, GOLD, [-0.95, 0.98, 0.54 * z], [0, 0, 1])
      tube(
        s,
        [
          [-1.5, 0.3, 0.4 * z],
          [-1.35, 0.08, 0.4 * z],
          [-0.6, 0.04, 0.4 * z],
          [0.9, 0.04, 0.4 * z],
          [1.4, 0.1, 0.4 * z],
          [1.72, 0.4, 0.4 * z],
          [1.66, 0.72, 0.4 * z],
          [1.45, 0.74, 0.4 * z],
        ],
        0.045,
        GOLD,
        40,
      )
      ;[-0.9, 0, 0.8].forEach((x) => limb(s, [x, 0.06, 0.4 * z], [x, 0.34, 0.4 * z], 0.03, GOLD))
    })
    // 선물 자루와 편지
    put(s, G.sph, 0x8a5a3a, [-0.72, 0.95, 0], [0.42, 0.48, 0.4])
    ring(s, 0.16, 0.04, GOLD, [-0.72, 1.38, 0], [0, 1, 0])
    put(s, G.sph, 0x8a5a3a, [-0.72, 1.46, 0], [0.2, 0.1, 0.2])
    letter(s, [-0.62, 1.56, 0.1], [0, 0.5, 0.25], 1.0)
    letter(s, [-0.86, 1.54, -0.08], [0, -0.4, -0.3], 0.95)
    return s
  }

  /** 썰매 + 앉은 산타 + 순록 두 마리 + 고삐. userData.deer에 순록 두 마리가 있다. */
  const rig = () => {
    const r = group()
    const sl = sleigh()
    sl.position.x = -1.45
    r.add(sl)
    const sa = santa(true)
    sa.position.set(-1.4, 0.6, 0)
    r.add(sa)
    const d1 = deer(false)
    d1.position.set(1.5, 0, 0.42)
    r.add(d1)
    const d2 = deer(true)
    d2.position.set(1.64, 0, -0.42)
    r.add(d2)
    const thin = M(C.gold, { emissive: C.gold, emissiveIntensity: 0.3 })
    ;[
      [1, 1.5],
      [-1, 1.64],
    ].forEach((q) => {
      tube(
        r,
        [
          [-0.86, 1.3, 0.32 * q[0]],
          [0.4, 1.02, 0.38 * q[0]],
          [q[1] + 0.42, 1.12, 0.42 * q[0]],
        ],
        0.016,
        thin,
        16,
      ).castShadow = false
    })
    r.userData = { deer: [d1, d2], santa: sa }
    return r
  }

  /** 순록 다리를 달리는 모양으로 움직인다. amp가 0이면 서 있는다. */
  const gallop = (r: T.Group, t: number, amp: number) => {
    ;(r.userData.deer as T.Group[]).forEach((d, i) => {
      ;(d.userData.legs as T.Group[]).forEach((l, j) => {
        l.rotation.z = Math.sin(t * 8 + i * 1.3 + (j % 2 ? PI : 0)) * amp
      })
      d.position.y = Math.sin(t * 8 + i * 1.3) * 0.04 * (amp / 0.6)
    })
  }

  return { letter, santa, deer, sleigh, rig, gallop }
}

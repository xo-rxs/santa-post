// 움직이는 3D 장면들. 시안 design/source/Scene3D.dc.html의 build()에서 장면별로 옮겼다.
// 마을·창밖 풍경(정지 장면)은 villageScene.ts에 있다.

import * as T from 'three'
import { buildGlobe } from './globe'
import { C, createKit, fitCamera, type Kit } from './kit'
import { createModels, type Models } from './models'
import type { BuildOptions, BuiltScene, SceneName } from './types'

type Builder = (k: Kit, m: Models, o: BuildOptions, scene: T.Scene, cam: T.PerspectiveCamera) => Omit<BuiltScene, 'scene' | 'cam'>

/** 랜딩: 산타 썰매와 순록 두 마리 */
const sleigh: Builder = (k, m, o, scene, cam) => {
  const { M, G, put, group, halo, lights } = k
  const root = group(scene)
  const r = m.rig()
  r.position.set(0.15, -1.15, 0)
  root.add(r)
  lights(scene, { shadow: 4, keyP: [2, 6, 6] })
  if (o.moon) fitCamera(cam, [0.75, 0.55, 0], [3.7, 2.15], [0.5, 0.2, 1], 24)
  else fitCamera(cam, [0, 0.05, 0], [3.0, 1.6], [0.5, 0.2, 1], 24)
  if (o.moon) {
    cam.updateMatrixWorld()
    const mp = new T.Vector3(0.6, 0.5, 0.985).unproject(cam)
    const md = mp.distanceTo(cam.position)
    put(scene, G.sph, M(0xf6f2ea, { emissive: 0xf6f2ea, emissiveIntensity: 0.9 }), [mp.x, mp.y, mp.z], md * 0.034).castShadow = false
    halo(scene, [mp.x, mp.y, mp.z + 0.5], md * 0.22, 0xbfd2ff, 0.4)
  }
  return {
    update: (t) => {
      r.position.y = -1.15 + Math.sin(t * 1.5) * 0.09
      r.rotation.z = 0.07 + Math.sin(t * 1.5 + 1) * 0.025
      m.gallop(r, t, 0.6)
      root.rotation.y = -0.2 + Math.sin(t * 0.45) * 0.12 + o.input.ux
      root.rotation.x = o.input.uy
    },
  }
}

/** 추리 결과: 손 흔드는 산타(reveal) / 뒤돌아선 산타(secret) */
const santa: Builder = (k, m, o, scene, cam) => {
  const { PI, G, put, group, lights } = k
  const root = group(scene)
  const s = m.santa(false)
  s.position.y = -0.7
  root.add(s)
  put(root, G.sph, C.ice, [0, -1.47, 0], [1.25, 0.4, 1.25])
  const secret = o.variant === 'secret'
  if (secret) {
    put(s, G.sph, 0x8a5a3a, [-0.5, 0.78, 0.1], [0.36, 0.44, 0.36])
    m.letter(s, [-0.48, 1.22, 0.14], [0, 0.4, 0.2], 0.9)
  }
  lights(scene, { shadow: 3, hemi: secret ? 0.55 : 0.85, key: secret ? 0.75 : 1.2 })
  fitCamera(cam, [0, 0.2, 0], [1.05, 1.42], [0.2, 0.14, 1], 24)
  const base = secret ? PI * 0.68 : -PI / 2 + 0.22
  const arms = s.userData.arms as T.Group[]
  return {
    fade: [0.5, 0.46, 0.62, 0.6, 0.72],
    update: (t) => {
      root.rotation.y = base + Math.sin(t * 0.7) * 0.12 + o.input.ux
      root.rotation.x = o.input.uy * 0.5
      s.position.y = -0.7 + Math.abs(Math.sin(t * 2.2)) * (secret ? 0.01 : 0.05)
      if (!secret) arms[0].rotation.x = -2.2 + Math.sin(t * 5) * 0.28
    },
  }
}

/** 편지함 생성 완료: 눈 쌓인 우체통 */
const mailbox: Builder = (k, m, o, scene, cam) => {
  const { PI, GOLD, G, put, group, lights } = k
  const root = group(scene)
  put(root, G.sph, C.ice, [0, -0.1, 0], [1.75, 0.34, 1.75])
  put(root, G.cyl, C.wood, [0, 0.7, 0], [0.09, 1.1, 0.09])
  const sh = new T.Shape()
  sh.moveTo(-0.4, 0)
  sh.lineTo(0.4, 0)
  sh.lineTo(0.4, 0.38)
  sh.absarc(0, 0.38, 0.4, 0, PI, false)
  sh.lineTo(-0.4, 0)
  put(
    root,
    new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 }),
    C.red,
    [0, 1.2, -0.55],
  )
  put(root, new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 20 }), C.redD, [0, 1.235, 0.575], [0.86, 0.86, 1])
  put(root, G.box, C.navy, [0, 1.72, 0.62], [0.5, 0.075, 0.03])
  put(root, G.sph, GOLD, [0, 1.42, 0.64], 0.05)
  m.letter(root, [0.03, 1.72, 0.74], [-PI / 2 + 0.12, 0, 0.1], 1.25)
  put(root, G.sph, C.snow, [0, 2.0, 0], [0.42, 0.13, 0.64])
  ;[-0.36, 0.02, 0.38].forEach((z, i) => put(root, G.sph, C.snow, [i === 1 ? 0.05 : -0.04, 2.04, z], [0.3, 0.14, 0.24]))
  put(root, G.box, GOLD, [0.47, 1.72, -0.12], [0.04, 0.56, 0.06])
  put(root, G.box, GOLD, [0.47, 1.9, 0.07], [0.04, 0.2, 0.32])
  m.letter(root, [0.85, 0.3, 0.75], [-PI / 2 + 0.25, 0, 0.6], 1.1)
  m.letter(root, [-0.8, 0.29, 0.9], [-PI / 2 + 0.2, 0, -0.5], 1.0)
  lights(scene, { shadow: 3, target: [0, 1, 0], keyP: [3, 7, 5] })
  fitCamera(cam, [0, 1.08, 0], [1.5, 1.3], [0.7, 0.28, 1], 24)
  return {
    fade: [0.5, 0.46, 0.62, 0.6, 0.72],
    update: (t) => {
      root.rotation.y = -0.15 + Math.sin(t * 0.6) * 0.2 + o.input.ux
      root.rotation.x = o.input.uy * 0.5
    },
  }
}

/** 굴뚝 도착: 지붕 위 썰매, 굴뚝으로 들어가는 편지 */
const arrival: Builder = (k, m, o, scene, cam) => {
  const { PI, M, GOLD, LIT, G, V, put, group, ring, prism, halo, lights, pine, lamp } = k
  const root = group(scene)
  put(root, G.sph, C.ice, [0, -2.2, 0], [5.2, 2.3, 4])
  put(root, G.box, C.wall, [0, 0.65, 0], [3.4, 1.3, 2.2])
  put(root, prism(1.26, 0.8, 3.7, 0.03), 0x1a2f5e, [0, 1.3, 0], null, [0, PI / 2, 0])
  put(root, prism(1.12, 0.71, 3.76, 0.09), C.snow, [0, 1.46, 0], null, [0, PI / 2, 0])
  put(root, G.box, C.snow, [-0.3, 2.14, 0], [2.9, 0.12, 0.5])
  put(root, G.box, C.wood, [-0.2, 0.42, 1.115], [0.5, 0.84, 0.05])
  put(root, G.sph, GOLD, [-0.04, 0.42, 1.15], 0.035)
  ring(root, 0.14, 0.045, C.pine, [-0.2, 0.62, 1.16], [0, 0, 1])
  put(root, G.sph, C.red, [-0.2, 0.49, 1.19], 0.04)
  ;[-1.1, 0.85].forEach((x) => {
    put(root, G.box, C.snow, [x, 0.72, 1.105], [0.5, 0.5, 0.04])
    put(root, G.box, LIT, [x, 0.72, 1.12], [0.42, 0.42, 0.04])
    put(root, G.box, C.wall, [x, 0.72, 1.13], [0.035, 0.42, 0.03])
    put(root, G.box, C.wall, [x, 0.72, 1.13], [0.42, 0.035, 0.03])
    halo(root, [x, 0.72, 1.3], 1.9, 0xf5c451, 0.5)
  })
  // 굴뚝
  put(root, G.box, 0x8c4a3c, [1.3, 2.05, -0.15], [0.5, 1.2, 0.5])
  put(root, G.box, C.snow, [1.3, 2.68, -0.15], [0.6, 0.1, 0.6])
  put(root, G.box, 0x1a0f0a, [1.3, 2.735, -0.15], [0.36, 0.02, 0.36])
  const r = m.rig()
  r.scale.setScalar(0.5)
  r.position.set(-0.5, 2.19, 0)
  root.add(r)
  const p1 = pine(1.3)
  p1.position.set(-2.75, 0, 0.5)
  root.add(p1)
  const p2 = pine(1.0)
  p2.position.set(2.65, 0, -0.4)
  root.add(p2)
  lamp(root, [2.15, 0.02, 1.5])
  const ls = [0, 1, 2].map(() => m.letter(root, [0, 0, 0], null, 0.9))
  const spark = M(C.gold, { emissive: C.gold, emissiveIntensity: 1 })
  const sp = [0, 1, 2, 3, 4, 5].map((i) =>
    put(root, G.sph, spark, [1.3 + Math.cos(i * 1.05) * 0.55, 3.0 + (i % 3) * 0.22, -0.15 + Math.sin(i * 1.05) * 0.5], 0.04),
  )
  // 편지가 썰매(A)에서 포물선(B)을 그리며 굴뚝(D)으로 들어간다.
  const A = V([-1.95, 3.05, 0.05])
  const B = V([0.1, 4.5, 0.3])
  const D = V([1.3, 2.78, -0.15])
  lights(scene, { shadow: 5, target: [0, 1.5, 0], keyP: [4, 8, 6], sky: 0xa9beff, hemi: 0.75 })
  fitCamera(cam, [0, 1.85, 0], [2.95, 2.25], [0.38, 0.2, 1], 26)
  return {
    fade: [0.5, 0.42, 0.78, 0.6, 0.66],
    update: (t) => {
      root.rotation.y = -0.1 + Math.sin(t * 0.5) * 0.1 + o.input.ux
      root.rotation.x = o.input.uy * 0.5
      m.gallop(r, t * 0.12, 0.1)
      ls.forEach((l, i) => {
        const u = (t * 0.3 + i / 3) % 1
        const w = 1 - u
        l.position.set(
          w * w * A.x + 2 * w * u * B.x + u * u * D.x,
          w * w * A.y + 2 * w * u * B.y + u * u * D.y,
          w * w * A.z + 2 * w * u * B.z + u * u * D.z,
        )
        l.rotation.set(u * 4, u * 6 + i, 0.3)
        l.scale.setScalar(0.9 * Math.min(1, u / 0.12, (1 - u) / 0.12))
      })
      sp.forEach((s, i) => s.scale.setScalar(0.04 * (0.4 + Math.abs(Math.sin(t * 2.4 + i * 1.7)))))
    },
  }
}

/** 카카오 로그인: 북극 우체국과 손 흔드는 산타 */
const postoffice: Builder = (k, m, o, scene, cam) => {
  const { PI, GOLD, G, put, group, lights, house, pine, lamp } = k
  const root = group(scene)
  put(root, G.sph, C.ice, [0, -1.6, 0], [4.2, 1.7, 3.2])
  const po = house({ w: 1.5, d: 1.2, h: 0.95, rh: 0.8, wall: 0xefe4cf, roof: C.red, snowK: 0.55, win: [[-0.48, 0.56], [0.48, 0.56]], chim: true, chimC: 0xb93840, sideWin: true })
  put(po, G.cyl, C.snow, [-1.08, 0.95, 0.3], [0.03, 1.9, 0.03])
  put(po, G.box, GOLD, [-0.84, 1.7, 0.3], [0.46, 0.3, 0.04])
  m.letter(po, [0, 0.77, 0.64], null, 0.8)
  po.scale.setScalar(1.5)
  po.position.set(-0.35, -0.1, 0)
  po.rotation.y = 0.14
  root.add(po)
  const s = m.santa(false)
  s.scale.setScalar(0.5)
  s.position.set(1.3, 0.15, 0.95)
  s.rotation.y = -PI / 2 + 0.3
  root.add(s)
  const p1 = pine(1.2)
  p1.position.set(2.0, -0.13, -0.6)
  root.add(p1)
  const p2 = pine(0.9)
  p2.position.set(-2.45, -0.24, -0.5)
  root.add(p2)
  lamp(root, [2.1, -0.17, 0.75])
  m.letter(root, [0.3, 0.07, 1.35], [-PI / 2 + 0.25, 0, 0.5], 0.9)
  lights(scene, { shadow: 5, target: [0, 1.2, 0], keyP: [4, 8, 6], sky: 0xa9beff, hemi: 0.75 })
  fitCamera(cam, [-0.1, 1.25, 0], [2.8, 1.75], [0.38, 0.2, 1], 26)
  const arms = s.userData.arms as T.Group[]
  return {
    fade: [0.5, 0.44, 0.78, 0.62, 0.66],
    update: (t) => {
      root.rotation.y = -0.12 + Math.sin(t * 0.5) * 0.1 + o.input.ux
      root.rotation.x = o.input.uy * 0.5
      s.position.y = 0.15 + Math.abs(Math.sin(t * 2.2)) * 0.03
      arms[0].rotation.x = -2.2 + Math.sin(t * 5) * 0.28
    },
  }
}

const builders: Record<SceneName, Builder> = { sleigh, santa, mailbox, arrival, postoffice, globe: buildGlobe }

export function buildScene(name: SceneName, o: BuildOptions): BuiltScene {
  const k = createKit()
  const m = createModels(k)
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(26, o.w / o.h, 0.1, 200)
  return { scene, cam, ...builders[name](k, m, o, scene, cam) }
}

export { createRenderer } from './kit'

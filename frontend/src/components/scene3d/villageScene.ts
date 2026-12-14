// 눈 내린 밤 마을(정지 장면). 시안 Scene3D의 `village` / `window` 장면.
// 움직이지 않으므로 한 번만 그려 2D 캔버스로 돌려주고, WebGL 컨텍스트는 바로 놓는다.
// 창문(window) 장면은 김에 쓴 글씨가 잘 보이도록 조명을 낮추고 아래쪽을 더 어둡게 덮는다.

import * as T from 'three'
import { C, createKit, createRenderer, type Vec3 } from './kit'
import { drawSky } from './sky'

export type VillageVariant = 'village' | 'window'

const cache = new Map<string, HTMLCanvasElement>()

/** pw×ph 픽셀 크기로 그린 장면. 같은 크기는 한 번만 그린다. */
export function renderVillage(variant: VillageVariant, pw: number, ph: number): HTMLCanvasElement {
  const key = `${variant}:${pw}x${ph}`
  const hit = cache.get(key)
  if (hit) return hit

  const win = variant === 'window'
  const k = createKit()
  const { M, G, put, group, ring, house, pine, lamp, halo, lights, PI } = k
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(30, pw / ph, 0.1, 200)

  const far = M(0x1b3569, { roughness: 1 })
  put(scene, G.sph, far, [-5, -2.2, -7], [8, 3.6, 4])
  put(scene, G.sph, far, [6, -2.6, -8], [9, 4.2, 4])
  put(scene, G.sph, C.ice, [0, -5.9, 0.5], [13, 6, 7])
  put(scene, G.sph, 0xedf1f8, [-3.6, -2.72, 3.3], [5, 3, 3])
  put(scene, G.sph, 0xedf1f8, [4.2, -2.78, 3.7], [5, 3, 3])

  const a = house({ w: 1.7, d: 1.4, h: 1.05, rh: 0.95, wall: C.wall, roof: 0x1a2f5e, win: [[-0.5, 0.62], [0.5, 0.62]], chim: true, sideWin: true })
  a.position.set(0.1, 0, 0)
  a.rotation.y = -0.28
  scene.add(a)
  const b = house({ w: 1.25, d: 1.1, h: 0.85, rh: 0.75, wall: 0x38599f, roof: 0x1a2f5e, win: [[0.33, 0.5]], doorX: -0.25, sideWin: true })
  b.position.set(-2.55, -0.04, 0.7)
  b.rotation.y = 0.32
  scene.add(b)
  const c = house({ w: 1.15, d: 1.0, h: 0.8, rh: 0.7, wall: C.wall, roof: 0x1a2f5e, win: [[-0.3, 0.48]], doorX: 0.24, chim: true })
  c.position.set(2.65, -0.04, 0.9)
  c.rotation.y = -0.42
  scene.add(c)

  const pines: [number, number, number, number][] = [
    [-1.35, 0, 0.2, 1.0],
    [1.5, 0, -0.7, 1.4],
    [3.85, -0.12, 0.5, 0.85],
    [-3.9, -0.12, 0.1, 0.95],
    [-1.75, -0.02, 1.7, 0.6],
    [0.2, 0, -1.6, 1.25],
  ]
  pines.forEach((q) => {
    const p = pine(q[3])
    p.position.set(q[0], q[1], q[2])
    scene.add(p)
  })
  lamp(scene, [1.3, 0, 1.75])

  // 눈사람
  const sm = group(scene, [-0.55, 0.02, 1.9])
  put(sm, G.sph, C.snow, [0, 0.2, 0], 0.22)
  put(sm, G.sph, C.snow, [0, 0.5, 0], 0.16)
  put(sm, G.sph, C.snow, [0, 0.72, 0], 0.115)
  put(sm, G.cone, 0xe98a3c, [0.03, 0.72, 0.14], [0.025, 0.12, 0.025], [PI / 2, 0, 0])
  ring(sm, 0.12, 0.035, C.red, [0, 0.61, 0], [0, 1, 0])

  const glows: Vec3[] = [
    [0.1, 0.5, 1.3],
    [-2.4, 0.4, 1.7],
    [2.5, 0.4, 1.8],
  ]
  glows.forEach((q) => {
    const pl = new T.PointLight(0xf5c451, win ? 0.45 : 0.8, 3.4)
    pl.position.set(q[0], q[1], q[2])
    scene.add(pl)
  })
  lights(
    scene,
    win
      ? { sky: 0x7f9be0, ground: 0x101a3c, hemi: 0.2, keyC: 0xc4d4ff, key: 0.22, keyP: [5, 8, 4], shadow: 7, rim: 0.2 }
      : { sky: 0x8fa9e8, ground: 0x22346b, hemi: 0.72, keyC: 0xdce7ff, key: 0.95, keyP: [5, 8, 4], shadow: 7, rim: 0.4 },
  )

  if (win) {
    cam.position.set(0.5, 2.75, 13.5)
    cam.lookAt(0.15, 2.55, 0)
    // 달
    put(scene, G.sph, M(0xf6f2ea, { emissive: 0xf6f2ea, emissiveIntensity: 0.95 }), [2.7, 6.9, -6], 0.72).castShadow = false
    halo(scene, [2.7, 6.9, -5.6], 5, 0xbfd2ff, 0.42)
  } else {
    cam.position.set(0, 2.4, 13.2)
    cam.lookAt(0, 2.25, 0)
  }
  cam.updateProjectionMatrix()

  const out = document.createElement('canvas')
  out.width = pw
  out.height = ph
  const ctx = out.getContext('2d')!
  if (win) drawSky(ctx, pw, ph)

  const r = createRenderer(pw, ph)
  try {
    r.render(scene, cam)
    ctx.drawImage(r.domElement, 0, 0)
    if (win) {
      // 눈밭이 밝아 글씨가 묻히는 아래쪽 절반을 남색으로 덮는다.
      const gr = ctx.createLinearGradient(0, ph * 0.48, 0, ph)
      gr.addColorStop(0, 'rgba(8,18,38,0)')
      gr.addColorStop(1, 'rgba(8,18,38,0.5)')
      ctx.fillStyle = gr
      ctx.fillRect(0, ph * 0.48, pw, ph * 0.52)
    }
  } finally {
    r.dispose()
    r.forceContextLoss()
  }
  cache.set(key, out)
  return out
}

// 점 지구본: 북극 우체국, 우리 집, 썰매 경로. 시안 Scene3D.dc.html의 `globe` 장면.
// 위치 요청·북극 적재 중·비행 중 화면이 쓴다.

import * as T from 'three'
import { C, type Kit, type Vec3 } from './kit'
import { isLand } from './landMask'
import type { Models } from './models'
import { GLOBE_K0, GLOBE_K_MAX, GLOBE_K_MIN, type BuildOptions, type BuiltScene } from './types'

/** 북극 우체국 위도 */
const LAT0 = 79
/** 경로가 옆으로 휘는 정도(경도) */
const BOW = 48
/** 남은 경로 금색 점 개수 */
const K = 34
/** 지나온 경로 빨간 실선 마디 수 */
const SEG = 80
const DOTS = 7200
/** 편지가 이만큼이면 썰매의 짐이 가장 커진다 */
const FULL_LOAD = 50
/** 적재 애니메이션: 편지 한 통이 도는 주기(초), 그중 날아가는 시간의 비율, 날아가는 편지의 크기 */
const MAIL_CYCLE = 2.4
const MAIL_FLY = 0.55
const MAIL_SIZE = 0.135

export function buildGlobe(
  k: Kit,
  m: Models,
  o: BuildOptions,
  scene: T.Scene,
  cam: T.PerspectiveCamera,
): Omit<BuiltScene, 'scene' | 'cam'> {
  const { PI, UP, M, GOLD, G, put, group, halo, lights, house } = k
  const LON = o.homeLon
  const LAT1 = o.homeLat
  const input = o.input

  const root = group(scene)
  const gl = group(root)
  put(gl, new T.SphereGeometry(1, 64, 48), M(C.blue, { roughness: 0.9, emissive: 0x0b1d49, emissiveIntensity: 0.6 })).castShadow = false

  // 피보나치 구면 배치로 점을 찍고 육지·바다로 나눈다.
  const land: T.Vector3[] = []
  const sea: T.Vector3[] = []
  for (let i = 0; i < DOTS; i++) {
    const y = 1 - (2 * (i + 0.5)) / DOTS
    const rr = Math.sqrt(1 - y * y)
    const th = i * 2.399963229728653
    const v = new T.Vector3(rr * Math.cos(th), y, rr * Math.sin(th))
    const lat = (Math.asin(y) * 180) / PI
    const lon = (Math.atan2(v.x, v.z) * 180) / PI
    ;(isLand(lat, lon) ? land : sea).push(v)
  }
  const dummy = new T.Object3D()
  const inst = (pts: T.Vector3[], geo: T.BufferGeometry, mat: T.Material, lift: number) => {
    const im = new T.InstancedMesh(geo, mat, pts.length)
    pts.forEach((p, i) => {
      dummy.position.copy(p).multiplyScalar(lift)
      dummy.lookAt(p.x * 2, p.y * 2, p.z * 2)
      dummy.updateMatrix()
      im.setMatrixAt(i, dummy.matrix)
    })
    gl.add(im)
    return im
  }
  const bump = new T.SphereGeometry(0.0128, 8, 6)
  bump.scale(1, 1, 0.5)
  inst(land, bump, M(0xe6edfb, { emissive: 0x7c9ce0, emissiveIntensity: 0.4 }), 1.002)
  inst(sea, new T.CircleGeometry(0.0058, 8), M(0x4168bd, { emissive: 0x2a4c9c, emissiveIntensity: 0.6 }), 1.003)

  const ll = (lat: number, lon: number, r = 1) => {
    const a = (lat * PI) / 180
    const b = (lon * PI) / 180
    return new T.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(r)
  }
  const latAt = (u: number) => LAT0 - u * (LAT0 - LAT1)
  const lonAt = (u: number) => LON + BOW * Math.sin(PI * u)
  /** 경로 위의 점. 직선 대신 옆으로 휘고 가운데가 떠 있다. */
  const pathAt = (u: number) => ll(latAt(u), lonAt(u), 1.012 + 0.15 * Math.sin(PI * u))

  // 북극 눈밭과 우체국
  put(gl, G.sph, C.snow, [0, 0.972, 0], [0.33, 0.045, 0.33])
  const po = house({ w: 1.5, d: 1.2, h: 0.95, rh: 0.8, wall: 0xefe4cf, roof: C.red, snowK: 0.55, win: [[-0.48, 0.56], [0.48, 0.56]], chim: true, chimC: 0xb93840 })
  put(po, G.cyl, C.snow, [-1.08, 0.95, 0.3], [0.03, 1.9, 0.03])
  put(po, G.box, GOLD, [-0.84, 1.7, 0.3], [0.46, 0.3, 0.04])
  po.scale.setScalar(0.17)
  po.position.set(0, 1.004, 0)
  gl.add(po)

  // 우리 집과 마커
  const hn = ll(LAT1 - 1.4, LON)
  const hh = house({ w: 1.5, d: 1.2, h: 0.95, rh: 0.85, wall: C.wall, roof: 0x1a2f5e, win: [[-0.48, 0.56], [0.48, 0.56]], chim: true })
  hh.scale.setScalar(0.13)
  hh.position.copy(hn)
  gl.add(hh)
  const hm = group(gl)
  hm.position.copy(hn)
  hm.quaternion.setFromUnitVectors(UP, hn)
  const pulseMat = new T.MeshBasicMaterial({ color: C.gold, transparent: true, depthWrite: false })
  const pulse = put(hm, new T.TorusGeometry(0.15, 0.007, 8, 40), pulseMat, [0, 0.006, 0], null, [PI / 2, 0, 0])
  pulse.castShadow = false
  put(hm, new T.TorusGeometry(0.15, 0.006, 8, 40), new T.MeshBasicMaterial({ color: C.gold }), [0, 0.006, 0], null, [PI / 2, 0, 0]).castShadow = false

  const anchor = (parent: T.Object3D, y: number) => {
    const a = new T.Object3D()
    a.position.set(0, y, 0)
    parent.add(a)
    return a
  }
  const labels = [
    { at: anchor(po, 2.3), text: '북극 우체국', dy: -14, c: '#E5484D' },
    { at: anchor(hh, -0.25), text: '우리 집', dy: 16, c: '#F5C451' },
  ]

  // 남은 경로(금색 점)와 지나온 경로(빨간 실선)
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.0115, 10, 8), new T.MeshBasicMaterial({ color: C.gold }), K)
  for (let i = 0; i < K; i++) {
    dummy.position.copy(pathAt((K - i - 0.5) / K))
    dummy.quaternion.identity()
    dummy.updateMatrix()
    dots.setMatrixAt(i, dummy.matrix)
  }
  gl.add(dots)
  const cp: T.Vector3[] = []
  for (let i = 0; i <= 48; i++) cp.push(pathAt(i / 48))
  const trail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cp), SEG, 0.009, 8), new T.MeshBasicMaterial({ color: C.red }))
  gl.add(trail)

  // 편지 수가 늘수록 짐이 커진다 (로그 눈금: 1통이 가장 작고 50통부터 가장 크다).
  const load = o.letters === null ? null : Math.min(1, Math.log(o.letters) / Math.log(FULL_LOAD))
  const fly = group(gl)
  const rg = m.rig(load)
  rg.position.x = 0.15
  fly.add(rg)
  fly.scale.setScalar(0.064)
  const loadTop = rg.userData.loadTop as Vec3
  const loadGroup = rg.userData.load as T.Group

  // 적재 애니메이션: 우체국 문에서 나온 편지가 포물선으로 날아 썰매 자루에 들어간다 (loading일 때만).
  const mail = [0, 1, 2].map(() => {
    const l = m.letter(gl, [0, 0, 0], null, MAIL_SIZE)
    put(l, G.box, GOLD, [0, 0, -0.012], [0.43, 0.31, 0.03])
    l.visible = false
    return l
  })
  /** 편지가 자루에 들어갈 때 번쩍이는 빛 */
  const pop = halo(gl, [0, 0, 0], 0.13, C.gold, 0)
  const sA = new T.Vector3()
  const sB = new T.Vector3()
  const sC = new T.Vector3()
  const sU = new T.Vector3()
  const qS = new T.Quaternion()
  const zAx = new T.Vector3(0, 0, 1)

  lights(scene, { hemi: 0.62, key: 1.25, keyP: [-3, 4.5, 6], shadow: 1.5, rim: 0.9, rimP: [4, 1, -3] })

  const first = o.live()
  /** 썰매를 따라가지 않을 때의 배율 (손으로 확대하기 전) */
  const K0 = GLOBE_K0 * o.zoom
  const st = { p: first.mode === 'flight' ? first.progress : 0, lat: o.tilt, lon: LON, k: K0, cy: 0.16 }
  const qI = new T.Quaternion()
  const mB = new T.Matrix4()
  const X = new T.Vector3()
  const Z = new T.Vector3()
  const U = new T.Vector3()
  const R = new T.Vector3()
  const Y = new T.Vector3()
  /** 건물과 썰매를 지구본에 눕히지 않고 화면 쪽으로 세운다 (정면에서 지붕만 보이는 문제 때문). */
  const stand = (obj: T.Object3D, elev: number, fwdLocal?: T.Vector3) => {
    R.copy(obj.position).applyQuaternion(gl.quaternion)
    R.subVectors(cam.position, R).normalize()
    Y.set(0, 1, 0).addScaledVector(R, -R.y).normalize()
    U.copy(R).multiplyScalar(Math.sin(elev)).addScaledVector(Y, Math.cos(elev))
    if (fwdLocal) {
      X.copy(fwdLocal).applyQuaternion(gl.quaternion)
      X.addScaledVector(U, -X.dot(U)).normalize()
      Z.crossVectors(X, U).normalize()
    } else {
      Z.copy(R)
      Z.x += 0.32
      Z.addScaledVector(U, -Z.dot(U)).normalize()
      X.crossVectors(U, Z).normalize()
    }
    obj.quaternion.setFromRotationMatrix(mB.makeBasis(X, U, Z)).premultiply(qI)
  }

  const view = { cx: 0, cy: 0, r: 0 }
  const east = new T.Vector3()
  const tv = Math.tan((20 * PI) / 180)

  const update = (t: number, dt: number) => {
    const q = o.live()
    const fl = q.mode === 'flight'
    const ease = dt ? Math.min(1, dt * 3.5) : 1
    const pT = fl ? Math.max(0, Math.min(1, q.progress)) : 0
    st.p = !dt || Math.abs(pT - st.p) > 0.4 ? pT : st.p + (pT - st.p) * Math.min(1, dt * 8)
    const moving = fl && st.p > 0.004 && st.p < 0.996
    const follow = fl && q.follow
    if (follow) {
      input.ux = 0
      input.uy = 0
      input.uz = 1
    }
    // 만지지 않으면 좌우로 천천히 흔들린다.
    const idle = input.dragging || (input.touched !== undefined && t - input.touched < 4) ? 0 : Math.sin(t * 0.35) * 5
    const tLat = follow ? latAt(st.p) - 4 : o.tilt + input.uy
    const tLon = follow ? lonAt(st.p) : LON - input.ux + idle + (fl ? 8 : 0)
    st.lat += (tLat - st.lat) * ease
    st.lon += (tLon - st.lon) * ease
    st.k += ((follow ? 1.5 : Math.max(GLOBE_K_MIN, Math.min(GLOBE_K_MAX, K0 * input.uz))) - st.k) * ease
    st.cy += ((follow ? 0.04 : 0.16) - st.cy) * ease
    gl.rotation.set((st.lat * PI) / 180, (-st.lon * PI) / 180, 0, 'XYZ')
    gl.updateMatrixWorld()
    qI.copy(gl.quaternion).invert()
    cam.fov = 40
    const d = Math.sqrt(1 + Math.pow(o.h / 2 / (tv * st.k * Math.min(o.w / 2, 0.45 * o.h)), 2))
    cam.position.set(0, st.cy, d)
    cam.lookAt(0, st.cy, 0)
    cam.updateProjectionMatrix()
    stand(po, 0.5)
    stand(hh, 0.5)
    const P = pathAt(st.p)
    const n = P.clone().normalize()
    const fw = moving
      ? pathAt(Math.min(1, st.p + 0.012)).sub(pathAt(Math.max(0, st.p - 0.012)))
      : east.set(1, 0, 0.25).applyQuaternion(qI)
    if (moving) P.addScaledVector(n, Math.sin(t * 2.2) * 0.006)
    fly.position.copy(P)
    stand(fly, 0.55, fw)
    m.gallop(rg, t, moving ? 0.6 : 0)
    // 편지가 우체국 문(sA)에서 자루 위(sB)로 난다. 들어간 직후에는 짐이 살짝 눌렸다 돌아오고 빛이 번쩍인다.
    let squash = 0
    let flash = 0
    if (!fl) {
      sA.set(0, 0.34, 0.7).multiplyScalar(po.scale.x).applyQuaternion(po.quaternion).add(po.position)
      sB.set(loadTop[0] + rg.position.x, loadTop[1], loadTop[2]).multiplyScalar(fly.scale.x).applyQuaternion(fly.quaternion).add(fly.position)
      sU.set(0, 1, 0).applyQuaternion(fly.quaternion)
      sC.addVectors(sA, sB).multiplyScalar(0.5).addScaledVector(sU, 0.14)
    }
    mail.forEach((l, i) => {
      const c = (((t / MAIL_CYCLE + i / 3) % 1) + 1) % 1
      if (fl || c >= MAIL_FLY) {
        l.visible = false
        if (!fl) {
          const v = (c - MAIL_FLY) / (1 - MAIL_FLY)
          squash += Math.sin(v * PI * 3) * Math.pow(1 - v, 3)
          flash = Math.max(flash, Math.pow(1 - v, 5))
        }
        return
      }
      const e = c / MAIL_FLY
      const w = 1 - e
      l.visible = true
      l.position.set(
        w * w * sA.x + 2 * w * e * sC.x + e * e * sB.x,
        w * w * sA.y + 2 * w * e * sC.y + e * e * sB.y,
        w * w * sA.z + 2 * w * e * sC.z + e * e * sB.z,
      )
      l.quaternion.copy(fly.quaternion).multiply(qS.setFromAxisAngle(zAx, 0.5 - e * 4.4 + i * 2.1))
      l.scale.setScalar(MAIL_SIZE * Math.min(1, e / 0.16) * (e > 0.82 ? 1 - ((e - 0.82) / 0.18) * 0.55 : 1))
    })
    loadGroup.scale.set(1 + 0.12 * squash, 1 - 0.16 * squash, 1 + 0.12 * squash)
    pop.visible = !fl && flash > 0.02
    if (pop.visible) {
      pop.position.copy(sB).addScaledVector(sU, 0.012)
      pop.material.opacity = 0.85 * flash
    }
    dots.count = Math.max(0, Math.min(K, K - Math.floor(st.p * K + 0.5)))
    trail.visible = st.p > 0.02
    trail.geometry.setDrawRange(0, Math.floor(st.p * SEG) * 48)
    const u = (t * 0.6) % 1
    pulse.scale.setScalar(1 + u * 0.9)
    pulseMat.opacity = 0.8 * (1 - u)
    const hH = o.h / 2
    const f = hH / tv
    view.r = f / Math.sqrt(d * d - 1)
    view.cx = o.w / 2
    view.cy = hH + ((st.cy * f) / d) * 1.04
  }

  /** 지구본 둘레의 푸른 대기 빛 */
  const back = (ctx: CanvasRenderingContext2D, _pw: number, _ph: number, pr: number) => {
    const x = view.cx * pr
    const y = view.cy * pr
    const r = view.r * pr
    if (!r) return
    const gr = ctx.createRadialGradient(x, y, r * 0.96, x, y, r * 1.22)
    gr.addColorStop(0, 'rgba(86,134,236,0.42)')
    gr.addColorStop(1, 'rgba(86,134,236,0)')
    ctx.fillStyle = gr
    ctx.beginPath()
    ctx.arc(x, y, r * 1.22, 0, 6.2832)
    ctx.fill()
  }

  const pill = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }
  const wp = new T.Vector3()
  /** 우체국·우리 집 이름표. 지구본 뒤로 넘어가면 숨긴다. */
  const over = (ctx: CanvasRenderingContext2D, pw: number, ph: number, pr: number) => {
    ctx.font = 12.5 * pr + 'px Jua, "Gowun Dodum", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    labels.forEach((L) => {
      L.at.getWorldPosition(wp)
      const zf = wp.z
      if (zf < 0.2) return
      wp.project(cam)
      const tw = ctx.measureText(L.text).width + 18 * pr
      const th = 22 * pr
      const x = (wp.x * 0.5 + 0.5) * pw
      const y = Math.max(th / 2 + 3 * pr, Math.min(ph - th / 2 - 3 * pr, (-wp.y * 0.5 + 0.5) * ph + L.dy * pr))
      ctx.globalAlpha = Math.min(1, (zf - 0.2) * 4)
      ctx.fillStyle = 'rgba(8,18,38,0.82)'
      pill(ctx, x - tw / 2, y - th / 2, tw, th, th / 2)
      ctx.fill()
      ctx.strokeStyle = L.c
      ctx.lineWidth = pr
      ctx.stroke()
      ctx.fillStyle = '#F6F2EA'
      ctx.fillText(L.text, x, y + pr * 0.5)
      ctx.globalAlpha = 1
    })
  }

  return { update, back, over }
}

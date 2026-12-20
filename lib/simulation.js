// Hızlar m/s, zaman saniye. Ağ örnekleri alıcının monoton saatini kullanır.
export function track(o, x, z, now) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false
  const t = o.motion ??= {vx:0,vz:0}
  const dt = (now - t.at) / 1000, dx = x-t.x, dz = z-t.z
  const jump = !t.at || dt > .45 || dx*dx+dz*dz > (5+85*dt)**2
  if (jump) t.vx = t.vz = 0
  else if (dt > .025) {
    const k = Math.min(1, 75*dt/(Math.hypot(dx,dz)||1))
    t.vx = dx*k/dt
    t.vz = dz*k/dt
  }
  t.at=now; t.x=x; t.z=z
  return jump
}
export function lead(t, now) {
  if (!t) return 0
  const age = Math.max(0, (now-t.at)/1000)
  return Math.min(.10,age+.025)*Math.max(0,Math.min(1,(.24-age)/.12))
}
export function suspension(c,roll,pitch,dt) {
  // Kısa alt adımlar düşük FPS'de salınımın büyümesini önler.
  const n = Math.max(1, Math.ceil(dt*120)), h=dt/n
  c.rv ??= 0; c.pv ??= 0; c.roll ??= 0; c.pitch ??= 0
  for(let i=0;i<n;i++){
    c.rv += ((roll-c.roll)*65-c.rv*10)*h
    c.pv += ((pitch-c.pitch)*78-c.pv*12)*h
    c.roll += c.rv*h; c.pitch += c.pv*h
  }
}
export function impact(speed) {
  const over = Math.max(0,speed-5)
  return over * Math.min(2.25, 1.05+.025*over)
}
export function pursuitStep(state,dt,distance,slow) {
  state.left -= dt
  state.lost = distance>125 ? state.lost+dt : 0
  state.close = distance<8 && slow ? state.close+dt : 0
  if(state.close>=3) return 'caught'
  if(state.lost>=10 || state.left<=0) return 'escaped'
  return 'active'
}

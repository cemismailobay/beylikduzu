/* node tools/atolye/de.js -f tools/atolye/cekis_sina.js  (atölye --gizli açıkken, ~30 sn): her arabada oyunun kendi stepCar'ıyla tam gaz kalkış, tam gaz dönüş, Stage 3 dönüş ve yarım gaz.
   tools/surus/dene.mjs yalnız hesabı sınar; bu, değerlerin oyuna gerçekten ulaştığını da görür (Dev 88: arka sayısı true'ya dönüyordu). Çarpışma kapalı, araba yerinde tutulur. */
const K = {}, HATA = [], carp0 = collideCar, bump0 = carBump, X0 = me.x, Z0 = me.z; collideCar = () => null; carBump = () => {};
try { for (const ty of CAR_TYPES) { if (!CAR_SPECS[ty].mw || ty === 'taxi') continue; const c = await at.getir(ty); await at.bek(150); me.car = c; c.driver = net.myId ?? 0; c.fuel = 50; at.zaman(0);
  const kos = (dir, gaz, eng) => { Object.assign(c, { eng, x: X0, z: Z0, v: 0, kx: 0, kz: 0, yaw: 0, yr: 0, steer: 0, stf: 0, kd: 0, bos: 0, vt: 1, dev: 900, vs: 0, sl: 0 }); let bos = 0, aci = 0; input.gas = gaz; input.mx = -dir;
    for (let i = 0; i < 300; i++) { stepCar(1 / 60); bos = Math.max(bos, c.bos); aci = Math.max(aci, Math.abs(c.kda) * 57.3); if (i % 20 === 0) { c.x = X0; c.z = Z0; } } input.gas = input.mx = 0; return [bos, aci, Math.abs(c.kda) * 57.3]; };
  const [b0, a0] = kos(0, 1, 0), [, a1, s1] = kos(1, 1, 0), [, a3, s3] = kos(1, 1, 3), [b5] = kos(0, .5, 0), h = (x, a, b, ad) => { if (!(x >= a && x <= b)) HATA.push(`${ty}: ${ad} ${x.toFixed(1)}`); };
  h(b0, 3, 12, 'boşa dönme'); h(a0, 0, 1, 'düz kalkışta kayma'); h(a1, 9, 32, 'kıç açma'); h(s1, 0, 4, 'toplama'); h(a3, 9, 32, 'Stage 3 kıç açma'); h(s3, 0, 4, 'Stage 3 toplama'); h(b5, 0, .7, 'yarım gazda dönme');
  K[ty] = [b0.toFixed(1) + ' m/s', a1.toFixed(0) + '°', a3.toFixed(0) + '°'].join(' '); me.car = null; c.driver = null; } } finally { collideCar = carp0; carBump = bump0; me.x = X0; me.z = Z0; input.gas = input.mx = 0; at.zaman(1); }
return { sonuc: HATA.length ? HATA : 'TEMİZ', 'sütunlar': 'kalkışta boşa dönme, dönerken kıç açısı fabrika, Stage 3', ...K };

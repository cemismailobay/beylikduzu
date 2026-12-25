/* node tools/atolye/de.js -f tools/atolye/savas_sina.js  (atölye --gizli açıkken, ~25 sn): nişan kutusu ne zaman görünür, ateş yakınlaştırır mı, koşarken yumrukta gövde savrulur mu */
const HATA = [], bak = (ad, o, is) => { for (const k in is) if (o[k] !== is[k]) HATA.push(`${ad}: ${k} ${o[k]}, beklenen ${is[k]}`); }, hal = () => ({ kutu: !$('cross').classList.contains('hidden'), yakin: !!gun.ads }), fpsEski = fps, K = {};
const ates = async (ms, dok) => { gun.fire = gun.press = true; gun.dok = !!dok; await at.bek(ms); const h = hal(); gun.fire = gun.dok = false; return h; };
if (me.car) { me.car.driver = null; me.car = null; await at.bek(200); } at.hareket('dur'); at.bak('oyun', 3.14, .1, 4); fps = false; if (!ECO.guns) ECO.guns = {};
for (const w of [1, 2, 3]) { if (gun.w) setWeapon(0); showGun(mesh, w); gun.w = w; gun.ammo[w] = [WEPS[w].mag, 90]; gun.rel = 0; gun.cd = 0; gun.aimHold = 0; gun.ads = gun.scoped = false; gun.oto = 0; await at.bek(400);
  bak(w + ' elde', hal(), { kutu: false, yakin: false }); bak(w + ' ateş', K['ates' + w] = await ates(250), { kutu: true, yakin: w !== 2 }); await at.bek(1500); bak(w + ' ateşten sonra', hal(), { kutu: false, yakin: false });
  if (w !== 2) { await ates(150); gun.oto = 0; await at.bek(1500); bak(w + ' elle tutulan nişan', hal(), { kutu: true, yakin: true }); setScope(false); await at.bek(300); }
  gun.aimHold = 0; gun.cd = 0; gun.rel = 0; fps = true; await at.bek(200); bak(w + ' fps elde', hal(), { kutu: true, yakin: false }); gun.cd = 0; bak(w + ' fps ateş (fare)', await ates(200), { yakin: false }); await at.bek(300); gun.cd = gun.rel = 0; bak(w + ' fps ateş (parmak)', await ates(200, 1), { yakin: w !== 2 }); await at.bek(1300); fps = false; }
gun.w = 0; showGun(mesh, 0); setScope(false); fps = fpsEski; await at.bek(200);
/* yumruk */
at.bak('serbest', .9); at.hareket('kos'); await at.bek(1200); gard(mesh, 9); await at.bek(500); const B = mesh.userData.rig.bones, V = () => new THREE.Vector3(), y = [], b = []; let t0 = performance.now();
while (performance.now() - t0 < 1500) { gard(mesh, 9); await at.kare(); const g = mesh.getWorldQuaternion(new THREE.Quaternion()).invert(); y.push(Math.asin(B.upperarm_l.getWorldPosition(V()).sub(B.upperarm_r.getWorldPosition(V())).applyQuaternion(g).normalize().y) * 57.3); b.push(B.Head.getWorldPosition(V()).sub(mesh.position).applyQuaternion(g).x * 100); }
const ara = a => +(Math.max(...a) - Math.min(...a)).toFixed(1); K.yatma = ara(y); K.basYana_cm = ara(b); if (K.yatma > 12) HATA.push('koşarken yumrukta gövde yatıyor: ' + K.yatma + '°'); if (K.basYana_cm > 16) HATA.push('baş savruluyor: ' + K.basYana_cm + ' cm');
mesh.userData.rig.gardT = 0; at.hareket('dur'); return { sonuc: HATA.length ? HATA : 'TEMİZ', ...K };

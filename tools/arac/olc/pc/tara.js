/* haritanın her yerinde dört yöne bak: [yer, FPS, en uzun kare, işlemci ms, kart ms (ortanca), kart en kötü yön]. surumler.js içindeki sahne kodu olarak çalışır */
const D = window.__tara = [], W = ms => new Promise(r => setTimeout(r, ms)); if (me.car) toggleCar();
for (const L of LANDMARKS) { if (!LM[L.id]) continue; teleport(...LM[L.id]); await W(2800); const K = [];
  for (const y of [0, 1.57, 3.14, 4.71]) { me.yaw = y; me.pitch = -.05; await W(350); K.push(await __kas.kayit(L.id, () => W(900))); }
  const o = k => K.map(q => q[k]), ort = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  D.push([L.id, 'fps', ort(o('fps')), 'uz', Math.max(...o('uzun')), 'is', ort(o('isOrt')), 'kart', ort(o('kartOrt')), 'enk', Math.max(...o('kartOrt')), '[' + o('kartOrt').join(' ') + ']', renderer.info.memory.geometries, Math.round(performance.memory.usedJSHeapSize / 1e6)].join(' ')); }

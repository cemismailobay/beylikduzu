/* Arabanın hazır kabini, köşe ve renk (Blender betiği arka koltuk, tavan ve direkleri buradan alır).
   node tools/atolye/de.js "globalThis.__ty = 'golf'"   sonra   node tools/atolye/de.js -f tools/atolye/kabin_eski.js > tools/arac/is/golfic/eski.json */
return (() => { const G = CARG[globalThis.__ty || 'm3'].inside, q = G.index ? G.toNonIndexed() : G, al = a => { const o = []; for (let i = 0; i < a.count; i++) o.push(+a.getX(i).toFixed(4), +a.getY(i).toFixed(4), +a.getZ(i).toFixed(4)); return o; }; return { p: al(q.attributes.position), c: al(q.attributes.color) }; })();

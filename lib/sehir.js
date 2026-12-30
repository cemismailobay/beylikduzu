/* HAZIR ŞEHİR: telefon ve bilgisayar şehrin 250 m'lik karelerini kendisi kurmaz, önceden paketlenmiş halini (assets/sehir, ayrıntılısı assets/sehir/tam) açar ve yalnız çevresini bellekte tutar.
   Paketi tools/sehir/paketle.js yazar. Bu dosya hem sayfada hem kendi işçisinde (Worker) çalışır: indirme, depolama ve çözme işçidedir, oyun karesi takılmaz. */

import { gozle, kutula } from './goz.js?v=1';
/* dosya: [başlık boyu u32][başlık JSON][bayt düzlemleri]. Sayı = önceki köşeden fark (zikzak), baytları ayrı ayrı dizili: gzip böyle çok daha iyi sıkıştırır.
   başlık: [[kat, [[ad, tür, itemSize, normalized, uzunluk, kalite]]]]; kalite 0 = hepsi, 1 = Orta ve üstü, 2 = Düşük; ad '#' = indeks */
export const TUR = { f32: Float32Array, i8: Int8Array, u8: Uint8Array, uc: Uint8ClampedArray, i16: Int16Array, u16: Uint16Array, u32: Uint32Array }, OLC = [1024, 4096, 1024]; /* konum adımı: yatay 1 mm, düşey 0,25 mm (katmanlar 2-3 mm arayla) */
export function coz(ab, dusuk) {
  const l = new DataView(ab).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, l))), B = new Uint8Array(ab, 4 + l); let o = 0;
  return H.map(([kat, A]) => { const ag = { kat, A: [], I: null };
    for (const [ad, tur, it, nor, N, kal] of A) { const T = TUR[tur], konum = ad === 'position', b = konum ? 4 : T.BYTES_PER_ELEMENT, p = o; o += N * b; if (kal && (kal === 2) !== dusuk) continue;
      const a = new T(N), sek = b === 4 ? new Uint32Array(a.buffer) : b === 2 ? new Uint16Array(a.buffer) : new Uint8Array(a.buffer), fark = konum || tur !== 'f32', son = new Int32Array(it);
      for (let i = 0, c = 0; i < N; i++) { let u = B[p + i]; if (b > 1) u |= B[p + N + i] << 8; if (b > 2) u |= B[p + 2 * N + i] << 16 | B[p + 3 * N + i] << 24;
        if (!fark) { sek[i] = u; continue; } u = son[c] = son[c] + ((u >>> 1) ^ -(u & 1)) | 0; if (konum) a[i] = u / OLC[c]; else sek[i] = u; if (++c === it) c = 0; }
      if (ad === '#') ag.I = a; else ag.A.push([ad, a, it, nor]); }
    return ag; }); }

const DEPO = 'bdz-sehir', depo = async () => { try { return await caches.open(DEPO); } catch { return null; } }; /* gizli sekmede depo olmayabilir: o zaman hep internetten */
async function getir(url, D) { const r = await fetch(url, { cache: D ? 'no-store' : 'default', signal: AbortSignal.timeout?.(20000) }); if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer(); }
const acik = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
/* karenin kutusu ve görünür gözleri burada hazırlanır: sayfada her kare 25-55 ms sürüyordu, hızlı giderken takılma. goz: [köşe x, köşe z, en, zemini sırala] */
function hazir(L, goz) { for (const g of L) { const D = Object.fromEntries(g.A.map(q => [q[0], q[1]])); g.K = kutula(D.position); if (goz && g.kat !== 'su' && g.I?.length && !(g.K[4] > 280)) g.G = gozle(g.I, D.position, D.tb, ...goz.slice(0, 3), goz[3] && g.kat === 'f'); } return L; }
/* is: { url, dusuk } → ağlar; { url, sakla: 1 } → yalnız depoya indir; { kalsin: [url] } → eski sürümün karelerini depodan sil */
async function yap(is) { const D = await depo();
  if (is.kalsin) { if (D) { const K = new Set(is.kalsin); for (const q of await D.keys()) if (!K.has(q.url)) await D.delete(q); } return !!D; }
  const var_ = D && await D.match(is.url); if (is.sakla) { if (!D) throw Error('depo yok'); if (!var_) await D.put(is.url, new Response(await getir(is.url, D))); return true; }
  if (var_) try { return hazir(coz(await acik(await var_.arrayBuffer()), is.dusuk), is.goz); } catch { await D.delete(is.url); } /* bozuk kayıt: yeniden indir */
  const b = await getir(is.url, D), s = hazir(coz(await acik(b), is.dusuk), is.goz); if (D) await D.put(is.url, new Response(b)).catch(() => {}); /* telefon dolu: kare yine açılır */ return s; }

if (typeof WorkerGlobalScope !== 'undefined') onmessage = async e => { const { no, ...is } = e.data; try { const s = await yap(is), T = []; if (Array.isArray(s)) for (const g of s) { for (const q of g.A) T.push(q[1].buffer); if (g.I) T.push(g.I.buffer); } postMessage({ no, s }, T); } catch (x) { postMessage({ no, hata: String(x?.message || x) }); } };

let W = null, NO = 0; const BEK = new Map();
/** işi işçiye verir; işçi açılamaz ya da ölürse iş sayfanın kendisinde yapılır */
export function sehirIs(is) { if (W === null) try { W = new Worker(import.meta.url, { type: 'module' });
      W.onmessage = e => { const q = BEK.get(e.data.no); BEK.delete(e.data.no); if (q) e.data.hata ? q.no(Error(e.data.hata)) : q.ok(e.data.s); };
      W.onerror = e => { console.warn('şehir işçisi kapandı', e.message); W.terminate(); W = false; const L = [...BEK.values()]; BEK.clear(); for (const q of L) yap(q.is).then(q.ok, q.no); };
    } catch (e) { console.warn('şehir işçisi açılamadı', e.message); W = false; }
  return W ? new Promise((ok, no) => { BEK.set(++NO, { ok, no, is }); W.postMessage({ no: NO, ...is }); }) : yap(is); }
export const sehirOlur = () => typeof DecompressionStream === 'function';

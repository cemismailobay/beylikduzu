// İki oyunculu sınavı sayfanın içinden çalıştırır (Playwright yok): iki sayfaya da initScript olarak verilir, adres sonunda &rol=kuran ya da &rol=katilan.
// Kuranda: __iki.ac(), katılanda: __iki.ac(kod); sonra kuranda __iki.kos('durum', 'vur,savrul') ve __iki.cikti. Sınavlar tools/online'daki dosyaların aynısı, __iki.kok adresinden iner.
(() => {
  const rol = new URLSearchParams(location.search).get('rol'); if (!rol) return; window.name = rol;
  const W = ms => new Promise(r => setTimeout(r, ms)), B = new BroadcastChannel('iki'), bek = new Map(); let no = 0;
  /* Playwright'ın evaluate'i yerine: işlev metni öteki sayfada çalışır, sonucu geri gelir */
  B.onmessage = async ({ data: m }) => { if (m.to !== rol) return; if (m.yanit) { const [ok, ret] = bek.get(m.id) || []; bek.delete(m.id); return m.hata ? ret?.(new Error(m.hata)) : ok?.(m.son); }
    let y; try { y = { son: await (0, eval)('(' + m.f + ')')(m.a) }; } catch (e) { y = { hata: String(e.stack || e) }; } B.postMessage({ to: m.kim, id: m.id, yanit: 1, ...y }); };
  const sayfa = ad => ({ evaluate: ad === rol ? async (f, a) => f(a) : (f, a) => new Promise((ok, ret) => { const id = ++no; bek.set(id, [ok, ret]); B.postMessage({ to: ad, kim: rol, id, f: f.toString(), a }); setTimeout(() => bek.delete(id) && ret(new Error('yanıt yok: ' + ad)), 30000); }), screenshot: async () => null });
  /* gerçek internet gibi gecikme (oda.js ile aynı): yalnız window.__ag doluyken */
  const S = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (d) { const A = window.__ag; if (!A) return S.call(this, d); const n = performance.now(); let t = n + A.gec + Math.random() * A.oyn + (Math.random() < A.kayip ? A.rto : 0); if (this.ordered) this.__t = t = Math.max(t, this.__t || 0); setTimeout(() => { try { S.call(this, d); } catch {} }, t - n); };
  try { navigator.clipboard.writeText = async () => {}; } catch {} /* oda bağlantısı kullanıcının panosuna yazılmasın */
  const O = window.__iki = { cikti: [], hata: [], durum: 'bos', kok: '',
    async ac(kod) { O.durum = 'aciliyor'; try { window.__todH = 13; const $ = i => document.getElementById(i);
      if (window.Peer && !/peerhost/.test(location.search)) { const P = window.Peer; window.Peer = function (id, ...a) { if (typeof id === 'string' && /lob/i.test(id)) throw Error('lobi kapalı'); return id === undefined ? new P() : new P(id, ...a); }; } /* deneme odası herkese açık listede görünmesin */
      if (kod) { $('code').value = kod; $('bJoin').click(); } else $('bHost').click(); for (let i = 0; i < 240 && $('hud').classList.contains('hidden'); i++) await W(500); const g = window.__game; if (!g.net.code && !kod) throw Error('oda açılmadı');
      for (let i = 0; i < 60 && !g.dbgP().ST; i++) await W(500); /* karakter ekranı geç açılıyor */ for (let i = 0; i < 8; i++) { const d = g.dbgP(); if (d.ST) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); else if (d.paused) $('pResume').click(); else break; await W(500); }
      O.kod = g.net.code; O.durum = 'hazir'; } catch (e) { O.durum = 'HATA ' + (e.stack || e); } },
    async kos(dosya, ...arg) { O.durum = 'calisiyor'; const yaz = (...a) => O.cikti.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); try { const src = (await (await fetch(O.kok + dosya + '.js')).text());
      /* 'vur,motor' gibi listede her sınav ayrı koşar: biri düşerse ötekiler sürer */ for (const ad of (arg[0] || '').split(',')) await new Promise(bit => { const gerek = m => /bag/.test(m) ? { bag: async () => ({ H: sayfa('kuran'), K: sayfa('katilan') }), bek: W } : { levha: async () => {}, IS: '' }; new Function('require', 'process', 'console', src)(gerek, { argv: ['', '', ad, ...arg.slice(1)], env: {}, exit: bit }, { log: yaz, table: yaz, error: yaz }); }); O.durum = 'bitti'; } catch (e) { O.durum = 'HATA ' + (e.stack || e); } } };
  addEventListener('error', e => O.hata.push(e.message + ' ' + e.lineno)); addEventListener('unhandledrejection', e => O.hata.push('söz ' + (e.reason?.message || e.reason)));
})();

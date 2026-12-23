// GEÇİCİ canlı ayar paneli: M3'ün sürüş, kamera ve ses sayılarını oynarken değiştirir, "Kopyala" ile yalnız değişenleri metin olarak verir.
// Yalnız deneme sitesinde ve yerelde yüklenir (game.js AYAR). Ayarlar kesinleşince bu dosya ve AYAR satırları silinir.
const L = {
  Kamera: [['kam.uzak', 'Arabaya uzaklık', 3.4, 9, 0.1], ['kam.hiz', 'Hızda uzaklaşma', 0, 3, 0.05], ['kam.gaz', 'Gazda uzaklaşma', 0, 0.08, 0.002], ['kam.fren', 'Frende yaklaşma', 0, 0.12, 0.002], ['kam.nos', 'Nitroda uzaklaşma', 0, 2, 0.05], ['kam.aci', 'Hızda görüş açılması', 0, 20, 0.5], ['kam.aciNos', 'Nitroda görüş açılması', 0, 12, 0.5], ['kam.yuk', 'Kamera yüksekliği', -0.4, 2, 0.05], ['kam.bak', 'Araba ekranda aşağı', 0, 2, 0.05], ['kam.don', 'Virajı izleme hızı', 1.5, 12, 0.25], ['kam.titre', 'Titreşim', 0, 3, 0.1]],
  Direksiyon: [['solla', 'Sollama (hızlıyken)', 0.6, 3, 0.05], ['don', 'Direksiyon çabukluğu', 0.6, 3, 0.05], ['dar', 'Dar sokak tutuşu', 0, 1.5, 0.05], ['tut', 'Yol tutuş', 9, 32, 0.2], ['fren', 'Fren gücü', 8, 34, 0.5], ['kay', 'Drift açısı', 0.4, 1.6, 0.05]],
  Motor: [['guc', 'Gaz gücü', 8, 34, 0.5], ['cekis', 'Kalkış', 6, 24, 0.2], ['hiz', 'Son hız', 42, 67, 1, v => Math.round(v * 3.6) + ' km/sa'], ['gecis', 'Vites süresi', 0.05, 0.5, 0.01], ['kesme', 'Viteste kalan güç', 0, 1, 0.05]],
  Yay: [['yay.on', 'Ön yay sertliği', 15, 110, 1], ['yay.ark', 'Arka yay sertliği', 15, 110, 1], ['yay.sik', 'Amortisör (basarken)', 0.8, 10, 0.2], ['yay.ac', 'Amortisör (kalkarken)', 0.8, 12, 0.2], ['yay.yat', 'Virajda yatma', 0, 0.8, 0.02], ['yay.dal', 'Frende dalma', 0, 1.4, 0.02], ['yay.alcak', 'Alçaklık', -0.03, 0.07, 0.005]],
  Ses: [['ses.motor', 'Motor'], ['ses.egzoz', 'Egzoz'], ['ses.patlama', 'Patlama'], ['ses.lastik', 'Drift sesi'], ['ses.vites', 'Vites'], ['ses.geri', 'Geri vites'], ['ses.nitro', 'Nitro']].map(x => [...x, 0, 2.5, 0.05]),
}
const HEP = Object.values(L).flat(), YER = 'bdz_m3ayar'

export function ayarKur({ P, AYAR, arabada }) {
  const al = y => y.split('.').reduce((o, k) => o[k], P), koy = (y, v) => { const k = y.split('.'), s = k.pop(); k.reduce((o, x) => o[x], P)[s] = v }
  const ilk = Object.fromEntries(HEP.map(([y]) => [y, al(y)])), yaz = v => +v.toFixed(3), tr = v => String(yaz(v)).replace('.', ',')
  const degisen = () => Object.fromEntries(HEP.filter(([y]) => Math.abs(al(y) - ilk[y]) > 1e-6).map(([y]) => [y, yaz(al(y))]))
  const sakla = () => { try { localStorage.setItem(YER, JSON.stringify(degisen())) } catch {} }
  try { const k = JSON.parse(localStorage.getItem(YER) || '{}'); for (const [y, , a, b] of HEP) if (Number.isFinite(k[y])) koy(y, Math.max(a, Math.min(b, k[y]))) } catch {}

  const st = document.createElement('style'); st.textContent = `
#ayarAc{position:fixed;z-index:60;left:50%;top:calc(60px + env(safe-area-inset-top));transform:translateX(-50%);height:32px;padding:0 14px;border:1px solid var(--line);border-radius:16px;background:rgba(15,17,19,.72);color:var(--t1);font:500 13px system-ui,sans-serif;touch-action:manipulation}
#ayarP{position:fixed;z-index:61;left:50%;top:calc(6px + env(safe-area-inset-top));transform:translateX(-50%);width:min(430px,calc(100vw - 16px));box-sizing:border-box;padding:6px 8px 8px;border:1px solid var(--line);border-radius:16px;background:rgba(15,17,19,.86);color:var(--t1);font:14px system-ui,sans-serif;user-select:none;-webkit-user-select:none}
#ayarP[hidden],#ayarAc[hidden]{display:none}#ayarP button{min-height:32px;border:0;border-radius:10px;background:none;color:var(--t2);font:inherit;touch-action:manipulation}#ayarP :focus-visible{outline:2px solid var(--acc);outline-offset:1px}
#ayarP .as{display:flex;gap:2px}#ayarP .as button{flex:1;padding:0 4px;font-size:13px}#ayarP .as button[aria-selected=true]{background:var(--s3);color:var(--t1)}#ayarP .as .ak{flex:0 0 34px;font-size:18px}
#ayarP .ad{display:flex;align-items:center;gap:4px;margin:2px 0}#ayarP .ad button{flex:0 0 40px;font-size:20px;color:var(--t1);background:var(--s2)}#ayarP .ad b{flex:1;min-width:0;text-align:center;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ayarP .ad i{font-style:normal;color:var(--t3);font-size:12px;margin-left:6px}
#ayarP .sr{display:flex;align-items:center;gap:6px}#ayarP .sr input{flex:1;min-width:0;height:34px;margin:0;accent-color:var(--acc);touch-action:none}#ayarP .sr button{flex:0 0 40px;height:34px;font-size:20px;background:var(--s2);color:var(--t1)}#ayarP .sr output{flex:0 0 72px;text-align:right;font-variant-numeric:tabular-nums}#ayarP .sr output.d{color:var(--acc)}
#ayarP .al{display:flex;gap:6px;margin-top:4px}#ayarP .al button{flex:1;background:var(--s3);color:var(--t1);font-size:13px}#ayarP .al .kp{background:var(--acc);color:var(--onAcc);font-weight:600}#ayarP textarea{width:100%;box-sizing:border-box;height:52px;margin-top:6px;border:1px solid var(--line);border-radius:10px;background:var(--s2);color:var(--t1);font:12px monospace;user-select:text;-webkit-user-select:text}
body.ayaracik #ttop{visibility:hidden}`; document.head.append(st)
  const ac = document.createElement('button'), p = document.createElement('div'); ac.id = 'ayarAc'; ac.type = 'button'; ac.textContent = matchMedia('(pointer:coarse)').matches ? 'M3 ayarı' : 'M3 ayarı (F2)'; ac.hidden = p.hidden = true; p.id = 'ayarP'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'M3 ayarı')
  p.innerHTML = `<div class="as" role="tablist">${Object.keys(L).map(s => `<button type="button" role="tab" data-s="${s}">${s}</button>`).join('')}<button type="button" class="ak" aria-label="Kapat">×</button></div><div class="ad"><button type="button" data-g="-1" aria-label="Önceki ayar">‹</button><b></b><button type="button" data-g="1" aria-label="Sonraki ayar">›</button></div><div class="sr"><button type="button" data-a="-1" aria-label="Azalt">−</button><input type="range"><button type="button" data-a="1" aria-label="Artır">+</button><output></output></div><div class="al"><button type="button" class="tk">Bunu geri al</button><button type="button" class="sf">Hepsini sıfırla</button><button type="button" class="kp">Kopyala</button></div>`
  document.body.append(ac, p); const q = s => p.querySelector(s), kay = q('input'), cik = q('output'); let s = 'Kamera', i = 0
  const ciz = () => { const [y, ad, a, b, ad2, bic] = L[s][i], v = al(y); for (const x of p.querySelectorAll('[data-s]')) x.setAttribute('aria-selected', x.dataset.s === s); q('.ad b').innerHTML = `${ad}<i>${i + 1}/${L[s].length}</i>`; kay.setAttribute('aria-label', ad); kay.min = a; kay.max = b; kay.step = ad2; kay.value = v; cik.textContent = bic ? bic(v) : tr(v); cik.classList.toggle('d', Math.abs(v - ilk[y]) > 1e-6); q('.tk').textContent = `Bunu geri al (${bic ? bic(ilk[y]) : tr(ilk[y])})`; q('textarea')?.remove() }
  const ver = v => { const [y, , a, b] = L[s][i]; koy(y, yaz(Math.max(a, Math.min(b, v)))); sakla(); ciz() }
  const goster = on => { AYAR.acik = on; p.hidden = !on; document.body.classList.toggle('ayaracik', on); if (on) { document.exitPointerLock?.(); ciz() } }
  kay.oninput = () => ver(+kay.value); kay.onchange = () => kay.blur() // ok tuşları arabada kalsın
  p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (!b.matches('[data-s]')) b.blur()
    if (b.dataset.s) { s = b.dataset.s; i = 0; ciz(); b.blur() } else if (b.dataset.g) { i = (i + +b.dataset.g + L[s].length) % L[s].length; ciz() } else if (b.dataset.a) ver(al(L[s][i][0]) + b.dataset.a * L[s][i][4])
    else if (b.matches('.ak')) goster(false); else if (b.matches('.tk')) ver(ilk[L[s][i][0]]); else if (b.matches('.sf')) { for (const [y] of HEP) koy(y, ilk[y]); sakla(); ciz() }
    else if (b.matches('.kp')) { const m = 'M3 AYAR ' + JSON.stringify(degisen()), bitti = () => { b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = 'Kopyala' }, 1500) }; (navigator.clipboard?.writeText(m) || Promise.reject()).then(bitti, () => { q('textarea')?.remove(); const t = document.createElement('textarea'); t.readOnly = true; t.value = m; p.append(t); t.focus(); t.select() }) } })
  for (const x of ['pointerdown', 'touchstart', 'wheel']) p.addEventListener(x, e => e.stopPropagation(), { passive: true })
  ac.onclick = () => { ac.blur(); goster(true) }
  addEventListener('keydown', e => { if (e.code === 'F2' && (arabada() || !p.hidden)) { e.preventDefault(); goster(p.hidden || !!document.pointerLockElement) } })
  setInterval(() => { const v = arabada(); ac.hidden = !v || !p.hidden; if (!v && !p.hidden) goster(false) }, 300)
}

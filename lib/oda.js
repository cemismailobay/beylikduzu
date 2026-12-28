// Oda devretme: kuran düşerse oda sıradaki oyuncuya geçer (docs/MOBIL-VE-PC.md Dev 74, sınavı: node tools/online/devir.js).
// Adres = oda kodu + devir sayısı (KOD, KOD-1, KOD-2…). Bir adresi sinyal sunucusu tek kişiye verir: iki kişi aynı anda sahip olamaz.
// Oyuncu numarası devirde değişmez (metadata.pid), böylece arabalar ve arsalar sahibinde kalır.
const SUS = 5000 // kurandan bu kadar ses gelmezse düştü sayılır
const DENE = 3000 // önce eski kuran aranır (yalnız bizim bağlantımız kopmuş olabilir)
const ARA = 5000 // sıradakiler arasındaki süre
const PES = 60000, UYKU = 4000
const bekle = ms => new Promise(r => setTimeout(r, ms)), rast = () => Math.random().toString(36).slice(2, 7)

// Oyunun verdikleri: karsila(conn), ayril(pid), katildi(m, eskiMod), devraldi(), tekKal(), bildir(yazı, ms), handle, onClient
export const odaAg = ({ Peer, on, opt, yerel }) => ({
  kod: '', nesil: 0, sira: [], hid: null, sonTik: 0, sonVeri: 0, kop: 0, yen: null, kapi: null,
  adres(g) { return on + this.kod + (g ? '-' + g : '') },
  uyur() { return !!this.sonTik && Date.now() - this.sonTik > 2500 }, // sayfa arka planda: oyun döngüsü durmuş

  // ---- oda sahibi ----
  kur(g) {
    return new Promise((res, rej) => {
      const p = new Peer(this.adres(g), opt); let acik = 0
      const olmadi = e => { if (acik) return; clearTimeout(t); p.destroy(); rej(e) }, t = setTimeout(olmadi, 8000, new Error('Sunucuya ulaşılamadı'))
      p.on('open', () => { acik = 1; clearTimeout(t); res(p) })
      p.on('error', olmadi)
      p.on('connection', c => this.misafir(c))
      p.on('disconnected', () => setTimeout(() => { if (acik && this.mode === 'host' && p.disconnected && !p.destroyed) p.reconnect() }, 3000)) // telefon uykusunda kopan sinyal: yoksa odaya kimse giremiyordu
    })
  },
  misafir(c) {
    const M = c.metadata || {}
    c.on('open', () => {
      if (!this.uyur()) return this.kabul(c, M)
      if (M.pid) { c.send({ t: 'yok' }); setTimeout(() => c.close(), 300) } // arka plandayım, odayı siz sürdürün
      else setTimeout(() => this.kabul(c, M), 2500) // yeni gelen: oda devredildiyse önce asıl sahibi karşılasın
    })
    c.on('data', m => { c.son = Date.now(); if (!m || !this.conns.includes(c)) return; if (m.t === 'bye') { c.veda = 1; c.close() } else this.handle(c.pid, m, c) })
    c.on('close', () => { if (!this.conns.includes(c)) return; this.conns = this.conns.filter(q => q !== c); this.ayril(c.pid); if (!c.veda) this.halef() })
  },
  kabul(c, { pid, tk }) {
    if (!c.open) return
    if (this.mode !== 'host' || pid && pid === this.myId || tk && this.conns.some(q => q.open && q.tk === tk)) return c.close() // kendimiz ya da aynı kişinin ikinci yolu
    const eski = pid && this.conns.find(q => q.pid === pid)
    if (eski) { if (eski.open && Date.now() - eski.son < 2000) pid = null; else { this.conns = this.conns.filter(q => q !== eski); eski.close() } }
    if (this.conns.filter(q => q.open).length >= 3) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return }
    c.pid = /^(h|p[a-z0-9]{1,5})$/.test(pid) ? pid : 'p' + rast(); c.tk = tk; this.conns.push(c); this.karsila(c)
  },
  // uyudum ya da biri habersiz koptu: oda bensiz devredildiyse oraya geçerim, iki oda kalmaz
  async halef() {
    if (yerel || this.hal) return; this.hal = 1; const son = Date.now() + 10000, g = this.nesil
    try { await this.baglan([g + 1, g + 2, g + 3, 0], () => this.mode !== 'host' || Date.now() > son) } catch { /* devreden olmamış, oda bende */ }
    this.hal = 0
  },
  // davet linki hep ilk adrese gelir: devralan onu da alır (eski kuranın kaydı sunucudan silinince)
  kapiAc() { if (this.mode !== 'host' || !this.nesil || this.kapi) return; this.kur(0).then(p => { if (this.mode !== 'host' || this.kapi) p.destroy(); else this.kapi = p }, () => setTimeout(() => this.kapiAc(), 10000)) },
  devral(p, g) { this.peer?.destroy(); this.peer = p; this.nesil = g; this.host = null; this.conns = []; this.mode = 'host'; this.kop = 0; this.devraldi(); this.kapiAc()
    setTimeout(() => { if (this.peer === p) for (const id in this.others) if (!this.conns.some(c => c.open && c.pid === id)) this.ayril(id) }, 20000) // devirden sonra dönmeyenler
  },

  // ---- katılan ----
  uc() {
    if (this.mode !== 'host' && this.peer?.open && !this.peer.disconnected) return this.peer
    return new Promise((res, rej) => {
      const p = new Peer(opt); let bit = 0; const son = e => { if (bit) return; bit = 1; clearTimeout(t); if (e) { p.destroy(); rej(e) } else res(p) }, t = setTimeout(son, 8000, new Error('Sunucuya ulaşılamadı'))
      p.on('open', () => son()); p.on('error', son)
    })
  },
  // adresleri birlikte arar, ilk karşılayan odaya girer. tek: hiçbiri yoksa beklemeden vazgeç
  async baglan(gs, bitti, tek) {
    const p = await this.uc(), tk = rast() + rast(), D = {}, yok = new Set(); gs = [...new Set(gs)]
    return new Promise((res, rej) => {
      let son = 0
      const kapat = (c, e) => { if (son) return; son = 1; clearInterval(say); for (const g in D) if (D[g] !== c) D[g].close(); if (c) return res(); if (p !== this.peer) p.destroy(); rej(e) }
      const dene = g => {
        yok.delete(g); if (son || p.destroyed || p.disconnected) return; D[g]?.close()
        const c = D[g] = p.connect(this.adres(g), { reliable: false, metadata: { pid: this.mode === 'solo' ? undefined : this.myId, tk } })
        c.on('data', m => {
          if (son || !m) return
          if (m.t === 'welcome') { this.gir(c, m, p); kapat(c) }
          else if (m.t === 'full' && tek) kapat(null, new Error('Oda dolu (4 kişi)'))
          else if (m.t === 'yok' && this.yen) this.yen.al = Math.min(this.yen.al, Date.now() + this.yen.i * ARA)
        })
      }
      p.on('error', e => {
        if (e.type !== 'peer-unavailable') return
        const g = gs.find(g => String(e.message).endsWith(' ' + this.adres(g))); if (son || g === undefined || yok.has(g)) return
        yok.add(g); if (!tek) setTimeout(dene, 500, g); else if (yok.size === gs.length) kapat(null, new Error('Oda bulunamadı'))
      })
      const say = setInterval(() => { if (bitti()) kapat(null, new Error('Oda bulunamadı')); else if (p.disconnected || p.destroyed) kapat(null, new Error('Bağlantı koptu')) }, 250)
      for (const g of gs) dene(g)
    })
  },
  gir(c, m, p) {
    const es = this.mode, eski = this.peer
    if (es === 'host') { this.broadcast({ t: 'tasi', g: m.g }); this.kapi?.destroy(); this.kapi = null }
    if (eski && eski !== p) setTimeout(() => eski.destroy(), 800) // 'tasi' yola çıksın
    Object.assign(this, { peer: p, host: c, conns: [], nesil: m.g || 0, hid: m.h || 'h', sira: [], S: {}, sonT: 0, sonVeri: Date.now(), kop: 0 })
    c.on('data', m => {
      if (this.host !== c || !m || m.t === 'welcome') return; this.sonVeri = Date.now()
      if (m.t === 'bye') this.kop = 2
      else if (m.t === 'tasi') { this.nesil = +m.g || 0; this.kop = 1 }
      else { if (m.t === 'snap') { this.sira = m.p.map(q => q.id); this.hid = this.sira[0] } this.onClient(m) }
    })
    c.on('close', () => { if (this.host !== c || this.mode !== 'client') return; if (yerel) this.tekKal(); else this.kop ||= 1 })
    this.katildi(m, es)
  },
  // her ağ turunda çağrılır; sayfa arka plandayken çağrılmaz, o yüzden uyuyan oyuncu odayı devralmaz
  bak() {
    const n = Date.now(), ara = this.sonTik && n - this.sonTik; this.sonTik = n; if (yerel) return
    if (ara > UYKU) { if (this.mode === 'host') this.halef(); else this.sonVeri = n }
    if (this.mode === 'client' && !this.yen && (this.kop || n - this.sonVeri > SUS)) this.yenile()
  },
  async yenile() {
    const i = Math.max(0, this.sira.filter(id => id !== this.hid).indexOf(this.myId)); let bas = Date.now(), g = this.nesil + 1, dolu = 0
    const Y = this.yen = { i, al: bas + (this.kop === 2 ? 0 : DENE) + i * ARA }
    this.host.close(); this.bildir('Bağlantı yenileniyor…', PES)
    while (Date.now() - bas < PES) {
      if (this.uyur()) { await bekle(500); bas = Date.now(); Y.al = bas + DENE + i * ARA; continue }
      if (Date.now() >= Y.al) try { const p = await this.kur(g); this.yen = null; return this.devral(p, g) } catch (e) { Y.al = Date.now() + ARA; if (e?.type === 'unavailable-id' && ++dolu > 1) { g++; dolu = 0 } /* devralan da düşmüş */ }
      try { await this.baglan([this.nesil, g, 0], () => Date.now() >= Y.al); this.yen = null; return } catch { await bekle(300) }
    }
    this.yen = null; this.tekKal()
  },
  // bilerek çıkan haber verir: ötekiler beklemeden devam eder
  veda() { const m = { t: 'bye' }; try { if (this.mode === 'host') this.broadcast(m); else if (this.host?.open) this.host.send(m) } catch { /* kapanıyor */ } }
})

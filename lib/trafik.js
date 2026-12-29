/* TRAFİK ARABASI VE YAYA: önüne çıkan insana göre kademeli fren. Sınavı: node tools/trafik/dene.mjs (~1 sn). Kapatma: ?kapat=yayafren */
const EN = 1.6, DUR = 2, RAHAT = 2.2, SERT = 5.5, ENCOK = 9, ARTIS = 25; /* şeridin yarı eni m, insana kalan boşluk m, frenler m/s², frenin artışı m/s³ */
/** arabanın burnundan insana olan yol (m); yolunda değilse ve girmeyecekse 99. o: { x, z, hx, hz }, burun: merkezden ön tampona, yolda(x, z): asfaltta mı */
export function insanaYol(c, fx, fz, o, burun, yolda) {
  const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz - burun; if (!(f > 0.5 - burun && f < 45)) return 99;
  const y = dx * fz - dz * fx, a = Math.abs(y); if (a < EN) return Math.max(0, f);
  const h = -(o.hx * fz - o.hz * fx) * Math.sign(y); if (!(h > 0.3)) return 99; /* şeride doğru hızı */
  const t = (a - EN) / h; return t < 2.5 && (t < 0.5 || yolda(o.x, o.z)) ? Math.max(0, f) : 99; }
/** bu karede izin verilen en çok hız. Durabildiği kadar yumuşak durur (2,2 m/s²); insan dibinde belirdiyse yalnız çarpmamak için gereken kadar sertleşir */
export function yayaFren(c, d, dt) {
  if (d >= 99) { c.yf = 0; return Infinity; }
  const v = c.v, yol = Math.max(1e-3, d - DUR); let a = v * v / (2 * yol); /* tam o boşlukta durduran sabit fren */
  if (a < RAHAT * (c.yf > 0 ? 0.7 : 1)) { c.yf = 0; return yol < 0.4 ? Math.max(0, v - RAHAT * dt) : Math.sqrt(2 * RAHAT * yol); } /* başlama ve bırakma eşiği ayrı: fren titremesin */
  const sert = a > SERT; if (sert) a = Math.max(SERT, Math.min(ENCOK, v * v / (2 * Math.max(0.01, d - 0.5))));
  c.yf = a >= ENCOK ? a : Math.min(a, (c.yf || 0) + ARTIS * (sert ? 4 : 1) * dt); return Math.max(0, v - c.yf * dt); }

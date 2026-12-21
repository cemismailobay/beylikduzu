// model başına ayarlar: eksen/ölçek, malzeme sınıfı (paint/glass/lens/wheel/plate/det/drop), renk düzeltmeleri, sadeleştirme hedefi
const L = h => { const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
export const CFG = {
  egea: { toGame: (x, y, z) => [x * 0.01, y * 0.01, z * 0.01], wheels: true, belt0: 0.85, lens: 'drop', tri: { paint: 6000, detail: 6500, glass: 300 },
    cls: m => ({ body: 'paint', d_glass: 'glass', glass: 'lens', interior: 'drop', plate: 'plate', tire_mat1: 'wheel' })[m] || 'det',
    col: { chrome: L('#c3c8cd'), silver: L('#a7adb3'), silver_d: L('#6b7076'), r_glass: L('#a3101a'), o_glass: L('#ff8a1c'), milk_glass: L('#e9edf0'), white_led: L('#ffffff'), black: L('#151618'), black_matt: L('#141516'), black_shiny: L('#0c0d0e') } },
  // Punto Evo (niev): eksenler oyunla aynı, metre. Tek teker merkezde duruyor (atılır); yuvalardan ölçüldü
  punto: { toGame: (x, y, z) => [x, y, z], y0: 0.17, wheelsAt: { wf: 1.14, wr: -1.395, wR: 0.31, wy: 0.31 }, belt0: 1.0, lensY: 0.95, Sfix: { tail: 1.0 }, cabin: [0.66, 0.3, 1.42, 1.14, -1.3], pl: { f: [0.42, 2.03], r: [0.5, -2.02] }, lens: "drop", tri: { paint: 9000, detail: 9000, glass: 400 }, err: 0.003, flags: ["Prune"], crease: 50,
    cls: (m, ch) => /punto_(wheel|tire)/.test(ch) ? "drop" : m === "fh_paint" ? "paint" : m === "fh_glass" ? "glass" : m === "fh_light_glass" ? "lens" : ["fh_rim", "fh_tire", "fh_lettering"].includes(m) ? "drop" : "det",
    col: { fh_light_glass_red: L("#a3101a"), fh_signal_L: L("#ff8a1c"), fh_signal_R: L("#ff8a1c"), fh_chrome: L("#c3c8cd"), fh_mirror: L("#8a9096"), fh_headlight_part4: L("#d8dde2"), fh_lowhighbeam: L("#ffffff"), fh_foglight: L("#e9edf0"), fh_reverse: L("#e9edf0"), fh_brake_chrome: L("#a7adb3") } },
  // Clio 2020 (tonielpro520): ön -z, metre. Tekerler gövdeyle aynı malzemede (bölgeden atılır); boya Color_I08, cam auto_5 (yarı saydam), jant Color_M01
  clio: { toGame: (x, y, z) => [-x, y, -z], y0: 0.0, Sfix: { tail: 0.98, y0: 0.2 }, wheelsAt: { wf: 1.205, wr: -1.395, wR: 0.31, wy: 0.305 }, belt0: 0.95, lensY: 1.0, lens: "drop", tri: { paint: 16000, detail: 11000, glass: 500 }, err: 0.003, flags: ["Prune"], crease: 50,
    cls: m => ({ Color_I08: "paint", auto_5: "glass", Color_M01: "drop", auto_16: "drop" })[m] || "det",
    col: { Color_M07: L("#1b1c1e"), auto_7: L("#b9bfc5"), auto_14: L("#1f2022"), Color_M01_1: L("#d9dee3") },
    // stop lambaları modelde renksiz: arka köşelerdeki koyu parçalar kırmızı
    refine: (t, c) => { if (t.cls === "det" && c[2] < -1.55 && c[1] > 0.72 && c[1] < 1.12 && Math.abs(c[0]) > 0.33) { const v = L("#a3101a"); for (let k = 0; k < 9; k++) t.c[k] = v[k % 3]; } } },
  // Dolmuş = 2019 Sprinter (tonielpro520): inç, ön +z. Tekerler modelden ölçülür; iç mekân modelin kendisi (Interior1 koltuk/direksiyon, Interior2 döşeme)
  dolmus: { toGame: (x, y, z) => [x * 0.0254, y * 0.0254, z * 0.0254], wheels: true, fixWind: 1, Sfix: { zB: 1.95, zC: -3.25, zD: -3.33 }, belt0: 1.2, lens: "drop", tri: { paint: 14000, detail: 10000, glass: 500, inside: 16000 }, inside: 1, err: 0.003, flags: ["Prune"], crease: 50,
    cls: m => ({ CarPaint: "paint", FrontColor: "paint", Tires: "wheel", M_2019_Mercedes_Benz_Sprinter_glass: "glass", Windows: "glass", TailLights_Glass: "lens", Philippine_License_Plate_Recovered: "plate",
      Interior1: "det", Interior2: "det", Color_M08: "det", Color_M09: "det" })[m] || "det",
    col: { Interior1: L("#2c2d31"), Interior2: L("#8f9296"), Color_M08: L("#1e1f22"), Color_M09: L("#3a3c40"), Color_M03: L("#b9bfc5"), Color_M02: L("#a7adb3"), Color_A07: L("#a3101a"), Color_A06: L("#c4121c"), Color_B05: L("#ff8a1c") } },
  // 2022 Toyota Hilux (BHP3D): metre, ön -z, dokulu (detay renkleri dokudan). Boya "primary"; tekerler wheel_rf.4/5 (ölçülür); kabin içi atılır
  hilux: { toGame: (x, y, z) => [-x, y, -z], wheels: true, belt0: 1.05, lens: "drop", tri: { paint: 16000, detail: 14000, glass: 500 }, err: 0.003, flags: ["Prune"], crease: 50, fixWind: 1,
    cls: m => m === "primary" ? "paint" : m === "glass" || m === "glass.001" ? "glass" : m === "glass.002" ? "lens" : ["wheel_rf.4", "wheel_rf.5"].includes(m) ? "wheel" : ["wheel_rf.3", "wheel_rf.6"].includes(m) ? "drop"
      : /^(movsteer|hilux_mb05|hilux_mb07|hilux_seat|hilux_speedometer|hilux_dashboard)/.test(m) ? "drop" : "det" },
  // Peugeot 408 2024 (dannzjs): tek malzeme, parçalar Object_N (her parçayı kırmızı boyayıp bakarak eşlendi). Ön -x, birim ~2.8 cm (len ile ölçeklenir)
  // 408 iç mekân bölge renkleri (modelde renk/doku yok): tavan döşemesi açık gri, koltuklar koyu deri, torpido yumuşak siyah, kapı döşemesi, halı, direksiyon
  p408: { inCol: (c, t) => { const [x, y, z] = c, ax = Math.abs(x), p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, ny1 = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
      if (y > 1.3 || (y > 1.24 && ny1 > 0.6)) return L("#8d8f93"); if (y < 0.42) return L("#18181a");
      if (Math.abs(x - 0.36) < 0.21 && z > 0.02 && z < 0.34 && y > 0.82 && y < 1.2) return L("#121315");
      if (ax > 0.6) return L("#2e2f33");
      if (z > 0.2) return y > 1.0 ? L("#1b1c1f") : L("#232427");
      if (ax < 0.14 && y < 0.85) return L("#141416");
      return ax > 0.2 && ax < 0.5 && y > 0.55 ? L("#34353a") : L("#2b2c30"); },
    toGame: (x, y, z) => [z, y, -x], len: 4.69, wheels: true, /* 21/22 teker değil (iri siyah parçalar): eskiden tekerle birlikte dönüp gövdeden taşıyordu */ belt0: 0.95, lens: "drop", tri: { paint: 40000, detail: 12000, glass: 500, inside: 16000 }, inside: 1, err: 0.004, flags: ["Prune"], crease: 40, noSrcN: 1,
    cls: (m, ch) => { const n = +((ch.match(/(?:^|\/)Object_(\d+)(?:\/|$)/) || [])[1] ?? -1);
      if (n === 5 || n === 6) return "paint"; if (n === 20) return "glass"; if ([2, 16, 21, 22].includes(n)) return "wheel"; /* 21/22 içinde lastikler + iri siyah parçalar: refine teker çemberi dışını ayırır */ if (n === 25) return "drop"; return "det"; /* 19: koltuk/torpido, 23: taban → iç mekân */ },
    colOf: (m, ch) => { const n = +((ch.match(/(?:^|\/)Object_(\d+)(?:\/|$)/) || [])[1] ?? -1);
      return n === 19 ? L("#3b3c40") : n === 23 ? L("#1e1f22") : n === 4 || n === 8 ? L("#a3101a") : n === 7 || n === 3 ? L("#d8dde2") : n === 18 ? L("#3a3d42") : L("#151618"); },
    // kırmızı (4) parçanın arka lambalar dışındaki bitleri: önde aslan arması ve yan amblemler krom
    refine: (t, c) => { if (t.cls === "wheel") { const dz = c[2] > 0 ? c[2] - 1.397 : c[2] + 1.356; if (Math.hypot(dz, c[1] - 0.356) > 0.37 || Math.abs(c[0]) < 0.6) t.cls = "det"; return; } if (t.c[0] > 0.3 && t.c[1] < 0.05 && c[2] > -1.75) { const v = L("#c3c8cd"); for (let k = 0; k < 9; k++) t.c[k] = v[k % 3]; } } },
};

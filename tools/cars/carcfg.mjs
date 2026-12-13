// model başına ayarlar: eksen/ölçek, malzeme sınıfı (paint/glass/lens/wheel/plate/det/drop), renk düzeltmeleri, sadeleştirme hedefi
const L = h => { const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
const XC90_KEEP = new Set("xc_int xc_int2 xc_int3 xc90_bumper_a_F xc90_bumper_a_R xc90_headlight_L xc90_headlight_R xc90_headlight_frame_L xc90_headlight_frame_R xc90_headlightglass_L xc90_headlightglass_R xc90_hood xc_body xc_body2 xc_blackbody xc_chromebody xc_blackFL xc_blackFR xc_blackRL xc_blackRR xc_chromeFL xc_chromeFR xc_chromeRL xc_chromeRR xc_door_FL xc_door_FR xc_door_RL xc_door_RR xc_doorglass_FL xc_doorglass_FR xc_doorglass_RL xc_doorglass_RR xc_sideglass_RL xc_sideglass_RR xc_fender_FL xc_fender_FR xc_mirror_L xc_mirror_R xc_lettering xc_panoramic_roof xc_panoramic_glass xc_roof_rack xc_tailgate_a xc_tailgateglass xc_tailgate_chmsl xc_taillight_L xc_taillight_R xc_taillightsglass_L xc_taillightsglass_R xc_windshield xc_exhaust".split(" "));
// CLA iç mekân malzemeleri (modelde renk yok): 34 torpido+konsol, 40 direksiyon, 11/39 ön koltuklar, 36 arka koltuk
const CLA_IN = { 34: '#1d1e21', 40: '#141518', 11: '#34302f', 39: '#34302f', 36: '#34302f' };
export const CFG = {
  egea: { toGame: (x, y, z) => [x * 0.01, y * 0.01, z * 0.01], wheels: true, belt0: 0.85, lens: 'drop', tri: { paint: 6000, detail: 6500, glass: 300 },
    cls: m => ({ body: 'paint', d_glass: 'glass', glass: 'lens', interior: 'drop', plate: 'plate', tire_mat1: 'wheel' })[m] || 'det',
    col: { chrome: L('#c3c8cd'), silver: L('#a7adb3'), silver_d: L('#6b7076'), r_glass: L('#a3101a'), o_glass: L('#ff8a1c'), milk_glass: L('#e9edf0'), white_led: L('#ffffff'), black: L('#151618'), black_matt: L('#141516'), black_shiny: L('#0c0d0e') } },
  corolla: { toGame: (x, y, z) => [x, y, z], wheels: true, belt0: 0.85, lens: 'drop', tri: { paint: 6000, detail: 6500, glass: 300 },
    cls: m => ({ Paint_Color: 'paint', Index_0_2: 'glass', Index_0_2_SS: 'lens', Index_0_1: 'wheel', metal_white: 'plate' })[m] || 'det',
    // tavan ve direkler dokuda beyaz/boş: GR Sport gibi siyah tavan
    refine: (t, c) => { if (t.cls === 'wheel' && !(c[1] < 0.75 && Math.abs(c[0]) > 0.55)) t.cls = 'det';
      if (t.cls === 'det' && c[1] > 1.0) for (let k = 0; k < 3; k++) if (Math.min(t.c[k * 3], t.c[k * 3 + 1], t.c[k * 3 + 2]) > 0.45) { t.c[k * 3] = t.c[k * 3 + 1] = t.c[k * 3 + 2] = 0.006; } } },
  // CLA: Sketchfab dönüştürülmüş GLB (orijinal glb değil). 18k boya üçgeni kaputta buruşukluk yapıyordu, 45k
  // CLA: malzemeler isimsiz ve beyaz; görerek eşlendi. Modelde teker yok (oyunun AMG jantı takılır)
  cla: { toGame: (x, y, z) => [x, y, z], len: 4.688, y0: 0.13, wheelsAt: { wf: 1.5, wr: -1.229, wR: 0.33, wy: 0.33 }, belt0: 0.8, lens: 'drop', tri: { paint: 45000, detail: 9000, glass: 600, inside: 18000 }, inside: 1, err: 0.002, crease: 60, flags: ['Prune', 'Regularize'], cullIn: 0.3,
    cls: m => { const n = m === 'material' ? 0 : +m.split('_')[1];
      if ([10, 30, 9, 12, 14, 15, 27, 28, 29, 13, 31, 69].includes(n)) return 'paint'; if ([21, 6, 22, 23, 24, 25, 20].includes(n)) return 'glass'; if ([18, 19].includes(n)) return 'lens';
      if ([16, 17, 32, 33, 37, 38].includes(n) || n >= 41 || CLA_IN[n]) return 'det'; return 'drop'; },
    colOf: m => { const n = +m.split('_')[1]; if (CLA_IN[n]) return L(CLA_IN[n]); return n === 32 || n === 33 ? L('#dfe4ea') : n === 16 || n === 17 ? L('#b3121c') : n === 37 || n === 38 ? L('#5c0a0f') : L('#121314'); } },
  // Proace City = Opel Combo E kasası. Z yukarı, ön -Y; parçalar düğüm adıyla (_N)
  proace: { toGame: (x, y, z) => [x, z, -y], y0: 0.2, wheelsAt: { wf: 1.39, wr: -1.39, wR: 0.32, wy: 0.32 }, belt0: 1.0, lensY: 1.1, Sfix: { tail: 1.14 }, lens: 'drop', tri: { paint: 17000, detail: 7000, glass: 400 }, err: 0.006, flags: ['Prune', 'Regularize'], cullIn: 0.3, noSrcN: 1, crease: 55,
    cls: (m, ch, pi) => { const n = +((ch.match(/(?:^|\/)_(\d+)(?:\/|$)/) || [])[1] ?? -1);
      if ([0, 2, 3, 6, 7, 8, 9].includes(n) || (n === 1 && pi === 0)) return 'paint'; if ([4, 10, 11, 12, 13, 20].includes(n)) return 'glass';
      if ([1, 18, 24, 27, 25, 26, 28, 29, 30, 31, 32].includes(n)) return 'det'; return 'drop'; },
    colOf: (m, ch) => { const n = +((ch.match(/(?:^|\/)_(\d+)(?:\/|$)/) || [])[1] ?? -1); return n === 25 || n === 26 ? L('#dfe5ea') : n === 28 || n === 29 ? L('#3a0508') : n === 30 || n === 31 ? L('#b3121c') : n === 32 ? [9, 9, 9] : L('#1c1d1f'); },
    refine: (t, c) => { if (t.c[0] === 9) { const v = c[2] > 1.2 ? L('#e6ebf0') : c[2] < -1.9 ? L('#a5111a') : L('#1c1d1f'); for (let k = 0; k < 9; k++) t.c[k] = v[k % 3]; } } },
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
  // Volvo XC90 MK2 (szymonpasterczyk): metre, ön +z. Seçenekli model: aynı yerde birkaç tampon/çamurluk/ayna sürümü var,
  // yalnız temel dış parçalar alınır (KEEP); iç mekân, mekanik, tekerler atılır. Teker yeri yuvalardan ölçüldü
  xc90: { toGame: (x, y, z) => [x, y, z], y0: 0.16, Sfix: { y0: 0.3, tail: 1.0 }, wheelsAt: { wf: 1.58, wr: -1.38, wR: 0.375, wy: 0.375 }, belt0: 1.0, lens: "drop", tri: { paint: 22000, detail: 11000, glass: 500, inside: 16000 }, inside: 1, err: 0.003, flags: ["Prune"], crease: 50, fixWind: 1,
    cls: (m, ch) => { const n = (ch.match(/(?:^|\/)(xc(?:90)?_[A-Za-z0-9_]+)\//) || [])[1] || "";
      if (!XC90_KEEP.has(n)) return "drop"; if (/headlightglass|taillightsglass/.test(n)) return "lens";
      if (m === "material") return "paint"; if (/^xc_glass2?$|^glass/.test(m) || /glass|windshield/.test(n)) return "glass"; return "det"; },
    col: { xc_int: L("#2b2c30"), xc_int2: L("#4a4642"), xc_chrome: L("#c3c8cd"), xc_glasstail: L("#a3101a"), xc_taillightglass: L("#8a0d14"), xc_drl: L("#ffffff"), xc_drlrear: L("#c4121c"), xc_lowhighrear: L("#c4121c"), xc_brake: L("#c4121c"),
      xc_signal_LR: L("#ff8a1c"), xc_signal_RR: L("#ff8a1c"), xc_signal_FL: L("#ff8a1c"), xc_signal_FR: L("#ff8a1c"), xc_signal_mirrors_L: L("#ff8a1c"), xc_signal_mirrors_R: L("#ff8a1c"), mirror: L("#8a9096"),
      xc_low: L("#e9edf0"), xc_high: L("#e9edf0"), xc_fog: L("#e9edf0"), xc_deco: L("#c3c8cd"), xc_black: L("#141516"), xc_black2: L("#141516"), xc_black3: L("#141516") } },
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

// model başına ayarlar: eksen/ölçek, malzeme sınıfı (paint/glass/lens/wheel/plate/det/drop), renk düzeltmeleri, sadeleştirme hedefi
const L = h => { const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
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
  cla: { toGame: (x, y, z) => [x, y, z], len: 4.688, y0: 0.13, wheelsAt: { wf: 1.5, wr: -1.229, wR: 0.33, wy: 0.33 }, belt0: 0.8, lens: 'drop', tri: { paint: 45000, detail: 9000, glass: 600 }, err: 0.002, crease: 60, flags: ['Prune', 'Regularize'], cullIn: 0.3,
    cls: m => { const n = m === 'material' ? 0 : +m.split('_')[1];
      if ([10, 30, 9, 12, 14, 15, 27, 28, 29, 13, 31, 69].includes(n)) return 'paint'; if ([21, 6, 22, 23, 24, 25, 20].includes(n)) return 'glass'; if ([18, 19].includes(n)) return 'lens';
      if ([16, 17, 32, 33, 37, 38].includes(n) || n >= 41) return 'det'; return 'drop'; },
    colOf: m => { const n = +m.split('_')[1]; return n === 32 || n === 33 ? L('#dfe4ea') : n === 16 || n === 17 ? L('#b3121c') : n === 37 || n === 38 ? L('#5c0a0f') : L('#121314'); } },
  // Proace City = Opel Combo E kasası. Z yukarı, ön -Y; parçalar düğüm adıyla (_N)
  proace: { toGame: (x, y, z) => [x, z, -y], y0: 0.2, wheelsAt: { wf: 1.39, wr: -1.39, wR: 0.32, wy: 0.32 }, belt0: 1.0, lensY: 1.1, Sfix: { tail: 1.14 }, lens: 'drop', tri: { paint: 17000, detail: 7000, glass: 400 }, err: 0.006, flags: ['Prune', 'Regularize'], cullIn: 0.3, noSrcN: 1, crease: 55,
    cls: (m, ch, pi) => { const n = +((ch.match(/(?:^|\/)_(\d+)(?:\/|$)/) || [])[1] ?? -1);
      if ([0, 2, 3, 6, 7, 8, 9].includes(n) || (n === 1 && pi === 0)) return 'paint'; if ([4, 10, 11, 12, 13, 20].includes(n)) return 'glass';
      if ([1, 18, 24, 27, 25, 26, 28, 29, 30, 31, 32].includes(n)) return 'det'; return 'drop'; },
    colOf: (m, ch) => { const n = +((ch.match(/(?:^|\/)_(\d+)(?:\/|$)/) || [])[1] ?? -1); return n === 25 || n === 26 ? L('#dfe5ea') : n === 28 || n === 29 ? L('#3a0508') : n === 30 || n === 31 ? L('#b3121c') : n === 32 ? [9, 9, 9] : L('#1c1d1f'); },
    refine: (t, c) => { if (t.c[0] === 9) { const v = c[2] > 1.2 ? L('#e6ebf0') : c[2] < -1.9 ? L('#a5111a') : L('#1c1d1f'); for (let k = 0; k < 9; k++) t.c[k] = v[k % 3]; } } },
};

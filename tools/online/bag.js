// oda.js'in açtığı iki sayfaya bağlanır. Komut: node bag.js kapat
const { chromium } = require('../arac/olc/ortak');
async function bag() { const b = await chromium.connectOverCDP('http://127.0.0.1:9333'), S = {}; for (const c of b.contexts()) for (const p of c.pages()) { const ad = await p.evaluate(() => window.name).catch(() => ''); if (ad) S[ad] = p; } return { H: S.kuran, K: S.katilan, b }; }
const bek = ms => new Promise(r => setTimeout(r, ms)); module.exports = { bag, bek }; if (require.main === module && process.argv[2] === 'kapat') require('http').get('http://127.0.0.1:9002/__kapat').on('error', () => {});

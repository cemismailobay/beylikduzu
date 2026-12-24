// açık atölyede kod çalıştırır (oyunun içindeki her ada erişir): node tools/atolye/de.js "return me.x" | -f dosya.js. Resim: at.foto('ad') ... return at.levha('dosya', sutun)
const [a, b] = process.argv.slice(2), kod = a === '-f' ? require('fs').readFileSync(b, 'utf8') : a;
fetch('http://127.0.0.1:8090/__atolye/kos', { method: 'POST', body: kod }).then(r => r.json()).then(o => { console.log(o.hata ? 'HATA ' + o.hata : JSON.stringify(o.sonuc)); process.exitCode = o.hata ? 1 : 0; }).catch(() => { console.log('HATA atölye kapalı: node tools/atolye/atolye.js --gizli'); process.exitCode = 1; });

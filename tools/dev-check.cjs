// node --expose-internals --preserve-symlinks-main tools/dev-check.cjs
const fs = require('node:fs'), assert = require('node:assert/strict')
const parser = require('internal/deps/acorn/acorn/dist/acorn')
const walk = require('internal/deps/acorn/acorn-walk/dist/walk')
const js=fs.readdirSync('.',{recursive:true}).filter(n=>/\.[cm]?js$/.test(n))
let ast
for(const name of js) {
  const code=fs.readFileSync(name,'utf8')
  const tree=parser.parse(code,{ecmaVersion:'latest',sourceType:name.endsWith('.cjs')?'script':'module',allowReturnOutsideFunction:/^tools[\\/]atolye[\\/]/.test(name),locations:true})
  if(name==='game.js') ast=tree
}
const funcs=new Set(),duplicates=[],ids=new Set(),html=fs.readFileSync('index.html','utf8')
for(const s of ast.body){
  if(s.type==='FunctionDeclaration'){if(funcs.has(s.id.name))duplicates.push(s.id.name);funcs.add(s.id.name)}
  if(s.type==='ImportDeclaration')assert.ok(fs.existsSync(s.source.value.split('?')[0]),s.source.value)
}
walk.simple(ast,{CallExpression(c){if(c.callee.name==='$' && c.arguments[0]?.type==='Literal')ids.add(c.arguments[0].value)}})
const game=fs.readFileSync('game.js','utf8')
console.log(js.length,'scripts',funcs.size,'functions',ids.size,'IDs',duplicates,'duplicate functions')
console.log('Check dynamic IDs:',[...ids].filter(id=>!html.includes('id="'+id+'"')&&!game.includes('id="'+id+'"')&&!game.includes(".id = '"+id+"'")).slice(0,30))
async function check(){
  const {track,lead,impact,suspension,pursuitStep}=await import('data:text/javascript;base64,'+fs.readFileSync('lib/simulation.js').toString('base64'))
  const o={}
  assert.ok(track(o,0,0,100));assert.equal(track(o,1,0,180),false)
  assert.equal(o.motion.vx,12.5);assert.ok(lead(o.motion,260)<=.10)
  assert.equal(lead(o.motion,500),0);assert.ok(track(o,300,0,510));assert.equal(o.motion.vx,0)
  assert.equal(impact(4),0);assert.ok(impact(30)>impact(15)*2)
  for(const hz of [20,30,60,120]){
    const car={};for(let n=0;n<hz*2;n++)suspension(car,.06,-.03,1/hz)
    assert.ok(Math.abs(car.roll-.06)<.0005 && Math.abs(car.pitch+.03)<.0005)
    const p={left:45,lost:0,close:0};for(let i=0;i<hz*3;i++)pursuitStep(p,1/hz,4,true)
    assert.equal(pursuitStep(p,1/hz,4,true),'caught')
    assert.equal(pursuitStep(p,10,160,true),'escaped')
  }
  const {LocalPeer}=await import('data:text/javascript;base64,'+fs.readFileSync('lib/local-room.js').toString('base64'))
  const host=new LocalPeer('test'), client=new LocalPeer()
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('room timeout')),3000)
      host.on('connection',c=>c.on('data',m=>c.send({echo:m})))
      const c=client.connect('test')
      c.on('open',()=>c.send({car:0,ak:0}))
      c.on('data',m=>{assert.deepEqual(m.echo,{car:0,ak:0}); clearTimeout(timer);resolve()})
    })
  }finally{host.destroy();client.destroy()}
  console.log('OK: local room, network motion, suspension, damage, patrol')
}
check().catch(e=>{console.error(e);process.exitCode=1})

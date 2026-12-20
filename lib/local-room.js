// Sadece aynı tarayıcı profili ve aynı yerel adresteki sekmeler.
class Events {
  handlers = new Map()
  on(name,fn) {
    if (!this.handlers.has(name)) this.handlers.set(name,new Set())
    this.handlers.get(name).add(fn)
    return this
  }
  emit(name,data) { for(const fn of this.handlers.get(name)||[])fn(data) }
}
class Link extends Events {
  constructor(peer,id) {
    super()
    this.peer=peer
    this.id=id
    this.open=false
    this.last=Date.now()
    peer.links.set(id,this)
  }
  send(data){if(this.open)this.peer.post(this.id,'data',data)}
  close(notify=true) {
    if(!this.peer.links.delete(this.id))return
    if(notify)this.peer.post(this.id,'bye')
    this.open=false
    this.emit('close')
  }
}
export class LocalPeer extends Events {
  links=new Map()
  id=crypto.randomUUID()
  constructor(room){
    super()
    this.host=typeof room==='string'
    if(this.host)this.listen(room)
    queueMicrotask(()=>this.emit('open',this.id))
    this.exit=()=>this.destroy()
    globalThis.addEventListener?.('pagehide',this.exit)
  }
  listen(room){
    this.bus=new BroadcastChannel('bdz-dev-'+room)
    this.bus.onmessage=({data:m})=>{
      if(m.to!==this.id && !(this.host && m.type==='join'))return
      let link=this.links.get(m.from)
      if(m.type==='join' && this.host && !link){
        link=new Link(this,m.from)
        this.emit('connection',link)
        this.post(link.id,'ack')
        link.open=true
        link.emit('open')
      } else if(m.type==='ack' && !this.host && this.links.has('host')){
        link=this.links.get('host')
        this.links.delete('host')
        link.id=m.from
        this.links.set(m.from,link)
        link.open=true
        link.emit('open')
      }
      if(!link)return
      link.last=Date.now()
      if(m.type==='data')link.emit('data',m.payload)
      if(m.type==='bye')link.close(false)
    }
    this.timer=setInterval(()=>{
      for(const link of this.links.values()){
        if(Date.now()-link.last>30000)link.close()
        else if(link.open)this.post(link.id,'alive')
      }
    },4000)
  }
  post(to,type,payload){this.bus.postMessage({from:this.id,to,type,payload})}
  connect(room){
    this.listen(room)
    const link=new Link(this,'host')
    this.post('host','join')
    return link
  }
  destroy(){
    if(this.destroyed)return
    this.destroyed=true
    for(const link of this.links.values())link.close()
    clearInterval(this.timer)
    this.bus?.close()
    globalThis.removeEventListener?.('pagehide',this.exit)
  }
}

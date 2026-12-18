// Canned exercises. Only this small, fixed collection of sample records can be reviewed.
import { samples } from './samples.js'
export const count = a => a.toString(2).split('1').length - 1
export const group = i => i < 3 ? 0 : i < 6 ? 1 : 2
export const all = i => (1 << samples[i].tags.length) - 1
export function model(done = 0) {
  return { index: 0, flags: samples.map(() => 0), done, frame: 0, playing: false, preview: false, zoom: false }
}
export function areas(i, n) {
  const file = samples[i]
  if (!file.track) return file.areas
  const row = file.track[n]
  return [row.slice(0, 4), row.slice(4)]
}
export function command(m, key) {
  const [verb, arg] = key.split(':'), j = Number(arg), i = m.index
  if (verb === 'file' && samples[j]) {
    m.index = j
    m.preview = m.playing = m.zoom = false
    m.frame = 0
    return 'open'
  }
  if (verb === 'play' && samples[i].track) {
    if (m.frame === 107) m.frame = 0
    m.playing = !m.playing
    return 'tap'
  }
  if (verb === 'seek' && samples[i].track && Number.isInteger(j)) {
    m.frame = Math.max(0, Math.min(107, j))
    m.playing = false
    return 'move'
  }
  if (verb === 'zoom' && !samples[i].track) {
    m.zoom = !m.zoom
    return 'move'
  }
  if (verb === 'preview') {
    if (m.flags[i] !== all(i)) return 'flag'
    m.preview = !m.preview
    m.zoom = false
    if (m.preview && samples[i].track) {
      m.playing = true
      m.frame = 0
    } else m.playing = false
    return m.preview ? 'complete' : 'back'
  }
  if (verb === 'reset' || (verb === 'mask' && samples[i].tags[j] && !m.preview)) {
    m.preview = false
    m.flags[i] = verb === 'reset' ? 0 : m.flags[i] ^ (1 << j)
    m.done &= ~(1 << i)
    return m.flags[i] === all(i) ? 'qr' : 'tap'
  }
  return 'flag'
}
export const canSave = m => m.preview && m.flags[m.index] === all(m.index)
export function flatten(ctx, original, index) {
  // PNG output is a new, opaque raster with no selectable text or document layers.
  if (samples[index].track) throw Error('Use the rendered MP4 for a clip.')
  ctx.drawImage(original, 0, 0, 960, 1240)
  ctx.fillStyle = '#06090f'
  for (const a of areas(index, 0)) ctx.fillRect(...a)
}
const white = '#f3f8ff', light = '#acc3de', mint = '#59f4db', navy = '#0b162c', gold = '#ffc66d'
export function draw(g, m, frame, t = 0, hot = '', sound = true, msg = '') {
  const file = samples[m.index], bits = m.flags[m.index], video = !!file.track
  const ready = bits === all(m.index), reviewing = m.preview
  const hits = []
  function box(x,y,w,h,c) {g.fillStyle=c; g.fillRect(x,y,w,h)}
  function label(v,x,y,n,c=white,align='left',bold=600,w=1500) {
    g.fillStyle=c;g.textAlign=align;g.textBaseline='middle'
    g.font=bold+' '+n+'px Arial, sans-serif'
    g.fillText(String(v),x,y,w)
  }
  function poly(ps,c,stroke=false) {
    g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()
    if(stroke){g.strokeStyle=c;g.lineWidth=1.4;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function panel(x,y,w,h,c,edge,cut=13) {
    const path=[[x+cut,y],[x+w,y],[x+w,y+h-cut],[x+w-cut,y+h],[x,y+h],[x,y+cut]]
    poly(path,c)
    if(edge)poly(path,edge,true)
  }
  function hit(k,name,x,y,w,h,on,disabled=false) {
    hits.push({k,name,x,y,w,h,on,disabled})
  }
  function button(k,name,x,y,w,h,primary=false,disabled=false,sz=21) {
    const focused=hot===k&&!disabled
    const fill=g.createLinearGradient(x,y,x,y+h)
    fill.addColorStop(0,disabled?'#19263b':primary?(focused?'#b4fff6':'#72ffdc'):focused?'#315079':'#233c61')
    fill.addColorStop(1,disabled?'#142136':primary?'#35dbd1':'#172949')
    panel(x,y+5,w,h,primary&&!disabled?'#0a877e':'#050b18',null,9)
    panel(x,y,w,h,fill,focused?white:disabled?'#2e4159':primary?'#a1fff3':'#466189',9)
    label(name,x+w/2,y+h/2+1,sz,disabled?'#8093ac':primary?'#092033':white,'center',700,w-17)
    hit(k,name,x,y,w,h,undefined,disabled)
  }
  function tick(x,y,col) {
    g.strokeStyle=col;g.lineWidth=3.7;g.lineJoin='round'
    g.beginPath();g.moveTo(x-9,y);g.lineTo(x-2,y+7);g.lineTo(x+10,y-8);g.stroke()
  }
  function brackets(x,y,w,h,col,len=19) {
    for(const sx of [0,1])for(const sy of [0,1]){
      box(x+sx*w,y+sy*h,sx?-len:len,sy?-3:3,col)
      box(x+sx*w,y+sy*h,sx?-3:3,sy?-len:len,col)
    }
  }
  g.save()
  box(0,0,1600,900,'#060f22')
  const sky=g.createRadialGradient(527,429,10,544,429,610)
  sky.addColorStop(0,'#285078');sky.addColorStop(.67,'#102a4a');sky.addColorStop(1,'#071429')
  box(0,85,1600,682,sky)
  // Concentric rails and a perspective grid beneath the floating media tray.
  for(let i=-16;i<=16;i++)poly([[528+i*32,564],[529+i*32,564],[530+i*123,775],[528+i*123,775]],'#2f69944d')
  for(const h of [586,609,639,683,748])box(0,h,1050,1.5,'#46759a51')
  for(let l=0;l<4;l++){
    g.beginPath();g.ellipse(529,686,334+l*31,58+l*8,0,0,Math.PI*2)
    g.strokeStyle=l===1?'#36b3cb77':'#48759b4d';g.lineWidth=l===1?3:1.5;g.stroke()
  }
  for(let j=0;j<126;j++){
    let a=j*.049867+t*.095, r=j%7===0?352:346
    box(528+Math.sin(a)*r,418+Math.cos(a)*r,3,j%7===0?8:3,'#5ebde254')
  }
  box(0,0,1600,84,navy);box(0,84,1600,2,'#305073')
  for(let i=0;i<3;i++)box(42+i*13,38-7*i,9,25+i*4,i===2?mint:'#70adff')
  label('Station Arcade',98,44,29)
  box(325,23,2,40,'#385373');label('Redaction',350,44,28,mint)
  const family=group(m.index)
  ;['EPS files','Law firm','Body Cam'].forEach((s,i)=>{
    const x=570+i*165,on=family===i
    if(on||hot==='group:'+i)panel(x,16,154,52,on?'#123b4c':'#1b3358',on?mint:'#416084',9)
    label(s,x+77,43,21,on?mint:light,'center')
    hit('group:'+i,s,x,16,154,52,on)
  })
  button('sound',sound?'Sound on':'Muted',1170,18,143,46,false,false,19)
  button('exit','Back to stations',1328,18,228,46,false,false,19)
  const bob=video?0:Math.sin(t*1.5)*3
  let w=video?942:m.zoom?870:490,h=w*(video?540:1240)/960,x=526-w/2,y=video?145:m.zoom?-98:109+bob
  if(!video){
    for(let side=0;side<2;side++) {
      const start=side?808:51
      for(let row=0;row<6;row++)box(start,149+row*9,26+9*((row+side)%3),2,'#66b3d682')
    }
    if(!m.zoom){
      label('PAPER',52,232,17,'#7bb4d9');label('0'+(m.index%3+1)+' / 03',52,267,27)
      label('TRAINING',806,232,17,'#7bb4d9');label('COPY',806,263,24)
    }
  }
  g.save()
  g.beginPath();g.rect(30,99,997,652);g.clip()
  if(!video&&!m.zoom) {
    g.save();g.translate(525,y+h/2);g.rotate(-.044);g.shadowColor='#000b';g.shadowBlur=24
    box(-w/2-4,-h/2+5,w,h,'#9faec9');g.restore()
    g.save();g.translate(525,y+h/2);g.rotate(.022);box(-w/2,-h/2,w,h,'#d3e0eb');g.restore()
  }
  g.shadowColor='#000a';g.shadowBlur=24;g.shadowOffsetY=9
  box(x-4,y-4,w+8,h+8,'#253e5c');g.shadowBlur=0;g.shadowOffsetY=0
  if(frame)g.drawImage(frame,x,y,w,h)
  else label('Loading sample…',526,421,25,white,'center')
  brackets(x-11,y-11,w+22,h+22,reviewing?mint:'#66c9ff')
  if(frame)areas(m.index,m.frame).forEach(([u,v,r,s],i)=>{
    const X=x+u*w/960,Y=y+v*w/960,W=r*w/960,H=s*w/960,active=!!(bits&(1<<i))
    const key='mask:'+i, edge=active?mint:gold
    if(active)box(X,Y,W,H,'#06090f')
    if(!reviewing){
      if(!active)box(X,Y,W,H,hot===key?'#ffb2334a':'#ffba3328')
      g.lineWidth=hot===key?3:1.6;g.strokeStyle=hot===key?'#38dfef':edge;g.strokeRect(X,Y,W,H)
      brackets(X-1,Y-1,W+2,H+2,edge,9)
      const dy=video?Y-1:Y+H/2-13
      box(X-28,dy,27,26,edge);label(i+1,X-15,dy+14,16,navy,'center',700)
      hit('area:'+i,file.tags[i],X-28,Y,W+28,H,active)
    }
  })
  g.restore()
  if(video){
    label('BWC   /   SIMULATION',53,118,17,'#90c5ed')
    label(reviewing?'MASKED PREVIEW':'SOURCE   +   TRACKS',998,118,17,reviewing?mint:light,'right')
    button('play',m.playing?'Pause':'Play',53,692,124,46,false,false,20)
    const frac=m.frame/107
    box(205,711,613,7,'#38516e');box(205,711,613*frac,7,mint)
    box(199+613*frac,702,12,25,'#d5fffa')
    hit('seek','Video position',199,690,625,48)
    label('00:0'+Math.floor(m.frame/18)+' / 00:06',992,714,21,white,'right',600)
  }else button('zoom',m.zoom?'Full page':'Zoom fields',m.zoom?800:48,676,174,48,false,false,19)
  panel(1041,116,519,633,'#030914')
  panel(1036,107,522,633,'#101f39','#3b5676',20)
  box(1060,106,126,4,mint)
  label(file.group.toUpperCase()+'   /   '+(video?'VIDEO':'DOCUMENT'),1066,146,17,mint,'left',700,461)
  label(file.name,1065,195,36,white,'left',700,460)
  label(reviewing?'Review the masked copy.':video?'Choose what to hide throughout the clip.':'Select each field to hide its contents.',1066,240,21,light,'left',400,456)
  const total=file.tags.length,marked=count(bits)
  for(let j=0;j<total;j++)box(1066+j*(462/total),270,462/total-6,6,bits&(1<<j)?mint:'#39516a')
  file.tags.forEach((s,i)=>{
    const a=!!(bits&(1<<i)),key='mask:'+i,Y=303+82*i
    panel(1065,Y+4,464,65,'#050f21',null,10)
    panel(1065,Y,464,65,a?'#103c43':hot===key?'#294462':'#1a3050',hot===key?white:a?'#2ecfbc':'#405a7e',10)
    panel(1081,Y+15,36,35,a?mint:'#2d4568',a?mint:'#5c7899',5)
    if(a)tick(1099,Y+33,navy);else label(i+1,1099,Y+34,20,white,'center')
    label(s,1136,Y+34,23,white,'left',600,246)
    label(a?'Masked':'Visible',1507,Y+34,18,a?mint:gold,'right')
    hit(key,s,1065,Y,464,65,a,reviewing)
  })
  if(video){
    label('TRACKING',1068,487,16,'#8ab6d4')
    label('Masks follow the selected areas in all 108 frames.',1067,516,19,light,'left',400,450)
  }
  box(1065,550,463,1,'#36526f')
  label(msg||(reviewing?'Ready to save a separate copy.':marked+' of '+total+' areas masked'),1066,582,20,ready?mint:light,'left',600,448)
  button('reset','Reset',1065,612,125,57,false,!bits,20)
  button(reviewing?'save':'preview',reviewing?'Save masked '+(video?'MP4':'PNG'):'Preview copy',1204,612,324,57,true,!ready)
  if(reviewing){
    label('Edit masks',1072,706,19,light);hit('preview','Edit masks',1065,685,173,43)
    label('Next file  ›',1520,706,20,mint,'right');hit('next','Next file',1320,685,210,43)
  }else label('Fictional samples only',1068,705,18,'#93abc7','left',400)
  box(0,762,1600,138,'#0a162e');box(0,762,1600,2,'#355474')
  label('CASE FILES',44,791,16,light);label(count(m.done)+' / 8 saved',1554,791,17,mint,'right')
  samples.forEach((s,j)=>{
    let X=44+j*190,Y=816,on=j===m.index,done=!!(m.done&(1<<j))
    panel(X,Y+5,179,58,'#030916')
    panel(X,Y,179,58,on?'#194252':'#172a48',on?mint:hot==='file:'+j?white:'#344e73',9)
    const hue=['#84caff','#ffcb90',mint][group(j)]
    if(on)box(X+12,Y+1,106,3,hue)
    if(done)tick(X+27,Y+30,mint)
    else if(j<6){
      box(X+14,Y+20,19,24,'#57809d');box(X+20,Y+15,20,25,hue)
      for(let i=0;i<3;i++)box(X+23,Y+21+i*5,13-i*2,2,navy)
    }else {
      panel(X+12,Y+16,31,27,hue,null,4)
      poly([[X+23,Y+22],[X+23,Y+37],[X+35,Y+29]],navy)
    }
    const name=(j<3?'EPS 0':j<6?'Law 0':'BWC 0')+(j%3+1)
    label(name,X+57,Y+31,21,on?mint:white)
    hit('file:'+j,name+' · '+s.name,X,Y,179,58,on)
  })
  g.restore()
  return hits
}

// Use one decoded image and its matching coordinates for each paint. Slower
// hardware can skip a frame without letting a mask drift onto a previous one.
export function installReview(root, play, prefs, toggleSound, quiet) {
  const stage=root.querySelector('canvas'), layer=root.querySelector('.hit-layer')
  const g=stage.getContext('2d'),m=model(), controls=new Map()
  let imgs=new Map(),hover='',message='',raf=0,origin=0,previous=0,lastFrame=-1
  function request(n) {
    const source=samples[m.index].frames[n]
    if(!source)return
    if(!imgs.has(n)){
      const img=new Image()
      img.onload=()=>{if(root.open&&n===m.frame&&img===imgs.get(n))paint()}
      img.onerror=()=>{if(img===imgs.get(n))message='Cannot display this sample.'}
      img.src=source
      imgs.set(n,img)
    }
    const img=imgs.get(n)
    return img.complete&&img.naturalWidth?img:null
  }
  function paint() {
    if(!root.open)return
    const frame=request(m.frame)
    if(samples[m.index].track) {
      for(let k=m.frame+1;k<m.frame+6;k++)request(k)
      for(const [k] of imgs)if(k<m.frame-3||k>m.frame+6)imgs.delete(k)
    }
    const hits=draw(g,m,frame,quiet()?0:performance.now()/1000,hover,prefs().sound&&prefs().volume,message)
    const keep=new Set()
    for(const r of hits) {
      keep.add(r.k)
      let el=controls.get(r.k)
      if(!el) {
        el=document.createElement(r.k==='seek'?'input':'button')
        el.dataset.key=r.k
        if(r.k==='seek'){
          el.type='range';el.min='0';el.max='107';el.step='1'
          el.oninput=()=>run('seek:'+el.value)
        } else {
          el.type='button'
          el.onclick=()=>run(r.k.replace('area:','mask:'))
        }
        el.onpointerenter=el.onfocus=()=>{hover=r.k.replace('area:','mask:');paint()}
        el.onpointerleave=el.onblur=()=>{hover='';paint()}
        controls.set(r.k,el)
        layer.appendChild(el)
      }
      el.setAttribute('aria-label',r.name)
      if(r.on!==undefined)el.setAttribute('aria-pressed',String(r.on))
      if(r.k==='seek')el.value=String(m.frame)
      el.disabled=!!r.disabled
      el.style.cssText='left:'+r.x/16+'%;top:'+r.y/9+'%;width:'+r.w/16+'%;height:'+r.h/9+'%'
    }
    for(const [k,el] of controls)if(!keep.has(k)){el.remove();controls.delete(k)}
  }
  function tick(now) {
    if(!root.open)return
    if(m.playing){
      m.frame=Math.max(0,Math.min(107,Math.floor((now-origin)*.018)))
      if(m.frame>=107)m.playing=false
    }
    if(lastFrame!==m.frame||(!quiet()&&!samples[m.index].track&&now-previous>48)){
      lastFrame=m.frame;previous=now;paint()
    }
    raf=requestAnimationFrame(tick)
  }
  function download() {
    if(!canSave(m))return
    const file=samples[m.index],img=request(m.frame)
    if(!img&&!file.track){message='Wait for the document to load.';return}
    let href=file.masked
    if(!file.track){
      const buffer=document.createElement('canvas')
      buffer.width=960;buffer.height=1240
      flatten(buffer.getContext('2d'),img,m.index)
      href=buffer.toDataURL('image/png')
    }
    const link=document.createElement('a')
    link.download=file.id+'-masked.'+(file.track?'mp4':'png')
    link.href=href
    root.appendChild(link);link.click();link.remove()
    m.done|=1<<m.index
    message='Download requested  /  '+(file.track?'MP4':'PNG')
    play('complete')
  }
  function run(k) {
    message=''
    if(k==='exit'){root.close();play('back');return}
    if(k==='sound'){toggleSound();paint();return}
    if(k==='save'){download();paint();return}
    if(k==='next')k='file:'+((m.index+1)%samples.length)
    if(k.startsWith('group:'))k='file:'+(+k.split(':')[1]*3)
    if(k.startsWith('file:')){imgs.clear();hover=''}
    const wasPlaying=m.playing
    const cue=command(m,k)
    if(k==='preview'&&m.preview&&quiet())m.playing=false
    if(m.playing&&(!wasPlaying||k==='preview'))origin=performance.now()-m.frame/0.018
    if(!k.startsWith('seek:'))play(cue)
    paint()
  }
  root.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
    if(e.key===' '&&samples[m.index].track&&e.target.tagName!=='BUTTON'){
      e.preventDefault();run('play')
    }else if(/^[123]$/.test(e.key)&&!m.preview&&samples[m.index].tags[+e.key-1]){
      e.preventDefault();run('mask:'+(+e.key-1))
    }
  })
  root.addEventListener('close',()=>{cancelAnimationFrame(raf);m.playing=false;imgs.clear()})
  return (index=0)=>{
    if(root.open)return
    command(m,'file:'+index)
    message=hover=''
    root.showModal()
    root.focus()
    paint()
    raf=requestAnimationFrame(tick)
  }
}

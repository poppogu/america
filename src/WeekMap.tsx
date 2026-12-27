import {useEffect,useRef,useState} from 'react'
import coast from './week-one.json'
import inland from './inland.json'
import {weeks,points} from './trip.json'
import './map.css'

type XY={x:number,y:number}
const edges=[0,5,13,21,30]
const guide=[...coast,...inland]
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

// Normalized Web Mercator, shared by the tile grid, route and marker anchors.
function project(lat:number,lng:number):XY{
  return {x:(lng+180)/360,y:(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2}
}

function layout(anchors:XY[],width:number,height:number){
  const placed:XY[]=[]
  return anchors.map(({x,y})=>{
    if(x<0||x>width||y<0||y>height)return null
    for(let radius=0;radius<230;radius+=10){
      for(let k=0;k<16;k++){
        const angle=k*Math.PI/8
        const a=x+radius*Math.sin(angle), b=y-20-radius*Math.cos(angle)
        if(a<19||b<19||a>width-19||b>height-28|| (a<65&&b<160))continue
        if(placed.some(p=>Math.hypot(p.x-a,p.y-b)<38))continue
        const pin={x:a,y:b}
        placed.push(pin)
        return pin
      }
    }
    return null
  })
}

export function WeekMap({week}:{week:number}){
  const stops=guide.filter(d=>d.day>=weeks[week].start&&d.day<(weeks[week+1]?.start??Infinity))
    .flatMap(d=>d.spots.map(s=>({...s,day:d.day,...project(s.lat,s.lng)})))
  const route=points.slice(edges[week],edges[week+1]+1).map(([lng,lat])=>project(+lat,+lng))
  const frame=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({width:0,height:0})
  const [view,setView]=useState<(XY&{z:number})|null>(null)
  const [active,select]=useState(0)
  const [failed,fail]=useState(false)
  const [visible,show]=useState(false)
  const drag=useRef<(XY&{id:number})|null>(null)
  useEffect(()=>{
    const el=frame.current!
    const resize=new ResizeObserver(([e])=>setSize({width:e.contentRect.width,height:e.contentRect.height}))
    const observer=new IntersectionObserver(([e])=>show(e.isIntersecting),{rootMargin:'200px'})
    resize.observe(el)
    observer.observe(el)
    return ()=>{resize.disconnect();observer.disconnect()}
  },[])
  const {width:w,height:h}=size
  const coords=[...route,...stops]
  const xs=coords.map(p=>p.x),ys=coords.map(p=>p.y)
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
  const fit=Math.max(1,Math.min((w-100)/(r-l),(h-120)/(b-t)))
  const center=view??{x:(l+r)/2,y:(t+b)/2,z:Math.log2(fit/256)}
  const scale=256*2**center.z
  const screen=(p:XY)=>({x:w/2+(p.x-center.x)*scale,y:h/2+(p.y-center.y)*scale})
  const anchors=stops.map(screen),pins=layout(anchors,w,h)
  const z=clamp(Math.round(center.z),1,16),count=2**z,side=scale/count
  const start=screen({x:0,y:0})
  const tiles=[]
  if(visible&&w>0){
    for(let x=Math.floor(-start.x/side);x<(w-start.x)/side;x++)
      for(let y=Math.floor(-start.y/side);y<(h-start.y)/side;y++){
        if(x<0||y<0||x>=count||y>=count)continue
        const url='https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png'
        tiles.push(<img key={url} src={url} alt="" draggable={false} onError={()=>fail(true)}
          style={{left:start.x+x*side,top:start.y+y*side,width:side+.6,height:side+.6}}/>)
      }
  }
  const current=stops[active]
  function focusStop(i:number){
    select(i)
    if(view||!pins[i])setView({x:stops[i].x,y:stops[i].y,z:center.z})
  }
  function zoom(step:number){
    const p=step>0&&!view?current:center
    setView({x:p.x,y:p.y,z:clamp(center.z+step,Math.log2(fit/256)-1,16)})
  }
  const line=route.map(screen).map(p=>p.x+','+p.y).join(' ')
  return <div className="atlas" id={'map'+(week+1)}>
    <div className="map-heading"><b>WEEK 0{week+1}　/　{stops.length} PINS</b>
      <select aria-label="立ち寄り先を選択" value={active} onChange={e=>focusStop(+e.target.value)}>
        {stops.map((s,i)=><option key={s.query} value={i}>{i+1}. Day {s.day}　{s.name}</option>)}
      </select>
    </div>
    <div className="map-frame" ref={frame} role="group" aria-label={'Week '+(week+1)+' の立ち寄り地図'}
      onPointerDown={e=>{
        if((e.target as Element).closest('button,a')||!e.isPrimary)return
        drag.current={id:e.pointerId,x:e.clientX+center.x*scale,y:e.clientY+center.y*scale}
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onLostPointerCapture={()=>{drag.current=null}}
      onPointerMove={e=>{
        const d=drag.current
        if(d&&e.pointerId===d.id)setView({x:clamp((d.x-e.clientX)/scale,l,r),y:clamp((d.y-e.clientY)/scale,t,b),z:center.z})
      }}>
      {tiles}
      <svg aria-hidden="true" width={w} height={h}>
        <polyline points={line} fill="none" stroke="#fff" strokeWidth="6"/>
        <polyline points={line} fill="none" stroke="#185963" strokeWidth="3.5" strokeDasharray="9 4"/>
        {route.map((p,i)=><circle key={i} cx={screen(p).x} cy={screen(p).y} r="4" fill="#185963" stroke="white"/>)}
        {pins.map((p,i)=>p&&<g key={i} stroke="#782a18">
          <line x1={anchors[i].x} y1={anchors[i].y} x2={p.x} y2={p.y} strokeWidth="1.6"/>
          <circle cx={anchors[i].x} cy={anchors[i].y} r="3" fill="#fff"/>
        </g>)}
      </svg>
      {pins.map((p,i)=>p&&<button key={i} className="map-pin" style={{left:p.x,top:p.y}}
        title={stops[i].name} aria-label={(i+1)+' · '+stops[i].name} aria-pressed={active===i} onClick={()=>select(i)}>{i+1}</button>)}
      <div className="map-tools">
        <button aria-label="拡大" onClick={()=>zoom(1)}>＋</button>
        <button aria-label="縮小" onClick={()=>zoom(-1)}>−</button>
        <button onClick={()=>{setView(null);fail(false)}}>全域</button>
      </div>
      <a className="osm" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
    </div>
    {failed&&<div>背景地図を一部取得できませんでした。ピンと一覧は引き続き使えます。</div>}
    <div className="map-card" aria-live="polite">
      <img loading="lazy" src={'./coast/'+current.photo.file} alt={current.name}/>
      <div><b>PIN {active+1}　/　DAY {current.day}</b><h3>{current.name}</h3>
      {current.tag} · {current.time}
      <div className="map-links">
        <button onClick={()=>setView({x:current.x,y:current.y,z:13})}>周辺を拡大</button>
        <a href={'#day'+current.day}>日程を見る →</a>
        <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(current.query)}>Google Maps ↗</a>
      </div></div>
    </div>
    <div className="map-caption">番号を選んで写真を表示。破線は主な経由地を結ぶ概略で、ピンは見学場所・入口などの目安です。</div>
  </div>
}

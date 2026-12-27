import {useEffect,useRef,useState} from 'react'
import {destinations,mapUrl} from './destinations'
import {days,weeks} from './trip.json'
import {decodeRoute,directionsLinks,downloadGpx,routesForDay} from './routes'
import type {Coordinate} from './routes'
import './map.css'

type XY={x:number,y:number}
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

type Location = (typeof destinations)[number]

function Atlas({locations,tracks,label}:{locations:Location[],tracks:Coordinate[][],label:string}){
  const stops=locations.map(s=>({...s,...project(s.lat,s.lng)}))
  const lines=tracks.map(track=>track.map(([lng,lat])=>project(lat,lng)))
  const route=lines.flat()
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
  const fit=Math.max(1,Math.min((w-90)/Math.max(r-l,0.00001),(h-100)/Math.max(b-t,0.00001),256*2**14))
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
  return <div className="atlas atlas-body">
    <div className="map-heading"><b>{label}　/　{stops.length}か所</b>
      <select aria-label="立ち寄り先を選択" value={active} onChange={e=>focusStop(+e.target.value)}>
        {stops.map((s,i)=><option key={s.query} value={i}>{i+1}. Day {s.day}　{s.name}</option>)}
      </select>
    </div>
    <div className="map-frame" ref={frame} role="group" aria-label={label+'の地図'}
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
        {lines.map((track,i)=>{
          const line=track.map(screen).map(p=>p.x+','+p.y).join(' ')
          return <g key={i}>
            <polyline points={line} fill="none" stroke="#fff" strokeWidth="7"/>
            <polyline points={line} fill="none" stroke="#185963" strokeWidth="4"/>
          </g>
        })}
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
        <a href={'#place-'+current.id}>立ち寄り先の詳細 →</a>
        <a href={'#day'+current.day}>日程を見る →</a>
        <a href={mapUrl(current.query)}>Google Maps ↗</a>
      </div></div>
    </div>
    <div className="map-caption">番号を選ぶと写真とスポットの詳細を表示します。</div>
  </div>
}

const restrictions: Record<number, {label:string,url:string}> = {
  5:{label:'Caltrans・州道1号の通行状況',url:'https://roads.dot.ca.gov/?lang=en&roadnumber=1'},
  9:{label:'NPS・ヨセミテの道路状況',url:'https://www.nps.gov/yose/planyourvisit/conditions.htm'},
  10:{label:'NPS・タイオガロードとヨセミテの道路状況',url:'https://www.nps.gov/yose/planyourvisit/conditions.htm'},
  18:{label:'COtrip・US-550の道路状況',url:'https://www.cotrip.org/'},
  22:{label:'NPS・ザイオンの通行状況',url:'https://www.nps.gov/zion/planyourvisit/conditions.htm'},
  26:{label:'NPS・ジョシュアツリーの現況',url:'https://www.nps.gov/jotr/planyourvisit/conditions.htm'},
}

export function WeekMap({week}:{week:number}){
  const [day,setDay]=useState(0)
  const weekDays=days.slice(weeks[week].start-1,(weeks[week+1]?.start??days.length+1)-1)
  const weekRoutes=weekDays.flatMap((_,i)=>routesForDay(weeks[week].start+i).slice(0,1))
  return <div id={'map'+(week+1)} className="weekly-map">
    <label className="route-picker">地図の範囲
      <select value={day} onChange={e=>setDay(+e.target.value)}>
        <option value={0}>Week {week+1} の全ルート</option>
        {weekDays.map((d,i)=><option key={i} value={weeks[week].start+i}>Day {weeks[week].start+i}　{d.title}</option>)}
      </select>
    </label>
    {day ? <DayMap key={day} day={day}/> : <>
      <Atlas key="week" locations={destinations.filter(s=>s.week===week+1)} tracks={weekRoutes.map(r=>decodeRoute(r.line))} label={'Week '+(week+1)}/>
      <p className="road-credit">走行ラインはOSRMで取得した道路に沿った計画経路です。日を選ぶと距離・所要時間・代替案を表示します。</p>
    </>}
  </div>
}

export function DayMap({day}:{day:number}){
  const options=routesForDay(day)
  const [variant,setVariant]=useState(0)
  const route=options[variant]
  const restriction=restrictions[day]
  const label='Day '+day
  return <div className="daily-map">
    {options.length>1&&<label className="route-picker">走行案
      <select value={variant} onChange={e=>setVariant(+e.target.value)}>
        {options.map((r,i)=><option key={r.id} value={i}>{r.title}</option>)}
      </select>
    </label>}
    {route?<div className="route-summary">
      <strong>{route.title}</strong>
      <span>道路データ 約{route.km}km・{Math.floor(route.minutes/60)}時間{route.minutes%60}分</span>
      <span>旅程の概算 {days[day-1].km}km</span>
    </div>:<p>バイク走行予定なし。この日の候補地を表示しています。</p>}
    <Atlas key={route?.id??day} locations={destinations.filter(s=>s.day===day)}
      tracks={route?[decodeRoute(route.line)]:[]} label={label}/>
    {route&&<>
      <div className="route-actions">
        <button onClick={()=>downloadGpx(day,route)}>GPXを保存</button>
        {directionsLinks(route.via).map((leg,i,all)=><a key={leg.url} href={leg.url} title={leg.label}>
          Google Maps{all.length>1?'（区間'+(i+1)+'）':''} ↗
        </a>)}
        {restriction&&<a href={restriction.url}>{restriction.label} ↗</a>}
      </div>
      <p className="road-credit">走行時間は休憩・観光・渋滞を除いた目安です。経路は当日の道路・天候・園内規制を確認して利用してください。簡略化した経路は2026年12月27日取得の<a href="https://routing.openstreetmap.de/">OSRM</a>・<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>データに基づきます。</p>
    </>}
  </div>
}

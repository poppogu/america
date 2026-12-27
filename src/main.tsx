import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Notes,NotePage,NoteIndex} from './notes'
import {days,weeks,gear,tasks,photos,budget,points,boundaries} from './trip.json'
import './style.css'
import {DestinationIndex,DestinationPage} from './DestinationPages'
import {DayMap,WeekMap} from './WeekMap'
import {decodeRoute,routesForDay} from './routes'
import {DayStays,StaysIndex} from './Stays'
import {Fragment} from "react"
import {StopGuide,StopPhotos} from './StopGuide'

const pad = (n:number)=>String(n).padStart(2,'0')
const distance = (list:typeof days)=>list.reduce((sum,d)=>sum+d.km,0).toLocaleString('en-US')+' km'
function useStored(key:string,initial:string){
  const [value,set]=useState(()=>{try{return localStorage.getItem(key)??initial}catch{return initial}})
  return [value,(v:string)=>{set(v);try{localStorage.setItem(key,v)}catch{/* session only */}}] as const
}

function RouteMap(){
  const xy=([x,y]:(number|string)[])=>[60+(+x+124.7)*45,46+(42.8- +y)*48]
  return <article><b>ROUTE OVERVIEW</b><h2>西部5州を一周する</h2>
    {weeks.map((w,i)=><button key={w.start} onClick={()=>{location.hash='map'+(i+1)}}>Week {i+1} ↗</button>)}
    <svg viewBox="0 0 1000 570" role="img" aria-label="ロサンゼルス発着の周遊ルート概略図">
      {boundaries.map((b,i)=><polygon key={i} points={b.map(xy).join(' ')} fill="#f6e6c9" stroke="#baa88a"/>)}
      {days.map((_,i)=>{
        const route=routesForDay(i+1)[0]
        if(!route) return null
        const week=weeks.filter(w=>w.start<=i+1).length-1
        return <polyline key={i} points={decodeRoute(route.line).map(xy).join(' ')}
          fill="none" stroke={['#167791','#34724d','#bd4d1a','#73518a'][week]} strokeWidth="5"/>
      })}
      {points.slice(0,-1).map((p,i)=>{
        const [x,y]=xy(p)
        return <g key={i}><circle cx={x} cy={y} r="5"/>
          {([0,5,6,8,10,13,14,16,19,23,28].includes(i))&&
          <text x={x+ +p[3]} y={y+ +p[4]} textAnchor={+p[3]<0?'end':'start'}>{p[2]}</text>}</g>
      })}
    </svg>色は週ごとの計画経路。週別地図で日を選ぶと経路の詳細を見られます。
  </article>
}

function Week({index,date}:{index:number,date:string}){
  const w=weeks[index]
  const list=days.slice(w.start-1,(weeks[index+1]?.start??days.length+1)-1)
  return <article id={'w'+index}>
    <section><div><b>WEEK {pad(index+1)}</b><h2>{w.name}</h2></div><strong>{distance(list)}</strong></section>
    <p>{w.intro}</p>
    <WeekMap week={index}/>
    <div className="gallery">{photos.filter(p=>[[2],[3,4],[7,8,9],[12]][index].includes(p.id)).map(p=>
      <figure key={p.id}><img loading="lazy" src={'./photo'+p.id+'.jpg'} alt={p.alt}/>
        <figcaption>{p.alt}<br/><a href={p.url}>{p.credit}</a>
        {[3,4,9].includes(p.id)&&<a href="https://creativecommons.org/licenses/by-sa/3.0/"> · CC BY-SA 3.0</a>}
        {p.id===8&&<a href="https://creativecommons.org/licenses/by/2.0/"> · CC BY 2.0</a>}</figcaption>
      </figure>)}</div>
    <StopGuide week={index}/>
    {list.map((d,i)=>{
      const n=w.start+i
      const when=new Date(date+'T12:00:00')
      when.setDate(when.getDate()+n-1)
      return <Fragment key={n}><a className="row" href={'#day'+n}>
        <b>DAY {pad(n)}<br/>{date&&when.toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})}</b>
        <strong>{d.title}</strong><span>{d.city}</span><em>{d.km?d.km+' km':d.kind}</em><i>→</i>
      </a><StopPhotos day={n}/></Fragment>
    })}
  </article>
}

function Day({n}:{n:number}){
  const d=days[n-1]
  return <article><b>DAY {pad(n)} / {d.kind}　{d.km} km</b>
    <h2>{d.title}</h2>{days[n-2]?.city??'日本'} → {d.city}
    <p>{d.description}</p><aside>{d.note}</aside>
    <h3>走行ルートと立ち寄り地図</h3>
    <DayMap key={n} day={n}/>
    <DayStays day={n}/>
    <h3>立ち寄り候補と到着地</h3>
    {[...new Set([...d.spots,d.destination])].map(q=><div key={q}><a className="map" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)}>{q} ↗</a></div>)}
    <StopGuide day={n}/>
    <Notes day={n}/>
    <footer>{n>1&&<a href={'#day'+(n-1)}>← Day {n-1}</a>}
      <a href={'#w'+weeks.filter(w=>w.start<=n).map((_,i)=>i).pop()}>週の一覧</a>
      {n<days.length&&<a href={'#day'+(n+1)}>Day {n+1} →</a>}</footer>
  </article>
}

function Task({i}:{i:number}){
  const [v,set]=useStored('west-loop:task'+i,'false')
  return <label><input type="checkbox" checked={v==='true'} onChange={e=>set(String(e.target.checked))}/> {tasks[i]}</label>
}
function Home(){
  const [date,setDate]=useStored('west-loop:date','')
  return <><header><div><small>LOS ANGELES　/　ROUND TRIP</small><h1>THE WEST<br/>LOOP.</h1>
    <p>ハーレーで巡る、アメリカ西部{days.length}日間。</p><small>{distance(days)}　 /　 CA · NV · UT · CO · AZ</small>
    <br/><a href={photos[0].url}>{photos[0].credit}</a></div></header>
    <main>
      <div className="site-guides" aria-label="旅のガイド">
        <a href="#destinations">立ち寄り先 →<span>写真・見どころ・滞在時間</span></a>
        <a href="#stories">旅先を深掘り →<span>地形・生態・歴史・文化</span></a>
        <a href="#motorcycle">バイク旅ガイド →<span>免許・レンタル・給油・交通ルール</span></a>
      </div>
      <RouteMap/><label>出発日（仮） <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
      {weeks.map((w,i)=><Week key={w.start} index={i} date={date}/>)}
      <Notes/>
      <article id="prep"><h2>旅の準備</h2>
      <details><summary>概算予算　{budget.reduce((a,b)=>a+b.amount,0)}万円（1ドル155円想定）</summary>
        {budget.map(b=><section key={b.label}>{b.label}<strong>{b.amount}万円</strong></section>)}</details>
      <details open><summary>出発前チェック（端末内に保存）</summary>{tasks.map((t,i)=><Task key={t} i={i}/>)}</details>
      {gear.map(([k,v])=><p key={k}><strong>{k}</strong>{v}</p>)}</article><footer><a href="#top">↑ TOP</a></footer>
    </main></>
}

function App(){
  const [hash,set]=useState(location.hash.slice(1))
  useEffect(()=>{
    const change=()=>set(location.hash.slice(1))
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{(document.getElementById(hash)??document.body).scrollIntoView()},[hash])
  const n=Number(hash.match(/^day(\d+)$/)?.[1])
  let page
  if(days[n-1]) page=<Day n={n}/>
  else if(hash==='destinations') page=<DestinationIndex/>
  else if(hash==='stories') page=<NoteIndex kind="story"/>
  else if(hash==='stays') page=<StaysIndex/>
  else if(hash==='motorcycle') page=<NoteIndex kind="ride"/>
  else if(hash.startsWith('place-')) page=<DestinationPage id={hash.slice(6)}/>
  else if(hash.startsWith('note-')) page=<NotePage id={hash.slice(5)}/>

  return <><nav id="top"><a href="#top">◆ THE WEST LOOP</a>
    {weeks.map((_,i)=><a key={i} href={'#w'+i}>Week {i+1}</a>)}
    <a href="#destinations">立ち寄り先</a><a href="#stories">読み物</a>
    <a href="#stays">食事と宿</a><a href="#motorcycle">バイク旅</a><a href="#prep">準備</a></nav>
    {page?<main key={hash}>{page}</main>:<Home/>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)

import {useState} from 'react'
import guide from './week-one.json'
import {days} from './trip.json'
import './coast.css'

export function Coast({day}:{day?:number}){
  const [selected,setSelected]=useState(5)
  const n=day??selected
  const entry=guide.find(g=>g.day===n)
  if(!entry) return null
  return <div className="coast" id="coast">
    <b>PACIFIC COAST　/　{guide.flatMap(g=>g.spots).length} STOPS</b>
    {!day&&<>
      <h3>海沿いの寄り道ガイド</h3>
      <div className="coast-days" role="group" aria-label="日別のおすすめ">
        {guide.map(g=><button key={g.day} aria-pressed={n===g.day} onClick={()=>setSelected(g.day)}>
          <span>DAY {g.day}</span>{days[g.day-1].city}
        </button>)}
      </div>
    </>}
    <div aria-live="polite">
      <h3>Day {n}　{entry.title}</h3>
      <p>{entry.tip}</p>
      {n===5&&<a className="road" href="https://roads.dot.ca.gov/?lang=en&roadnumber=1">Caltrans で州道1号の規制を確認 ↗</a>}
      <div className="stops">{entry.spots.map((s,i)=>
        <div key={s.query} className="stop">
          <div><b>0{i+1}</b>　{s.tag} <span>{s.time}</span></div>
          <figure className="spot-photo">
            <a href={"./coast/"+s.photo.file} target="_blank" rel="noreferrer"><img src={"./coast/"+s.photo.file} alt={s.name+"の写真を拡大"}/></a>
            <figcaption><a href={s.photo.url}>{s.photo.author}</a> · <a href={s.photo.terms}>{s.photo.license}</a> · 縮小表示</figcaption>
          </figure>
          <h4>{s.name}</h4><p>{s.body}</p>
          <div className="out"><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.query)}>地図 ↗</a>
          <a href={s.url}>{s.source} ↗</a></div>
        </div>)}</div>
      <div className="coast-foot">2026.12.27 調査　／　滞在時間は計画の目安。運行・規制・予約条件は出発前に再確認。
        {!day&&<a href={'#day'+n}>Day {n} の行程を見る →</a>}
      </div>
    </div>
  </div>
}

export function StopPhotos({day}:{day:number}){
  const entry=guide.find(g=>g.day===day)
  if(!entry) return null
  return <div className="stop-grid">
    {entry.spots.map(s=><a key={s.query} href={'#day'+day}>
      <img loading="lazy" src={'./coast/'+s.photo.file} alt=""/>
      <strong>{s.name}</strong>
    </a>)}
  </div>
}

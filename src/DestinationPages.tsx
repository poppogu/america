import {useState} from 'react'
import {destinations,mapUrl} from './destinations'
import details from './destination-details.json'
import {days,weeks} from './trip.json'
import {Notes} from './notes'
import './reader.css'

export function DestinationIndex(){
  const [week,setWeek]=useState(0)
  const [query,setQuery]=useState('')
  const term=query.trim().normalize('NFKC').toLowerCase()
  const list=destinations.filter(s=>(!week||s.week===week)&&
    [s.name,s.query,s.tag,days[s.day-1].city].some(v=>v.normalize('NFKC').toLowerCase().includes(term)))
  return <div className="reader">
    <h1>立ち寄り先</h1><p>写真から気になる場所を選んで、当日の予定に組み込む。</p>
    <div className="directory-controls">
      <div role="group" aria-label="週で絞り込む">{[0,1,2,3,4].map(i=>
        <button key={i} aria-pressed={week===i} onClick={()=>setWeek(i)}>{i?'Week '+i:'すべて'}</button>
      )}</div>
      <label>場所・街を検索 <input type="search" value={query} onChange={e=>setQuery(e.target.value)} /></label>
    </div>
    <p aria-live="polite">{list.length} / {destinations.length} か所</p>
    <div className="editorial-list">{list.map(s=><a className="editorial-card" key={s.id} href={'#place-'+s.id}>
      <img src={'./coast/'+s.photo.file} alt="" loading="lazy"/>
      <div><b>DAY {s.day} · {s.tag}</b><h2>{s.name}</h2><p>{s.time}</p></div>
    </a>)}</div>
  </div>
}

export function DestinationPage({id}:{id:string}){
  const spot=destinations.find(s=>s.id===id)
  const detail=details[id as keyof typeof details]
  if(!spot||!detail)return <article className="reader"><h1>場所が見つかりません</h1><a href="#destinations">立ち寄り先の一覧へ →</a></article>
  const nearby=destinations.filter(s=>s.day===spot.day&&s.id!==spot.id)
  return <article className="reader">
    <a className="back-link" href="#destinations">← 立ち寄り先</a>
    <b>WEEK {spot.week}　/　DAY {spot.day}　/　{spot.tag}</b>
    <h1>{spot.name}</h1>
    <div className="reader-meta"><span>滞在目安 {spot.time}</span><span>到着地 {days[spot.day-1].city}</span></div>
    <figure className="reader-photo">
      <a href={'./coast/'+spot.photo.file}><img src={'./coast/'+spot.photo.file} alt={spot.name}/></a>
      <figcaption><a href={spot.photo.url}>{spot.photo.author}</a> · <a href={spot.photo.terms}>{spot.photo.license}</a></figcaption>
    </figure>
    <div className="place-actions">
      <a className="primary-link" href={mapUrl(spot.query)}>Google Maps ↗</a>
      <a href={'#day'+spot.day}>Day {spot.day} の旅程 →</a>
      <a href={'#map'+spot.week}>週の地図 →</a>
    </div>
    <h2>現地で見るところ</h2><p>{detail.view}</p>
    <aside><h2>当日の組み込み方</h2><p>{detail.planning}</p></aside>
    <div className="reader-sources"><a href={spot.url}>{spot.source}で現地情報を確認 ↗</a></div>
    {nearby.length>0&&<div className="reader-related"><h2>同じ日の候補</h2>
      {nearby.map(s=><a key={s.id} href={'#place-'+s.id}>{s.name} →</a>)}
    </div>}
    <Notes spot={spot.id}/>
    <footer><a href={'#w'+(spot.week-1)}>{weeks[spot.week-1].name}へ →</a></footer>
  </article>
}

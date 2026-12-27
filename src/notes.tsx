/// <reference types="vite/client" />
import {destinations} from './destinations'

type Note = {
  kind?: 'story' | 'ride'
  topic?: string
  title: string
  summary?: string
  days?: number[]
  spots?: string[]
  date: string
  paragraphs: string[]
  phrases?: string[]
  comparison?: {heading: string, columns: string[], rows: string[][]}
  sources: {label: string, url: string}[]
}
const files = import.meta.glob<Note>('./notes/*.json', {eager:true, import:'default'})
const notes = Object.entries(files).map(([path,n])=>({
  ...n, id: path.split('/').pop()!.replace('.json','')
})).sort((a,b)=>b.date.localeCompare(a.date))

function linksToDay(note:Note,day:number){
  return note.days?.includes(day) || note.spots?.some(id=>destinations.some(s=>s.id===id&&s.day===day))
}

export function Notes({day,spot}:{day?:number,spot?:string}) {
  const list = notes.filter(n=>spot ? n.spots?.includes(spot) : day ? linksToDay(n,day) : !n.kind)
  if((day||spot) && !list.length) return null
  return <article id="notes">
    <h2>{day||spot?'関連する読み物・旅の参考':'調査メモ'}</h2>
    {list.map(n=><section key={n.id}><a href={'#note-'+n.id}>{n.title} →</a>{n.topic&&<span>{n.topic}</span>}</section>)}
  </article>
}

const categoryPages={
  story:{title:'旅先を深掘り',description:'地形や歴史を知ってから走る。記事から関連する立ち寄り先へ。',href:'#stories'},
  ride:{title:'バイク旅ガイド',description:'出発前の手続きから、現地で給油・通行情報を確認するところまで。',href:'#motorcycle'}
}

export function NoteIndex({kind}:{kind:'story'|'ride'}){
  const page=categoryPages[kind]
  return <div className="reader">
    <h1>{page.title}</h1><p>{page.description}</p>
    <div className="editorial-list">
      {notes.filter(n=>n.kind===kind).map(n=>{
        const spot=destinations.find(s=>s.id===n.spots?.[0])
        return <a className={'editorial-card '+(kind==='ride'?'text-card':'')} href={'#note-'+n.id} key={n.id}>
          {kind==='story'&&spot&&<img src={'./coast/'+spot.photo.file} alt="" loading="lazy"/>}
          <div><b>{n.topic}</b><h2>{n.title}</h2><p>{n.summary}</p></div>
        </a>
      })}
    </div>
  </div>
}

export function NotePage({id}:{id:string}) {
  const n = notes.find(n=>n.id===id)
  if(!n) return <article className="reader"><h1>記事が見つかりません</h1><a href="#stories">読み物の一覧へ →</a></article>
  const page=n.kind?categoryPages[n.kind]:null
  const related=n.spots?.flatMap(id=>destinations.filter(s=>s.id===id))??[]
  const cover=n.kind==='story'?related[0]:null
  return <article className="reader">
    <a className="back-link" href={page?.href??'#notes'}>← {page?.title??'調査メモ'}</a>
    {n.topic&&<b>{n.topic}</b>}<h1>{n.title}</h1>
    {n.summary&&<p className="reader-lead">{n.summary}</p>}
    {cover&&<figure className="reader-photo">
      <img src={'./coast/'+cover.photo.file} alt={cover.name}/>
      <figcaption><a href={cover.photo.url}>{cover.photo.author}</a> · <a href={cover.photo.terms}>{cover.photo.license}</a></figcaption>
    </figure>}
    <div className="reading-text">{n.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</div>
    {n.comparison&&<div className="reader-table" tabIndex={0} role="region" aria-label={n.comparison.heading}>
      <table><caption>{n.comparison.heading}</caption>
        <thead><tr>{n.comparison.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{n.comparison.rows.map(([label,...values])=><tr key={label}>
          <th scope="row">{label}</th>{values.map((v,i)=><td key={i}>{v}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {n.phrases&&<aside><strong>現地で使える英語</strong>{n.phrases.map(p=><p lang="en" key={p}>{p}</p>)}</aside>}
    {related.length>0&&<div className="reader-related"><h2>関連する立ち寄り先</h2>{related.map(s=>
      <a key={s.id} href={'#place-'+s.id}><small>DAY {s.day}</small>{s.name} →</a>
    )}</div>}
    {n.days?.length ? <div className="reader-related">{n.days.map(d=><a key={d} href={'#day'+d}>Day {d} →</a>)}</div> : null}
    <div className="reader-sources"><h2>出典・確認先</h2>
      <ul>{n.sources.map(s=><li key={s.url}><a href={s.url}>{s.label} ↗</a></li>)}</ul>
      <time dateTime={n.date}>{n.date} 調査</time>
    </div>
  </article>
}

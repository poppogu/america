/// <reference types="vite/client" />
type Note = {
  title: string
  days: number[]
  date: string
  paragraphs: string[]
  sources: {label: string, url: string}[]
}
const files = import.meta.glob<Note>('./notes/*.json', {eager:true, import:'default'})
const notes = Object.entries(files).map(([path,n])=>({
  ...n, id: path.split('/').pop()!.replace('.json','')
})).sort((a,b)=>b.date.localeCompare(a.date))

export function Notes({day}:{day?:number}) {
  const list = notes.filter(n=>!day || n.days.includes(day))
  if(day && !list.length) return null
  return <article id="notes">
    <b>FIELD NOTES</b><h2>{day?'関連する調査メモ':'調査メモ'}</h2>
    {list.map(n=><section key={n.id}><a href={'#note-'+n.id}>{n.title} →</a><time>{n.date}</time></section>)}
  </article>
}

export function NotePage({id}:{id:string}) {
  const n = notes.find(n=>n.id===id)
  if(!n) return <a href="#notes">記事一覧に戻る</a>
  return <article><b>FIELD NOTES / {n.date}</b><h2>{n.title}</h2>
    {n.paragraphs.map((p,i)=><p key={i}>{p}</p>)}
    <aside>{n.sources.map(s=><div key={s.url}><a href={s.url}>{s.label} ↗</a></div>)}</aside>
    <footer><a href="#notes">← 調査メモ</a>{n.days.map(d=><a key={d} href={'#day'+d}>Day {d}</a>)}</footer>
  </article>
}

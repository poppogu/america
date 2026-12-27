import {useState} from 'react'
import plan from './stays.json'
import {days,weeks} from './trip.json'
import {mapUrl} from './destinations'
import './stays.css'

function PlaceCard({label,name,area,note,url}:{label:string,name:string,area:string,note:string,url:string}){
  return <div className="stay-card">
    <b>{label}</b>
    <h3>{name}</h3>
    <p>{note}</p>
    <div className="stay-links"><a href={mapUrl(name+' '+area)}>地図 ↗</a><a href={url}>施設情報 ↗</a></div>
  </div>
}

export function DayStays({day}:{day:number}){
  const key=plan.days[day-1] as keyof typeof plan.places
  const here=plan.places[key]
  const note=plan.notes[String(day) as keyof typeof plan.notes]
  return <div className="day-stays" id={'stays-day'+day}>
    <h2>食事と宿</h2>
    {note&&<p>{note}</p>}
    <div className="stay-grid">
      <PlaceCard label="食事候補" {...here.food} area={here.area}/>
      {day===30?<div className="stay-card"><b>宿泊</b><h3>機内泊</h3><p>前夜の宿はDay 29に掲載。</p><a href="#day29">Day 29に戻る →</a></div>:
        <PlaceCard label={day>1&&plan.days[day-2]===key?'連泊候補':'宿の候補'} {...here.stay} area={here.area}/>
      }
    </div>
    {day===13&&<div className="stay-alternative">
      <h3>エルコで途中泊する場合</h3>
      <div className="stay-grid">
        <PlaceCard label="食事候補" {...plan.places.el.food} area="Elko Nevada"/>
        <PlaceCard label="宿の候補" {...plan.places.el.stay} area="Elko Nevada"/>
      </div>
    </div>}
  </div>
}

export function StaysIndex(){
  const [week,setWeek]=useState(0)
  const from=weeks[week].start
  const last=(weeks[week+1]?.start??days.length+1)-1
  return <div className="reader stays-index">
    <h1>食事と宿</h1>
    <p>到着地と、その日の寄り道に合わせた候補。食事の営業時間・宿の料金・バイクの駐車条件は、日程確定後に施設へ確認。</p>
    <div className="directory-controls" role="group" aria-label="食事と宿を週で絞り込む">
      {weeks.map((w,i)=><button key={w.start} aria-pressed={week===i} onClick={()=>setWeek(i)}>Week {i+1}</button>)}
    </div>
    {days.slice(from-1,last).map((d,i)=><article key={from+i}>
      <section><div><b>DAY {from+i}</b><h2>{d.city}</h2></div><a href={'#day'+(from+i)}>地図と旅程 →</a></section>
      <DayStays day={from+i}/>
    </article>)}
  </div>
}

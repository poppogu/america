import assert from 'node:assert/strict'
import {readdirSync,readFileSync,existsSync} from 'node:fs'
const read = file => JSON.parse(readFileSync(file,'utf8'))
const trip = read('src/trip.json')
assert.equal(trip.weeks[0].start,1)
trip.weeks.forEach(({start},i)=>{
  assert(Number.isInteger(start) && start <= trip.days.length && start > (trip.weeks[i-1]?.start??0))
})
for(const d of trip.days){
  assert(d.title && d.city && d.destination && Array.isArray(d.spots))
  assert(Number.isFinite(d.km) && d.km>=0)
}
for(const p of trip.photos) assert(existsSync('public/photo'+p.id+'.jpg'))
const coast=[...read('src/week-one.json'),...read('src/inland.json')]
const stopIds=coast.flatMap(day=>day.spots.map(spot=>spot.photo.file.replace(/\.webp$/,'')))
const details=read('src/destination-details.json')
assert.equal(new Set(stopIds).size,stopIds.length)
assert.deepEqual(Object.keys(details).sort(),[...stopIds].sort())
for(const id of stopIds){
  assert(details[id].view.trim() && details[id].planning.trim(),id)
}
const files = readdirSync('src/notes').filter(f=>f.endsWith('.json'))
for(const file of files){
  assert(/^[a-z0-9-]+\.json$/.test(file),file)
  const n = read('src/notes/'+file)
  assert(n.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(n.date),file)
  assert(n.paragraphs.length && n.paragraphs.every(p=>p.trim()),file)
  assert((n.days??[]).every(i=>Number.isInteger(i)&&trip.days[i-1]),file)
  if(n.kind){
    assert(['story','ride'].includes(n.kind) && n.topic?.trim() && n.summary?.trim(),file)
    assert(n.spots?.length && n.spots.every(id=>stopIds.includes(id)),file)
  }
  assert(n.sources.every(s=>s.label && (/^https?:\/\//.test(s.url)||trip.weeks.some((_,i)=>s.url==='#w'+i))),file)
}
console.log(trip.days.length+' days, '+trip.days.reduce((sum,d)=>sum+d.km,0)+' km, '+files.length+' notes')
assert.deepEqual(coast.map(g=>g.day),trip.days.map((_,i)=>i+1))
for(const g of coast){
  assert(g.title && g.tip && g.spots.length)
  for(const s of g.spots){
    assert(s.query && s.name && s.time && s.body && s.source && s.tag)
    assert.equal(new URL(s.url).protocol,'https:')
  }
}
console.log(coast.flatMap(g=>g.spots).length+' photo stops')
for(const {photo} of coast.flatMap(g=>g.spots)){
  assert(photo.author && photo.license && photo.url.startsWith('https://commons.wikimedia.org/'))
  assert(photo.terms.startsWith('https://creativecommons.org/'))
  assert(existsSync('public/coast/'+photo.file),photo.file)
}
for(const {day,spots} of coast){
  for(const {lat,lng,name} of spots){
    assert(Number.isFinite(lat)&&lat>31&&lat<43&&Number.isFinite(lng)&&lng>-125&&lng< -102,
      'Invalid map coordinates for Day '+day+' '+name)
  }
}

const roads=read('src/roads.json')
assert.deepEqual(Object.keys(roads).filter(id=>!id.endsWith('-alt')).map(Number),
  trip.days.flatMap((d,i)=>d.km>0?[i+1]:[]))
for(const [id,r] of Object.entries(roads)){
  assert(r.title && r.km>0 && r.minutes>0 && r.line.length && r.via.length>=2,id)
  if(id.endsWith('-alt')) assert(roads[id.replace('-alt','')],id)
}
const stays=read('src/stays.json')
assert.equal(stays.days.length,trip.days.length)
for(const id of stays.days) assert(stays.places[id],id)
for(const area of Object.values(stays.places)){
  assert(area.area)
  for(const entry of [area.food,area.stay]){
    assert(entry.name && entry.note)
    assert.equal(new URL(entry.url).protocol,'https:')
  }
}
console.log(Object.keys(roads).length+' road tracks; meals and lodging for the full itinerary')

import coast from './week-one.json'
import inland from './inland.json'
import {weeks} from './trip.json'

export const guideDays=[...coast,...inland]

type GuideSpot=(typeof guideDays)[number]['spots'][number]

export function destinationId(spot:GuideSpot){
  return spot.photo.file.replace(/\.webp$/,'')
}

export const destinations=guideDays.flatMap(({day,spots})=>spots.map(spot=>({
  ...spot, day, id:destinationId(spot), week:weeks.filter(w=>w.start<=day).length
})))

export function mapUrl(query:string){
  return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)
}

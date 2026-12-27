import routes from './roads.json'

export type Coordinate = [number, number]
export type Route = {
  line: string
  title: string
  km: number
  minutes: number
  via: string[]
}

const byDay: Record<string, Route> = routes

export function routesForDay(day: number) {
  return [String(day), day+'-alt'].flatMap(id => byDay[id] ? [{id, ...byDay[id]}] : [])
}

export function decodeRoute(line: string): Coordinate[] {
  let index = 0
  let latitude = 0
  let longitude = 0
  const points: Coordinate[] = []
  function delta() {
    let value = 0
    let shift = 0
    while (index < line.length) {
      const chunk = line.charCodeAt(index++) - 63
      value |= (chunk & 31) << shift
      if (chunk < 32) return value & 1 ? ~(value >> 1) : value >> 1
      shift += 5
    }
    throw new Error('Incomplete route geometry')
  }
  while (index < line.length) {
    latitude += delta()
    longitude += delta()
    points.push([longitude / 100000, latitude / 100000])
  }
  return points
}

export function directionsLinks(via: string[]) {
  const legs: {label: string, url: string}[] = []
  for (let i = 0; i < via.length - 1; i += 4) {
    const end = Math.min(i + 4, via.length - 1)
    const params = new URLSearchParams({
      api: '1', travelmode: 'driving', origin: via[i], destination: via[end]
    })
    if (end > i + 1) params.set('waypoints', via.slice(i + 1, end).join('|'))
    legs.push({label: via[i]+' → '+via[end], url: 'https://www.google.com/maps/dir/?'+params})
  }
  return legs
}

export function downloadGpx(day: number, route: Route & {id: string}) {
  const points = decodeRoute(route.line).map(([lng,lat]) => '<trkpt lat="'+lat+'" lon="'+lng+'"/>').join('\n')
  const source = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="THE WEST LOOP" xmlns="http://www.topografix.com/GPX/1/1">',
    '<metadata><name>West Loop Day '+day+'</name><desc>Planning estimate from OSRM and OpenStreetMap contributors. Check current road restrictions.</desc></metadata>',
    '<trk><name>West Loop '+route.id+'</name><trkseg>', points, '</trkseg></trk></gpx>'
  ].join('\n')
  const url = URL.createObjectURL(new Blob([source], {type:'application/gpx+xml'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'west-loop-day-'+route.id+'.gpx'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

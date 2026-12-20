// Where each street scene plays. Its district comes from the map.
import {districts} from '../../districts.mjs'

// The night board in the market, and the tram stop on each square.
export const boardAt = {x: 118, y: 1012}
export const tramStops = districts.map(d => ({id: d.id, x: d.x - 300, y: d.y + 330}))

export const spots = {
  baker: {x: -435, y: 1290},
  cat: {x: 532, y: 1330},
  window: {x: -270, y: 1500},
  registrar: {x: -235, y: 880},
  lamplighter: {x: 0, y: -2620},
  laundry: {x: -1180, y: -2250},
  tram: {x: 3730, y: -1620},
  suitcase: {x: 4260, y: -2250},
  ferrymen: {x: 4640, y: 1560},
  statue: {x: 5180, y: 2440},
  boats: {x: 0, y: 4780},
  fisher: {x: 1350, y: 5240},
  chess: {x: -3030, y: 2060},
  dyer: {x: -2370, y: 1760},
  rope: {x: -4380, y: -875},
  mayor: {x: -2650, y: -330}
}

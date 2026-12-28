import mediciMarble from './medici.webp'
import zaironStone from './zairon.webp'
import giacomoLeft from './bishop.webp'
import mediciCross from './cross.webp'
import giacomoLight from './giacomo.webp'
import {giacomo} from './window.js'
import {workshop,p} from './stone.js'
import {foundation} from './base.js'
import {orders} from './orders.js'
import {grille} from './grille.js'
import {crucifix} from './cross.js'

export const mediciOil={mediciMarble,mediciCross,zaironStone}
export const mediciGlass={giacomoLight,giacomoLeft}

export function medici(k){
  giacomo(k)
  const a=workshop(k)
  foundation(a)
  orders(a)
  grille(a)
  crucifix(a)
}

export function mediciBlocks(x,z){
  if(z<34.51)return false
  if([78.4,88].some(X=>(x-X)**2+(z-38.53)**2<2.027**2))return true
  const u=Math.abs(83.2-x-p.gateX),d=38.4-z
  return Math.max(0,u-4*p.hinge-.506)**2+Math.max(0,d-p.grille+.73*Math.max(0,u-4*p.hinge))**2<.359**2
}

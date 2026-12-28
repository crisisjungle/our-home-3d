import {tarchetta} from './edicola.js'
import {intarsia} from './inlay.js'
import {sanctuary} from './sanctuary.js'
import * as T from 'three'
import {workshop,tau,line} from './stone.js'
const umber=0x3e2619,edge=0x805236,brass=0xb68b51,steel=0x232025
function furnishings(group,mats){
  const k=workshop(mats,'长椅'),copies=[]
  for(const s of [-1,1]){
    for(const x of [.21,-.22])k.box('oak',x,0,2.88*s,.14,.43,.14,umber)
    k.box('oak',-.23,0,2.88*s,.24,.97,.132,edge)
    k.box('oak',0,.64,2.88*s,.63,.087,.14,edge)
  }
  k.box('oak',0,.406,0,.59,.083,5.9,0x4a2818)
  k.box('oak',-.254,.57,0,.087,.36,5.86,umber)
  k.box('oak',-.257,.92,0,.138,.087,5.94,edge)
  k.box('oak',-.301,.557,0,.054,.047,5.92,edge)
  k.box('oak',-.146,.391,0,.108,.117,5.95,umber)
  for(const s of [-1,1]){
    k.lathe('oak',-.253,s*2.88,[[.878,.134],[.973,.12],[1.02,.076],[1.08,0]],8,edge)
    k.rib('oak',[[.23,.08,s*2.88],[.12,.46,s*2.88],[.23,.62,s*2.88]],.063)
  }
  k.box('oak',-.33,.119,0,.19,.085,5.86,0x433026)
  for(let row=0;row<3;row++)for(let i=0;i<14;i++)for(const s of [-1,1]){
    copies.push(new T.Matrix4().makeTranslation(14.9+row*20.7+i*1.17,0,4.54*s))
  }
  for(let i=0;i<10;i++)for(const s of [-1,1]){
    copies.push(new T.Matrix4().makeTranslation(75.66+i*1.17,0,4.54*s))
  }
  k.finish(group,copies)
}
export function fittings(group,mats){
  const k=workshop(mats,'祭台及侧廊')
  intarsia(k)
  tarchetta(k)
  sanctuary(k)
  k.finish(group)
  furnishings(group,mats)
  const exhibition=new T.Group(),frames=workshop(mats,'圣嘉禄节 · 双层画幅')
  exhibition.name='节期陈列'
  for(const [i,key] of [[4,'pair5'],[5,'pair6'],[6,'pair7'],[8,'pair9'],[0,'entry']]){
    const x=6.4+i*9.6,z=-9.06
    for(const [top,y,w,h] of [[1,10.38,6.31,4.92],[0,6.25,4.52,3.91]]){
      frames.panel(key,x,y,z,w,h,0,0xffffff,[1,.496,0,top*.5+.002])
      frames.box('oak',x,y,z-.08,w+.13,h,.12,umber)
      frames.box('gold',x,y-.03,z,w+.17,.082,.14,brass)
      frames.box('gold',x,y+h,z,w+.17,.082,.14,brass)
    }
    for(const dx of [-2.69,2.69])frames.rib('iron',[[x+dx,15.29,z],[x+dx,23.8,z]],.019,steel,4)
  }
  frames.finish(exhibition)
  group.add(exhibition)
  return exhibition
}

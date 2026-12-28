// South ambulatory and transept after the 2024–25 conservation campaign.
import {workshop} from '../stone.js'
import {rectangle} from './frame.js'
import {apostle,pedestal,stand} from './apostle.js'
import {respond,turnBlocks} from './turn.js'
import {blackTomb,memorial} from './memorial.js'
import bartMarble from './apostle.webp'
import bartCarving from './surround.webp'
import {solari,solariBlocks} from './solari.js'
import {notices,noticeBlocks} from './notices.js'
import solariCut from './solari.webp'
export const bartOil={bartMarble,bartCarving,solariCut}

export function bart(group,mats){
  const k=workshop(mats,'南回廊与横厅 · 圣巴多禄茂与受缚基督')
  respond(k)
  memorial(k)
  pedestal(k)
  apostle(group,mats)
  solari(k,group,mats)
  notices(k)
  k.finish(group)
}
export function bartBlocks(x,z){
  if(solariBlocks(x,z)||noticeBlocks(x,z))return true
  if(z<15.72||x<130.56)return false
  if(rectangle(stand,x,z,.493,.438,.34))return true
  if(turnBlocks(x,z))return true
  return rectangle(blackTomb,x,z,2.108,.912,.333)
}

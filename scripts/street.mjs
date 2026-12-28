// node scripts/street.mjs map.json 30.6533 104.0831 > web/town.json
import {readFileSync} from 'node:fs'
import {streetData} from '../web/street-data.mjs'
const [path,lat,lon]=process.argv.slice(2)
if(!path||!Number.isFinite(+lat)||!Number.isFinite(+lon))throw Error('请提供 OSM JSON 文件路径、中心纬度、经度')
const data=streetData(JSON.parse(readFileSync(path,'utf8')),+lat,+lon)
if(!data.buildings.length)throw Error('没有可用的楼栋轮廓')
console.log(JSON.stringify({source:'© OpenStreetMap contributors • ODbL 1.0 • https://www.openstreetmap.org/copyright',...data}))

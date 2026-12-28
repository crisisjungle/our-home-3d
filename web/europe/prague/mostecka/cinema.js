// 273/21, Kino 64 U Hradeb. Sill and canopy heights from the rectified
// survey strip. Oblique E2 and U0 give the lines of the projecting grilles
// and S36 shows the eastern doorway behind the street sign.
import {frame,mix} from '../vitus/mesh.js'

const sill=[.97,0,.37],shadow=[.72,0,.36],stone=[1.15,0,.46]
export function cinema(b,wall){
  const line=wall.line
  let start=0
  for(let i=0;i+2<line.length;i+=2){
    const f=frame(line.slice(i,i+2),line.slice(i+2,i+4))
    const x=px=>px*.05-start
    const mk=(key,l,r,y,d,high,lit=sill)=>{
      b.prism(key,f,l,r,y,y+high,.065,d,lit)
    }
    // A shallow stone water-table runs above the seven shop bays.
    for(const [base,h,d] of [[14.372,.074,.288],[14.446,.049,.332],[14.495,.062,.279],[14.56,.106,.372]]){
      mk('cinemaTrim',0,f.w,base,d,h,sill)
    }
    if(i===4){
      mk('cinemaStone',.067,f.w-.057,13.676,.343,1.119,shadow)
      b.panel('cinemaSign',f,.128,f.w-.122,13.74,14.748,.351,[1.1,.318,.715])
      for(const [l,r] of [[.093,.416],[f.w-.396,f.w-.068]]){
        mk('cinemaStone',l,r,9.323,.306,4.418,stone)
        mk('cinemaStone',l-.018,r+.018,9.302,.354,.306,sill)
      }
      // The paired steel railings sit directly above U Hradeb.
      for(const y of [15.479,18.47,21.496]){
        b.prism('cinemaStone',f,.171,f.w-.18,y-.196,y-.042,.108,.588,stone)
        for(const z of [.292,.571]){
          b.line('iron',f(.204,y+.481,z),f(f.w-.212,y+.481,z),.021,6)
        }
        for(const u of [.205,f.w-.217])b.line('iron',f(u,y+.48,.154),f(u,y+.48,.576),.025,6)
        for(let j=0;j<26;j++){
          const u=mix(.205,f.w-.206,j/25)
          b.line('iron',f(u,y-.06,.568),f(u,y+.481,.568),.012,4)
        }
      }
    }
    for(const [a,c,h] of [[43,70,13.071],[108,150,13.522],[166,181,12.597],[196,226,13.612],
      [343,365,13.051],[379,461,13.524],[498,526,13.164]]){
      if(x(a)<0||x(c)>f.w)continue
      for(const l of [x(a),x(c)])mk('cinemaTrim',l-.046,l+.046,9.312,.198,h-9.312,stone)
      mk('cinemaTrim',x(a)-.072,x(c)+.072,h,.205,.091,stone)
      if(c-a>30)mk('cinemaTrim',x(a),x(c),h-.703,.197,.058,sill)
    }
    start+=f.w
  }
}

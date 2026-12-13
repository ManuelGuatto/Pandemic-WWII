const {feature,mesh}=require('topojson-client');
const land10=require('world-atlas/land-10m.json');const ctry=require('world-atlas/countries-10m.json');
const SC={
 italy:{lon0:5,lat1:47.3,ky:75,W:900,H:840},
 france:{lon0:-5.6,lat1:52.4,ky:110,W:975,H:710},
};
const out={};
for(const [id,s] of Object.entries(SC)){
  const kx=s.ky*Math.cos(((s.lat1+(s.lat1-s.H/s.ky))/2)*Math.PI/180);
  s.kx=+kx.toFixed(3);
  const P=([lon,lat])=>[(lon-s.lon0)*s.kx,(s.lat1-lat)*s.ky];
  const X0=-30,Y0=-30,X1=s.W+30,Y1=s.H+30;
  const clip=ring=>{const E=[[p=>p[0]>=X0,(a,b)=>{const t=(X0-a[0])/(b[0]-a[0]);return[X0,a[1]+t*(b[1]-a[1])]}],[p=>p[0]<=X1,(a,b)=>{const t=(X1-a[0])/(b[0]-a[0]);return[X1,a[1]+t*(b[1]-a[1])]}],[p=>p[1]>=Y0,(a,b)=>{const t=(Y0-a[1])/(b[1]-a[1]);return[a[0]+t*(b[0]-a[0]),Y0]}],[p=>p[1]<=Y1,(a,b)=>{const t=(Y1-a[1])/(b[1]-a[1]);return[a[0]+t*(b[0]-a[0]),Y1]}]];
    let o=ring;for(const [ins,int] of E){const i=o;o=[];if(!i.length)break;for(let k=0;k<i.length;k++){const c=i[k],p=i[(k+i.length-1)%i.length];if(ins(c)){if(!ins(p))o.push(int(p,c));o.push(c);}else if(ins(p))o.push(int(p,c));}}return o;};
  const simp=(pts,th)=>{const r=[pts[0]];for(const p of pts){const l=r[r.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])>th)r.push(p);}return r;};
  let d='';
  const L=feature(land10,land10.objects.land);
  for(const f of L.features){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const poly of polys)for(const ring of poly){
      // quick bbox reject
      let mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;const pr=ring.map(P);for(const [x,y] of pr){mnx=Math.min(mnx,x);mxx=Math.max(mxx,x);mny=Math.min(mny,y);mxy=Math.max(mxy,y);}
      if(mxx<X0||mnx>X1||mxy<Y0||mny>Y1)continue;
      const c=simp(clip(pr),1.3);if(c.length<3)continue;
      let a=0;for(let i=0;i<c.length;i++){const p=c[i],q=c[(i+1)%c.length];a+=p[0]*q[1]-q[0]*p[1];}if(Math.abs(a)<8)continue;
      d+='M'+c.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z';}}
  // borders (internal country boundaries)
  const B=mesh(ctry,ctry.objects.countries,(a,b)=>a!==b);
  let bd='';
  for(const line of B.coordinates){let seg=[];const flush=()=>{if(seg.length>1){const s2=simp(seg,1.5);if(s2.length>1)bd+='M'+s2.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L');}seg=[];};
    for(const pt of line){const p=P(pt);if(p[0]>=X0&&p[0]<=X1&&p[1]>=Y0&&p[1]<=Y1)seg.push(p);else flush();}flush();}
  out[id]={land:d,borders:bd,kx:s.kx};
  console.log(id,d.length,bd.length,'kx',s.kx);
}
require('fs').writeFileSync('../land.js','window.WW2_LAND='+JSON.stringify(out)+';\n');

// usage: node checkOverlap.js  (env QS) - reports cast/props whose bounding boxes intersect other meshes, per shot, at many times
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json'};const root=__dirname;
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,r));const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await br.newPage({viewport:{width:270,height:480}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto(`http://localhost:${srv.address().port}/styleB.html?w=270&h=480${process.env.QS||''}`);await pg.waitForFunction('window.__SNt',null,{timeout:180000});
const res=await pg.evaluate(async()=>{
  const out=[];const NB=window.__NB,NSC=window.__NSC,SN=window.__SNt;const T3=window.__SNt[0].g.constructor; 
  const THREE=window.__THREE; if(!THREE) return 'no THREE';
  for(let n=0;n<NSC.length;n++){const s=SN[NSC[n]],U=s.g.userData;
    for(let t=NB[n]+.05;t<NB[n+1];t+=.4){window.renderDark(t);
      s.g.updateMatrixWorld(true);
      const named={};Object.entries(U.cast||{}).forEach(([k,v])=>named['cast:'+k]=v);['heroTube','palMummy','sarc','tb','arm'].forEach(k=>U[k]&&(named[k]=U[k]));
      const own=new Set();Object.values(named).forEach(o=>o.traverse(x=>own.add(x)));
      const meshes=[];s.g.traverse(o=>{if(o.isMesh&&!own.has(o)&&o.visible){const b=new THREE.Box3().setFromObject(o);const sz=b.getSize(new THREE.Vector3());if(sz.x>14||sz.y>14||sz.z>14)return;if(sz.y<.12||sz.x*sz.y*sz.z<1e-4)return;meshes.push([o,b]);}});
      s.g.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.visible&&!own.has(o)){const pb=new THREE.Box3().setFromObject(o),ps=pb.getSize(new THREE.Vector3());if(ps.x>14||ps.y>14||ps.z>.2)return;const pz=(pb.min.z+pb.max.z)/2;
        for(const [m,b] of meshes){if(m===o)continue;const ix=Math.min(pb.max.x,b.max.x)-Math.max(pb.min.x,b.min.x),iy=Math.min(pb.max.y,b.max.y)-Math.max(pb.min.y,b.min.y);if(ix>.3&&iy>.05&&b.min.z<pz-.03&&b.max.z>pz+.03){const c=pb.getCenter(new THREE.Vector3());out.push([n,s.label,+t.toFixed(2),'SIGN@'+[c.x,c.y,c.z].map(v=>v.toFixed(1)).join(','),m.geometry.type+'@'+b.getCenter(new THREE.Vector3()).toArray().map(v=>v.toFixed(1)).join(','),[ix,iy,0]]);}}}});
      for(const [k,o] of Object.entries(named)){const bb=new THREE.Box3().setFromObject(o);if(bb.isEmpty())continue;
        for(const [m,b] of meshes){const ix=Math.min(bb.max.x,b.max.x)-Math.max(bb.min.x,b.min.x),iy=Math.min(bb.max.y,b.max.y)-Math.max(bb.min.y,b.min.y),iz=Math.min(bb.max.z,b.max.z)-Math.max(bb.min.z,b.min.z);
          if(ix>.25&&iy>.25&&iz>.25){const c=b.getCenter(new THREE.Vector3());out.push([n,s.label,+t.toFixed(2),k,m.geometry.type+'@'+[c.x,c.y,c.z].map(v=>v.toFixed(1)).join(','),[ix,iy,iz].map(v=>+v.toFixed(2))]);}}}
    }}
  return out;});
if(typeof res==='string')console.log(res);else{const seen={};for(const r of res){const key=r[1]+r[3]+r[4];if(!seen[key])seen[key]=[];seen[key].push(r)}for(const k in seen){const a=seen[k];console.log(a[0][1],a[0][3],'vs',a[0][4],'overlap',JSON.stringify(a[0][5]),'shots',[...new Set(a.map(x=>x[0]))].join(','),'t',a[0][2],'..',a[a.length-1][2])}console.log('pairs',Object.keys(seen).length)}
await br.close();srv.close();})();

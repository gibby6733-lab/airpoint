// usage: node framer.js specs.json out.json   (env QS)  -> computes camera anchors that fit the requested subjects (no cut-off), per shot start (A) and end (B)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json'};const root=__dirname;
const specs=JSON.parse(fs.readFileSync(process.argv[2]));
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,r));const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await br.newPage({viewport:{width:270,height:480}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto(`http://localhost:${srv.address().port}/styleB.html?w=270&h=480${process.env.QS||''}`);await pg.waitForFunction('window.__cam',null,{timeout:180000});
const res=await pg.evaluate((specs)=>{
  const THREE=window.__THREE,cam=window.__cam,NB=window.__NB,NSC=window.__NSC,SN=window.__SNt,out=[];
  cam.aspect=9/16;
  const getBox=(s,subs)=>{const U=s.g.userData,box=new THREE.Box3();for(const q of subs){let b;
      if(q.startsWith('c:'))b=new THREE.Box3().setFromObject(U.cast[q.slice(2)]);
      else if(q.startsWith('p:'))b=new THREE.Box3().setFromObject(U[q.slice(2)]);
      else if(q.startsWith('b:')){const [cx,cy,cz,w,h,d]=q.slice(2).split(',').map(Number);b=new THREE.Box3(new THREE.Vector3(cx-w/2,cy-h/2,cz-d/2),new THREE.Vector3(cx+w/2,cy+h/2,cz+d/2));}
      box.union(b);}return box;};
  const fit=(box,v)=>{const c=box.getCenter(new THREE.Vector3()),az=v.az*Math.PI/180,el=v.el*Math.PI/180,dir=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    const mx=v.mx??.07,top=v.top??.07,bot=v.bot??.30;const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z));
    cam.fov=v.fov;cam.updateProjectionMatrix();
    for(let d=1.5;d<40;d+=.05){const vh=2*d*Math.tan(v.fov*Math.PI/360);const look=c.clone().add(new THREE.Vector3(0,-(v.lift??.09)*vh,0));const p=c.clone().addScaledVector(dir,d);
      cam.position.copy(p);cam.lookAt(look);cam.updateMatrixWorld(true);let ok=true;
      for(const k of corners){const n=k.clone().project(cam);const sx=(n.x+1)/2,sy=(1-n.y)/2;if(sx<mx||sx>1-mx||sy<top||sy>1-bot||n.z>1){ok=false;break;}}
      if(ok){const room=(p.y<7.5&&p.y>.5&&p.z<12.5&&Math.abs(p.x)<10.5);return{p:p.toArray().map(x=>+x.toFixed(2)),l:look.toArray().map(x=>+x.toFixed(2)),fov:v.fov,d:+d.toFixed(2),roomOK:room};}}
    return null;};
  for(const sp of specs){const s=SN[NSC[sp.n]];const T=(NB[sp.n]+NB[sp.n+1])/2;window.renderDark(T);s.g.updateMatrixWorld(true);
    const A=fit(getBox(s,sp.A.s),sp.A),B=fit(getBox(s,sp.B.s),sp.B);out.push({n:sp.n,A,B});}
  return out;},specs);
fs.writeFileSync(process.argv[3],JSON.stringify(res));for(const r of res)console.log(r.n,JSON.stringify(r.A),JSON.stringify(r.B));
await br.close();srv.close();})();

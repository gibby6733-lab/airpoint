// usage: node renderViews.js <outdir> <views.json>   views: [{name,set,p,l,fov}]
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
const root=__dirname,out=process.argv[2],views=JSON.parse(fs.readFileSync(process.argv[3]));
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,r));fs.mkdirSync(out,{recursive:true});
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const W=+(process.env.RW||720),H=+(process.env.RH||1280);const pg=await br.newPage({viewport:{width:W,height:H}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto(`http://localhost:${srv.address().port}/styleB.html?w=${W}&h=${H}${process.env.QS||''}`);await pg.waitForFunction('window.bgViews',null,{timeout:180000});
if(process.env.GI)await pg.evaluate('window.giPrebakeAll()');for(const v of views){await pg.evaluate(([k,vv])=>window.bgViews(k,vv),[v.set,v]);await pg.screenshot({path:`${out}/${v.name}.png`});console.log(v.name)}
await br.close();srv.close();})();

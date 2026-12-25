// node bake.mjs [names...]: writes deepwalk/art/ and sizes.json
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'; import { writeFileSync, readFileSync, existsSync } from 'fs';
const O='/home/user/lvl/m/level/deep/art/',b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}),J=O+'sizes.json',Z=existsSync(J)?JSON.parse(readFileSync(J)):{};let N=process.argv.slice(2);const q=[];
await Promise.all([0,1,2,3].map(async(w)=>{const p=await b.newPage();p.on('pageerror',e=>console.log(String(e.stack).slice(0,500)));await p.goto('http://localhost:8190/deep/bake.html');await p.waitForFunction('window.ready',null,{timeout:20000});if(!w){q.push(...(N.length?N:await p.evaluate("names")));q.go=1;}else while(!q.go)await new Promise(r=>setTimeout(r,100));
let n;while((n=q.shift())){try{const [u,W,H,...at]=await p.evaluate(n=>bake(n),n);const e=u.startsWith('data:image/webp')?'webp':'jpg',B=Buffer.from(u.split(',')[1],'base64');writeFileSync(O+n+'.'+e,B);Z[n]=[W,H,e,...at];}catch(e){console.log(n,String(e).slice(0,400))}}}));
writeFileSync(J,JSON.stringify(Z));await b.close();

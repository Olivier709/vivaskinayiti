const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve('public')
http.createServer((req,res)=>{
 for(const h of require('./vercel.json').headers[0].headers)res.setHeader(h.key,h.value)
 const u=new URL(req.url,'http://localhost').pathname
 if(u==='/api/moncash'){res.setHeader('Content-Type','application/json');return res.end('{"enabled":false}')}
 const file=path.resolve(root,'.'+(u==='/'?'/index.html':path.extname(u)?u:u+'.html'))
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.woff2':'font/woff2','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))

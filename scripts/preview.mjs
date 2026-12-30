import http from 'node:http'
import fs from 'node:fs'
import { resolve, extname, sep } from 'node:path'

const root = resolve('.output/public')
const host = '127.0.0.1'
const port = 4377
const types = {
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml',
  '.pdf':'application/pdf','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8',
}
const server = http.createServer((req,res) => {
  const local = req.url.split('?')[0]
  const relative = local === '/' ? 'index.html' : local.slice(1)
  const file = resolve(root,relative)
  if (!file.startsWith(root+sep) || !['HEAD','GET'].includes(req.method) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404); res.end(); return
  }
  res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-store'})
  fs.createReadStream(file).pipe(res)
})
server.listen(port,host,() => {
  console.log('http://' + host + ':' + port + '/')
  http.get({host,port,path:'/'},response=>{console.log('HTTP',response.statusCode);response.resume()}).on('error',e=>console.log(e.code))
})

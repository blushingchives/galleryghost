// Local read-only static server for the museum review and its existing project assets.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const types = {'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png'};
http.createServer((request,response)=>{
  const pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname);
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep)) {response.writeHead(403);response.end();return;}
  fs.readFile(file,(error,data)=>{
    if(error){response.writeHead(404);response.end('File unavailable');return;}
    response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
    response.end(data);
  });
}).listen(8094,'127.0.0.1',()=>console.log('Museum review http://127.0.0.1:8094/MuseumSource/Desktop/index.html'));

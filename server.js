// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const types = {'.png':'image/png','.woff':'font/woff','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg'};
http.createServer((req,res)=>{
  const file = req.url.split('?')[0].replace(/^\/(?:prototype\/)?/,'') || 'gardur.html';
  const type = types[path.extname(file)];
  if (file==='favicon.ico') return res.writeHead(204).end();
  if (!type || !/^(?:[\w-]+\/)*[\w-]+\.[\w]+$/.test(file)) return res.writeHead(404).end();
  const name = path.join(__dirname,file.startsWith('assets/')?'':'prototype',file);
  fs.readFile(name,(err,data)=>{
    if(err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'Cache-Control':'no-cache'});
    res.end(data);
  });
}).listen(port,host,function(){console.log('Aðventugarðurinn · http://'+host+':'+this.address().port);});

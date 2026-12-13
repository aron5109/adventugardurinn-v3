// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {publish}=require('./publish-private.cjs');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const pkg=JSON.parse(read('package.json'));
assert.equal(pkg.private,true);assert.equal(pkg.license,'UNLICENSED');
assert.match(read('LICENSE'),/All rights reserved/);
const paths=['server.js','demo/gonguprofun.html'];
for(const dir of ['prototype','tools']){
  for(const item of fs.readdirSync(path.join(root,dir),{recursive:true})){
    if(/\.(js|cjs|py|css|html)$/.test(item))paths.push(path.join(dir,item));
  }
}
for(const file of paths)assert.ok(read(file).slice(0,300).includes('Copyright © 2026 Aron Þór Guðmundsson. All rights reserved.'),file);
const html=read('demo/gonguprofun.html');
assert.ok(html.includes(read('LICENSE').trim()),'Detached copy contains the full licence');
assert.doesNotMatch(html,/(?:src|href)=["'](https?:|\.\.?\/)|url\(\.\.\/assets/);
assert.ok(html.includes('data:font/woff;base64,'));
console.log('PASS rights notices in '+paths.length+' source and build files, offline references, package policy');
// Exercise creation and refusal paths using an in-memory adapter. Never contacts GitHub.
const target='aron5109/adventugardurinn-v3';
let operations=[];
function cli({owner='aron5109',origin='',dirty='',visibility='PRIVATE',sha='abcd'}={}){
  operations=[];
  return (program,args)=>{
    const command=[program,...args].join(' ');operations.push(command);
    if(command==='git rev-parse --show-toplevel')return root;
    if(command==='git branch --show-current')return 'main';
    if(command==='git status --porcelain')return dirty;
    if(command==='git remote')return origin;
    if(command.startsWith('git ls-files --error-unmatch'))return args.at(-1);
    if(command==='git rev-parse HEAD')return 'abcd';
    if(command==='gh api user --jq .login')return owner;
    if(command==='gh repo create '+target+' --private --source=. --remote=origin --push')return 'Simulated private creation';
    if(command==='gh repo view '+target+' --json nameWithOwner,visibility,url')return JSON.stringify({nameWithOwner:target,visibility,url:'verified'});
    if(command==='git ls-remote origin refs/heads/main')return sha+'\trefs/heads/main';
    throw Error('Unexpected operation '+command);
  };
}
for(const options of [{owner:'wrong'},{origin:'origin'},{dirty:'M LICENSE'}]){
  assert.throws(()=>publish(cli(options)));
  assert.equal(operations.some(op=>op.startsWith('gh repo create')),false);
}
assert.throws(()=>publish(cli({visibility:'PUBLIC'})),/Private repository/);
assert.throws(()=>publish(cli({sha:'ffff'})),/main branch/);
assert.equal(publish(cli()),'verified');
assert.equal(operations.some(op=>op.includes('--force')||op.includes('--public')),false);
console.log('PASS private publication guardrails and remote commit verification using simulated CLI responses');

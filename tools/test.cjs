// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {spawn}=require('node:child_process');
const {readdirSync}=require('node:fs');
const path=require('node:path');
const cwd=path.resolve(__dirname,'..');
const jobs=Math.max(1,Math.min(6,Number(process.env.JOBS)||2));
const filters=process.argv.slice(2);
const files=readdirSync(__dirname).filter(file=>/^check_.*\.cjs$/.test(file)&&
  (!filters.length||filters.some(f=>file.includes(f)))).sort();
function run(command,args,seconds=135){
  return new Promise(resolve=>{
    const child=spawn(command,args,{cwd,timeout:seconds*1000});
    let log='';
    for(const stream of [child.stdout,child.stderr])stream.on('data',data=>log+=data);
    child.on('error',error=>log+=String(error));
    child.on('close',(status,signal)=>resolve({ok:status===0,log:log+(signal||'')}));
  });
}
async function main(){
  if(!files.length)throw Error('No matching checks');
  const python=process.env.PYTHON||(process.platform==='win32'?'python':'python3');
  const built=await run(python,['tools/bundle_walk.py','--check']);
  if(!built.ok)throw Error(built.log);
  const pending=files.slice(),failures=[];
  async function worker(){
    while(pending.length){
      const file=pending.shift(),start=Date.now();
      const {ok,log}=await run(process.execPath,['tools/'+file]);
      if(!ok)failures.push(file);
      console.log((ok?'PASS ':'FAIL ')+file+' ('+((Date.now()-start)/1000).toFixed(1)+'s)');
      if(!ok||process.env.VERBOSE)console.log(log.trim());
    }
  }
  await Promise.all(Array.from({length:jobs},worker));
  console.log((files.length-failures.length)+'/'+files.length+' suites passed');
  if(failures.length){console.log('Failed:',failures.join(', '));process.exitCode=1;}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

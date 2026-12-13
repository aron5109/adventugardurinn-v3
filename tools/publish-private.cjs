// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// One explicit, private-only operation for the owner of this project.
// No tokens in files or command arguments. Never replace an existing remote.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const owner='aron5109',target=owner+'/adventugardurinn-v3';
function invoke(binary,args){
  return execFileSync(binary,args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','inherit'],
    env:{...process.env,GH_HOST:'github.com',GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'}}).trim();
}
function publish(run=invoke){
  const git=(...args)=>run('git',args);
  const gh=(...args)=>run('gh',args);
  if(fs.realpathSync(git('rev-parse','--show-toplevel'))!==fs.realpathSync(root))throw Error('Open the extracted v3 Git repository.');
  if(git('branch','--show-current')!=='main')throw Error('Expected the main branch.');
  if(git('remote'))throw Error('This copy already has a remote. Nothing was changed.');
  if(git('status','--porcelain'))throw Error('The working tree has changes. Review them before publishing.');
  for(const file of ['LICENSE','COPYRIGHT.md','GAME_BIBLE.md','demo/gonguprofun.html'])git('ls-files','--error-unmatch',file);
  const head=git('rev-parse','HEAD');
  if(gh('api','user','--jq','.login').toLowerCase()!==owner)throw Error('Expected the GitHub CLI account '+owner+'.');
  console.log(gh('repo','create',target,'--private','--source=.','--remote=origin','--push'));
  const repo=JSON.parse(gh('repo','view',target,'--json','nameWithOwner,visibility,url'));
  if(repo.nameWithOwner.toLowerCase()!==target||repo.visibility!=='PRIVATE')throw Error('Private repository status could not be verified.');
  if(git('ls-remote','origin','refs/heads/main').split(/\s+/)[0]!==head)throw Error('The remote main branch could not be verified.');
  return repo.url;
}
module.exports={publish};
if(require.main===module){
  try{console.log('Verified private main at '+publish());}
  catch(error){console.error(error.message);process.exitCode=1;}
}

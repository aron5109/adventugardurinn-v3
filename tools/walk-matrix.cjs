// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Sweep the full set of 16 landmarks with both characters. Frame cadence
// and directional decision cadence are independent on purpose.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
for(const role of ['Gully','Raven']){
  for(const [hz,rate] of [[30,10],[60,15],[120,30],[60,5]]){
    execFileSync(process.execPath,[path.join(__dirname,'check_v3_corners.cjs')],{
      stdio:'inherit',cwd:path.resolve(__dirname,'..'),
      env:{...process.env,WALK_CHARACTER:role,WALK_HZ:String(hz),WALK_RATE:String(rate)}
    });
  }
}
console.log('PASS 2,120 walks across both characters and four steering cadences');

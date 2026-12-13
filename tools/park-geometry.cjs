// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Four controller tests run in Node without a canvas or DOM. Share exactly
// the same walkable park, geometry index and initial gate state as the game.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../prototype/park',name+'.js'),'utf8');
const main=read('gardur');
const begin=main.indexOf('function inside('),end=main.indexOf('const kamar =',begin);
const blocked=main.match(/^const blocked = [^\n]+;/m);
assert.ok(begin>=0&&end>begin&&blocked,'Park geometry and blocking footprints must be defined');
const collision=main.slice(begin,end);
assert.match(collision,/function canWalk\(/);
module.exports=[read('world'),read('camera'),read('hotdog'),read('night-characters'),blocked[0],collision].join('\n');

// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// Hnit í sömu mynd og í docs/LEIKSVAEDI.md. Teiknihæð og fótspor eru prófunargildi.
const WORLD = { width: 1805, height: 1780, spawn: { x: 826, y: 716 } };
const PLACES = [
  { id: 1, name: 'Jólatréð', x: 718, y: 508, art: 'tree', h: 80, foot: [7,5] },
  { id: 2, name: 'Baksturskofinn', x: 647, y: 508, art: 'hut2', h: 29, foot: [15,7] },
  { id: 3, name: 'Kakókofinn', x: 653, y: 539, art: 'hut3', h: 29, foot: [15,7] },
  { id: 4, name: 'Prjónakofinn', x: 669, y: 564, art: 'hut4', h: 29, foot: [15,7] },
  { id: 5, name: 'Jólaskrautskofinn', x: 695, y: 577, art: 'hut5', h: 29, foot: [15,7] },
  { id: 6, name: 'Skautasvellið', x: 1396, y: 1282 },
  { id: 7, name: 'Ljósbogarnir', x: 840, y: 681 },
  { id: 8, name: 'Sviðið', x: 807, y: 552, art: 'stage', h: 47, foot: [20,9] },
  { id: 9, name: 'Skilti Aðventugarðsins', x: 847, y: 491, art: 'sign', h: 26.25, foot: [17,3] },
  { id: 10, name: 'Útikamarinn', x: 1437, y: 1493, art: 'toilet', h: 32, foot: [19,8] },
  { id: 11, name: 'Skraut leikskólabarna', x: 662, y: 870, art: 'craft', h: 49, foot: [12,5] },
  { id: 12, name: 'Snjóboltaleikurinn', x: 913, y: 1073, art: 'kids', h: 26 },
  { id: 13, name: 'Hreindýrin', x: 1136, y: 934, art: 'deer', h: 35 },
  { id: 14, name: 'Stóra fánastöngin', x: 1527, y: 1095, art: 'pole', h: 100, foot: [8,5] },
  { id: 15, name: 'Eldstæðið', x: 724, y: 599, art: 'fire', h: 29, foot: [6,4] },
  { id: 16, name: 'Pylsubarinn', x: 858, y: 244, art: 'hotdog', h: 64 }
];
const PARK_BOUNDARY = [[206,422],[278,261],[428,147],[651,92],[807,92],[971,163],[1065,324],[1180,417],[1261,597],[1378,729],[1454,906],[1606,930],[1720,973],[1737,1217],[1657,1462],[1511,1554],[1294,1657],[1075,1670],[839,1588],[726,1518],[655,1360],[524,1125],[367,826],[250,550]];
const BUILDINGS = [
  [[900,441],[994,390],[1034,435],[1092,475],[1018,570],[922,528]],
  [[825,142],[861,93],[927,129],[972,204],[954,240],[866,193]]
];
const RINK = [[1361,1269],[1487,1205],[1607,1438],[1478,1504]];
const ARCHES = Array.from({length: 8}, (_, i) => ({x: 785+i*7.5, y: 611+i*16.1, kind:'arch'}));
const SCENERY = [];
function scatterTrees() {
  let seed=1944;
  const random=() => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const clusters=[[513,765,107,142,34],[488,986,50,69,12],[644,1220,35,117,18],[819,1562,57,55,13],[942,296,59,69,14],[1380,772,32,78,9],[1683,969,45,74,12]];
  for (const [cx,cy,rx,ry,count] of clusters) {
    for(let i=0;i<count;i++) {
      const angle=random()*Math.PI*2, radius=Math.sqrt(random());
      SCENERY.push({x:cx+Math.cos(angle)*rx*radius,y:cy+Math.sin(angle)*ry*radius,art:random()>.45?'bare':'pine',h:23+random()*23,kind:'plant'});
    }
  }
}
scatterTrees();
for(const [x,y] of [[617,499],[860,533],[769,617],[864,748],[909,804],[996,979],[1110,1298],[1365,1249],[1474,1190],[1486,1520],[1617,1444],[788,380],[835,252],[1267,719],[1001,1460],[747,1003]]) {
  SCENERY.push({x,y,art:'lamp',h:28});
}

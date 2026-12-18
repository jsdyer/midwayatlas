import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {matches, clusters, position, estimate, linkedPark, isFormer, provinces} from '../web/model.mjs';

const {parks} = JSON.parse(readFileSync(new URL('../web/parks.json', import.meta.url)));
test('combined filters recognise accented names, punctuation, aliases and mixed venues', () => {
  assert.equal(matches(parks,{query:'montreal ronde'})[0].name,'La Ronde');
  assert.equal(matches(parks,{query:"canada's",type:'water',province:'ON'})[0].id,'wonderland');
  assert.equal(matches(parks,{query:'Halifax',type:'water'})[0].id,'atlantic-splash');
  assert.equal(matches(parks,{query:'Edmonton',type:'water'})[0].id,'world-waterpark');
  assert.equal(matches(parks,{query:'Edmonton',province:'QC'}).length,0);
  assert.equal(matches(parks,{query:'world waterpark', type:'indoor'})[0].province,'AB');
});
test('new parks are included in search, links and clustering without a hardcoded count', () => {
  const extra = {...parks[0], id:'new-place', name:'Extra Park'};
  const expanded = [...parks,extra];
  assert.equal(matches(expanded,{query:'extra park'})[0],extra);
  assert.equal(linkedPark(expanded,'#park=new-place'),extra);
  assert.equal(linkedPark(expanded,'#park=<script>'),undefined);
  assert.ok(clusters(expanded,412,220).some(g=>g.parks.includes(extra)));
});
test('closed entries remain historical under search and links', () => {
  const palace = linkedPark(parks, '#park=crystal-palace');
  assert.ok(isFormer(palace));
  assert.ok(matches(parks,{type:'closed'}).includes(palace));
  assert.ok(!isFormer(linkedPark(parks,'#park=playland')));
});
test('all displayed points are inside the map, including every province in the directory', () => {
  for(const park of parks) {
    assert.ok(provinces[park.province]);
    const {x,y} = position(park);
    assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, park.id);
  }
  for (const width of [273,520,820]) {
    const groups=clusters(parks,width,width*29/56);
    assert.deepEqual(groups.flatMap(g=>g.parks.map(p=>p.id)).sort(), parks.map(p=>p.id).sort());
    for (const a of groups) for (const b of groups)
      if (a !== b) assert.ok(Math.abs(a.x-b.x)>=35 || Math.abs(a.y-b.y)>=35);
  }
});
test('integer cent estimates work for multiple groups and whole-group extras', () => {
  assert.deepEqual(estimate('2','1','19.95','8,50','4.99'),{total:5339,each:1780});
  assert.deepEqual(estimate('0','2','','0','20.01'),{total:2001,each:1001});
  assert.deepEqual(estimate('3','0','0','ignored',''),{total:0,each:0});
});
test('no partial totals for invalid group sizes or missing prices', () => {
  for(const [a,b,r,s,e] of [['0','0'],['-1','1'],['2.5','1'],['','0'],['1','1','10',''],
    ['1','0','0.011'],['1','0','0','0','-1'],['1','0','1e9'],['9007199254740992','0','0']])
    assert.ok(estimate(a,b,r??'',s??'',e??'').error);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {studioPlan,moveAct,minutesOf,buildCustom,runSelection,planIssues} from '../src/lib/studioPlan.js';
import {templateFromPlan} from '../src/lib/nightTemplatesCore.js';
import {initCampaign,actsOf,actTargetMin,resolveTrial,statsOf} from '../src/lib/campaignEngine.js';
import {applyCustomTrials,applyCustomTeam} from '../src/data/modes/customContent.js';
const players=[{id:'a',name:'Α'},{id:'b',name:'Β'},{id:'c',name:'Γ'}];
const draft={title:'  Ρυθμός ',text:'Τραγούδι',secs:40,win:5,lose:2,kind:'custom_trials'};
const game=plan=>({...initCampaign(players,{format:plan.format}),status:'active',plan});
test('11.6 · μεταφορά πράξης με διάρκεια και επιλογές για όλα τα σετ',()=>{
  for (const f of ['quick','h48','h72']) {
    const plan=studioPlan(f);
    plan.acts[0].minutes=33;
    plan.acts[0].events=['golden'];
    const copy=templateFromPlan(moveAct(plan,0,2),'Δοκιμή').plan;
    assert.equal(copy.acts[2].continent,plan.acts[0].continent);
    assert.deepEqual(copy.acts[2].events,['golden']);
    assert.equal(minutesOf(plan),minutesOf(copy));
    const cg={...game(copy),act:2};
    assert.equal(actTargetMin(cg),33);
    assert.equal(actsOf(cg).at(-1).finale,true);
    assert.deepEqual(planIssues(copy),[]);
    assert.ok(runSelection(cg,'events','golden',players).golden);
    assert.equal(runSelection(cg,'events','twist',players),cg);
  }
});
test('11.6 · δημιουργία και αναπαραγωγή ατομικού και ομαδικού',()=>{
  const plan=studioPlan('quick');
  applyCustomTrials([buildCustom(draft,'test')]);
  applyCustomTeam([buildCustom({...draft,kind:'custom_team',bonus:3,wheel:1,play:'Κινητό'},'group')]);
  Object.assign(plan.acts[0],{trials:['cu_test'],teams:['ck_group'],games:['tg1']});
  assert.deepEqual(planIssues(plan),[]);
  const cg=game(plan);
  const started=runSelection(cg,'trials','cu_test',players,'a');
  assert.equal(started.trial.secs,40);
  assert.equal(statsOf(resolveTrial(started,'win'),'a').points,5);
  assert.equal(runSelection(started,'teams','ck_group',players),started);
  assert.equal(runSelection(cg,'teams','ck_group',players).tt.id,'ck_group');
  assert.equal(runSelection(cg,'minis','dance',players,'a').mini.pid,'a');
  assert.equal(runSelection(cg,'games','tg1',players,'a').cgame.id,'tg1');
  applyCustomTrials([]);applyCustomTeam([]);
  assert.equal(planIssues(plan).length,2);
});
test('11.6 · κενή φόρμα και άκυρο πρόγραμμα',()=>{
  assert.throws(()=>buildCustom({...draft,title:' '}));
  assert.throws(()=>buildCustom({...draft,secs:0}));
  const plan=studioPlan('quick');
  Object.assign(plan.acts[1],{minutes:'',continent:'???',minis:['missing']});
  assert.equal(planIssues(plan).length,3);
});

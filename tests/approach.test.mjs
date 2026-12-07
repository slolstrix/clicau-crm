import test from 'node:test';import assert from 'node:assert/strict';
import {emptyState,normalizeState,recordApproach,undoApproach,approachesOn,approachLimit,approachHistory} from '../src/crm-core.js';
const lead=(id,stage='pesquisar')=>({id,name:id,stage,consent:'unknown',phone:'19999990000'});
test('contador registra uma vez por contato e desfaz',()=>{
 const s=normalizeState({leads:[lead('a'),lead('b')]});
 const now=new Date('2026-12-07T15:00:00Z');
 const first=recordApproach(s,'a',now);assert.equal(first.created,true);assert.equal(first.count,1);assert.equal(first.limit,8);
 assert.equal(recordApproach(s,'a',now).created,false);assert.equal(approachesOn(s,'2026-12-07').length,1);
 assert.equal(s.leads[0].stage,'conversa');
 assert.equal(undoApproach(s,first.approach.id),true);assert.equal(approachesOn(s,'2026-12-07').length,0);
});
test('dia usa America/Sao_Paulo e rampa/limite manual',()=>{
 const s=normalizeState({leads:[lead('a')],approaches:[{id:'approach:1',leadId:'a',date:'2026-12-07',createdAt:'2026-12-07T15:00:00Z'}]});
 assert.equal(approachLimit(s,'2026-12-08'),8);assert.equal(approachLimit(s,'2026-12-09'),12);assert.equal(approachLimit(s,'2026-12-14'),20);
 s.settings.approachDailyLimit='6';assert.equal(normalizeState(s).settings.approachDailyLimit,6);
 const night=recordApproach(normalizeState({leads:[lead('b')]}),'b',new Date('2026-12-08T02:30:00Z'));
 assert.equal(night.approach.date,'2026-12-07');
 assert.equal(approachHistory(s,7,'2026-12-07').at(-1).count,1);
});

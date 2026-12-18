import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../lib/registry.mjs';
test('public database: arbitrary numbers, edit, transfer, close, explicit delete, validation, conflict',async()=>{
 let row=null;
 const repository={
  async load(){return row},
  async commit(current,next,payload){if((row?.revision||0)!==current)return false; row={revision:next,payload};return true}
 };
 const handle=createHandler(repository);
 const api=(body,origin='https://demo.test')=>handle(new Request('https://demo.test/api/state',{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json',origin}:{},...(body?{body:JSON.stringify(body)}:{})}));
 let r=await api();assert.equal(r.status,200);assert.equal((await r.json()).data,null);
 let data={officers:[{id:'a',name:'เจ้าหน้าที่ A',email:'a@example.invalid',active:true},{id:'b',name:'เจ้าหน้าที่ B',email:'b@example.invalid',active:true}],records:[{id:'d1',num:'000123456789',company:'บริษัท ตัวอย่าง จำกัด',type:'70',importDate:'2026-12-17',owner:'a',done:false,doneDate:'',evidence:'',note:'',history:[]}],logs:[]};
 r=await api({revision:0,data},'https://wrong.test');assert.equal(r.status,403);
 r=await api({revision:0,data});assert.equal(r.status,200);
 let saved=await r.json();assert.equal(saved.revision,1);assert.equal(saved.data.records[0].history.length,1);
 r=await api({revision:0,data});assert.equal(r.status,409);
 saved.data.records[0].owner='b';
 r=await api({revision:1,data:saved.data});assert.equal(r.status,200);
 saved=await r.json();assert.equal(saved.data.records[0].owner,'b');assert.match(saved.data.records[0].history[0].action,/โอน/);
 saved.data.records[0].done=true;saved.data.records[0].doneDate='2027-04-10';
 r=await api({revision:2,data:saved.data});assert.equal(r.status,200);
 r=await api();saved=await r.json();assert.equal(saved.data.records[0].done,true);assert.equal(saved.revision,3);
 saved.data.records[0].num='กข/001-2569 ABC';r=await api({revision:3,data:saved.data});assert.equal(r.status,200);
 saved=await r.json();assert.equal(saved.data.records[0].num,'กข/001-2569 ABC');
 saved.data.records.push({...saved.data.records[0],id:'d2'});r=await api({revision:4,data:saved.data});assert.equal(r.status,400);
 saved.data.records.pop();saved.data.records[0].num='';r=await api({revision:4,data:saved.data});assert.equal(r.status,400);
 r=await api();saved=await r.json();saved.data.officers[0].email='real@example.com';r=await api({revision:4,data:saved.data});assert.equal(r.status,400);
 r=await api();saved=await r.json();saved.data.records=[];
 r=await api({revision:4,data:saved.data});assert.equal(r.status,400);
 r=await api({revision:4,data:saved.data,deletedIds:['wrong']});assert.equal(r.status,400);
 r=await api({revision:4,data:saved.data,deletedIds:['d1']});assert.equal(r.status,200);
 saved=await r.json();assert.equal(saved.data.records.length,0);assert.equal(saved.revision,5);
 r=await api();assert.equal((await r.json()).data.records.length,0);
 r=await api({revision:4,data:saved.data,deletedIds:['d1']});assert.equal(r.status,409);
});

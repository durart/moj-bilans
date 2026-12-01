import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source = await readFile(new URL('./lab.mjs',import.meta.url),'utf8');
const decoder = await import('./decoder.mjs');
function target(){return {disabled:false,textContent:'',listeners:new Map(),addEventListener(n,f){this.listeners.set(n,f)},removeEventListener(n,f){if(this.listeners.get(n)===f)this.listeners.delete(n)},emit(n){return this.listeners.get(n)?.({target:this})}}}
function setup({fail=false,pending=false}={}){
 const nodes=Object.fromEntries(['connect','disconnect','status','weight','raw','packet'].map(n=>[n,target()])); nodes.weight.textContent='—';nodes.disconnect.disabled=true;
 const win=target(), dev=target(), ch=target();let resolve;
 const gate=new Promise(r=>resolve=r);
 ch.startNotifications=async()=>{};
 dev.gatt={connected:false,async connect(){this.connected=true;return this},async getPrimaryService(){if(pending)await gate;return {getCharacteristic:async()=>ch}},disconnect(){this.connected=false;dev.emit('gattserverdisconnected')}};
 const nav={bluetooth:{requestDevice:async()=>{if(fail)throw Error('denied');return dev}}};
 let timer;new Function('document','navigator','window','decodeWeight','setTimeout','clearTimeout',source.replace(/^import .*;$/m,''))({getElementById:n=>nodes[n]},nav,win,decoder.decodeWeight,f=>{timer=f;return 1},()=>{timer=undefined});
 return {nodes,dev,ch,win,resolve,expire:()=>timer?.()};
}
test('connect and disconnect',async()=>{const x=setup();await x.nodes.connect.emit('click');assert.equal(x.nodes.disconnect.disabled,false);x.nodes.disconnect.emit('click');assert.equal(x.nodes.connect.disabled,false);assert.equal(x.ch.listeners.size,0)});
test('permission denied',async()=>{const x=setup({fail:true});await x.nodes.connect.emit('click');assert.match(x.nodes.status.textContent,/denied/);assert.equal(x.nodes.connect.disabled,false)});
test('disconnect during discovery',async()=>{const x=setup({pending:true});const p=x.nodes.connect.emit('click');await Promise.resolve();await Promise.resolve();x.dev.gatt.disconnect();x.resolve();await p;assert.equal(x.nodes.disconnect.disabled,true);assert.equal(x.ch.listeners.size,0)});
test('pagehide during discovery',async()=>{const x=setup({pending:true});const p=x.nodes.connect.emit('click');await Promise.resolve();await Promise.resolve();x.win.emit('pagehide');x.resolve();await p;assert.equal(x.dev.gatt.connected,false);assert.equal(x.nodes.disconnect.disabled,true)});
test('reading and expiry',async()=>{const x=setup();await x.nodes.connect.emit('click');const b=Uint8Array.from([172,65,1,0,1,176,128,...Array(11).fill(0),166,216]);x.ch.value=new DataView(b.buffer);x.ch.emit('characteristicvaluechanged');assert.equal(x.nodes.weight.textContent,'111 g');x.expire();assert.equal(x.nodes.weight.textContent,'—')});

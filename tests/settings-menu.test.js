import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountSettingsMenu} from '../js/settings-menu.js';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const menu=html.split('id="settingsMenu"')[1].split('</aside>')[0];
const groups=[...menu.matchAll(/<details class="settings-group" name="operator-settings" data-settings-group="([^"]+)"( open)?>\s*<summary>([^<]+)<\/summary>/g)];
const content=Object.fromEntries(groups.map((group,i)=>[group[1],menu.slice(group.index,groups[i+1]?.index)]));

test('nove categorias exclusivas, com sorteio aberto e controle remoto ao final',()=>{
 assert.deepEqual(groups.map(g=>g[1]),['draw','motor','equipment','appearance','board','presentation','narration','remote','files']);
 assert.deepEqual(groups.filter(g=>g[2]).map(g=>g[1]),['draw']);
 const ids={
  draw:['totalMode','drawLimit','interval'],
  motor:['preset','airModel','settings','advanced','deflectors','hardwareControls','apsControls','flowMeter','airTelemetry'],
  equipment:['exitStyle','platformStyle','dim-globeRadius','rackMode'],
  appearance:['theme','finish','palette-color-0','paletteReset'],
  board:['boardLayout','boardSize','boardGapX','boardGapY','boardNumber','boardLetters','boardShadow','boardAnimation','boardLatest','boardGlow','boardOpacity','boardReset','boardPreview'],
  presentation:['quality','showFlow','cam-closeFov','cin-hold','cin-rackHold','cin-transition'],
  narration:['voice','voiceCards','voicePrize','voiceCenterFree','voicePartialMode','voiceMinPatterns','voiceRows','voiceColumns','voiceDiagonals','voiceOuterCorners','voiceInnerCorners','voiceProfile','voicePauseInterval','voiceEffects','voicePreview'],
  remote:['remoteStart','remoteStop','localPause','remotePairCode','remoteQr','remoteLink','remoteCopy','remoteRequests'],
  files:['save','load','file','defaults']
 };
 for(const [key,expected] of Object.entries(ids))for(const id of expected)assert.ok(content[key].includes('id="'+id+'"'),key+': '+id);
 const allIds=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(allIds).size,allIds.length);
 for(const id of ['motor','draw','auto','reset','remoteResume','demo','replay','restoreGame','continuousTest','finishSession'])assert.ok(!menu.includes('id="'+id+'"'),id);
 assert.ok(html.indexOf('id="remoteResume"')<html.indexOf('id="settingsMenu"'));
});

test('fallback fecha somente outros grupos; não interfere com ajuda, fechamento ou controles',()=>{
 const make=open=>({open,matches:s=>s==='details.settings-group',firstElementChild:{addEventListener(type,fn){assert.equal(type,'click');this.click=fn}}});
 const a=make(true),b=make(false),c=make(false),nested=make(true);
 const nonGroup={matches:()=>false};
 mountSettingsMenu({children:[a,b,c,nonGroup]});
 const click=(group,{help=false,prevented=false}={})=>group.firstElementChild.click({defaultPrevented:prevented,target:{closest:()=>help?{}:null}});
 click(b,{help:true});assert.equal(a.open,true);
 click(b,{prevented:true});assert.equal(a.open,true);
 click(b);assert.equal(a.open,false);assert.equal(nested.open,true);
 b.open=true;click(b);assert.equal(b.open,true); // native summary will close it
 click(c);assert.equal(b.open,false);
 mountSettingsMenu(null);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Mobile=require('../assets/mobile.js');
const code=fs.readFileSync(path.join(__dirname,'../assets/mobile.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../assets/app.css'),'utf8');

function browser({screenWidth=390,screenHeight=844,layoutWidth=390,coarse=true,touch=0,loading=false,mediaError=false}={}){
  const events={},documentEvents={},elements=[];
  function element(tag){return {tag,children:[],attributes:{},hidden:false,events:{},
    setAttribute(key,value){this.attributes[key]=value;},appendChild(child){this.children.push(child);child.parentNode=this;},
    addEventListener(name,handler){this.events[name]=handler;}};}
  const body=element('body');body.firstChild=element('header');body.children.push(body.firstChild);
  body.insertBefore=function(child,before){this.children.splice(this.children.indexOf(before),0,child);child.parentNode=this;};
  const document={body,readyState:loading?'loading':'complete',documentElement:{clientWidth:layoutWidth},
    createElement(tag){const node=element(tag);elements.push(node);return node;},getElementById(id){return elements.find(node=>node.id===id)||null;},
    addEventListener(name,handler){documentEvents[name]=handler;}};
  const window={document,screen:{width:screenWidth,height:screenHeight},navigator:{maxTouchPoints:touch},innerWidth:layoutWidth,
    matchMedia(){if(mediaError)throw new Error('Unavailable');return {matches:coarse};},addEventListener(name,handler){events[name]=handler;}};
  for(const key of ['localStorage','sessionStorage','indexedDB','fetch'])Object.defineProperty(window,key,{get(){throw new Error('Layout must not access private storage or network');}});
  vm.runInNewContext(code,{window});
  return {window,document,events,documentEvents,elements,body,get notice(){return elements.find(node=>node.id==='em-dia-mobile-notice');}};
}

test('normal phone widths including a large phone do not show desktop guidance',()=>{
  for(const width of [320,360,390,430,480,600])assert.equal(Mobile.desktopViewportOnPhone({screenWidth:width,screenHeight:900,layoutWidth:width,touch:true}),false);
  assert.equal(browser().notice,undefined);
});
test('a clear portrait-phone desktop viewport shows concise accessible guidance once',()=>{
  const d=browser({layoutWidth:980});assert.ok(d.notice);assert.equal(d.body.children[0],d.notice);assert.equal(d.notice.hidden,false);
  assert.match(d.notice.children[0].textContent,/Versão para computador/);assert.match(d.notice.children[0].textContent,/Solicitar Site Móvel/);
  const close=d.notice.children[1];assert.equal(close.attributes['aria-label'],'Fechar orientação de visualização');
  d.events.resize();d.window.EmDiaMobile.init();assert.equal(d.body.children.filter(node=>node===d.notice).length,1);
});
test('desktop computers, tablets, landscape and modest viewport differences stay quiet',()=>{
  for(const options of [
    {screenWidth:1440,screenHeight:900,layoutWidth:1440,touch:false},
    {screenWidth:768,screenHeight:1024,layoutWidth:980,touch:true},
    {screenWidth:844,screenHeight:390,layoutWidth:980,touch:true},
    {screenWidth:390,screenHeight:844,layoutWidth:580,touch:true},
    {screenWidth:390,screenHeight:844,layoutWidth:980,touch:false}
  ])assert.equal(Mobile.desktopViewportOnPhone(options),false,JSON.stringify(options));
});
test('invalid and unavailable screen information cannot trigger guidance',()=>{
  for(const value of [undefined,null,0,-1,NaN,Infinity,'390'])assert.equal(Mobile.desktopViewportOnPhone({screenWidth:value,screenHeight:844,layoutWidth:980,touch:true}),false);
  assert.equal(Mobile.desktopViewportOnPhone(),false);
  assert.equal(browser({layoutWidth:980,coarse:false,mediaError:true}).notice,undefined);
});
test('touch capability remains available if the media query is unavailable',()=>{
  assert.ok(browser({layoutWidth:980,touch:5,coarse:false,mediaError:true}).notice);
});
test('rotation, resize and page restoration reevaluate the visible layout without duplicating the notice',()=>{
  const d=browser({layoutWidth:980});d.document.documentElement.clientWidth=390;d.events.resize();assert.equal(d.notice.hidden,true);
  d.document.documentElement.clientWidth=980;d.events.pageshow();assert.equal(d.notice.hidden,false);
  d.window.screen.width=844;d.window.screen.height=390;d.events.orientationchange();assert.equal(d.notice.hidden,true);
  assert.equal(d.elements.filter(node=>node.id==='em-dia-mobile-notice').length,1);
});
test('dismissing guidance lasts only for the current page and never writes storage',()=>{
  const d=browser({layoutWidth:980});d.notice.children[1].events.click();assert.equal(d.notice.hidden,true);d.events.resize();assert.equal(d.notice.hidden,true);
  assert.equal(browser({layoutWidth:980}).notice.hidden,false);
});
test('initialization waits for the body DOM and does not require account code',()=>{
  const d=browser({layoutWidth:980,loading:true});assert.equal(d.notice,undefined);d.documentEvents.DOMContentLoaded();assert.ok(d.notice);
  assert.ok(Object.isFrozen(d.window.EmDiaMobile));
});
test('phone refinements preserve zoom and horizontal safe areas without changing tablet composition',()=>{
  assert.match(css,/text-size-adjust:100%/);assert.match(css,/padding-left:max\(18px,env\(safe-area-inset-left/);
  assert.match(css,/@media screen and \(max-width:600px\)\{\s*body,\.shell\{max-width:none\}/);
  assert.match(css,/\.mobile-view-notice\{display:none!important\}/);
  assert.doesNotMatch(css,/(?:^|[;{])\s*(?:zoom|transform):scale\(/);
});

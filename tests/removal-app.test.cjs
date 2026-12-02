/* Individual removal UI with isolated cloud/DOM fixtures. No production account or data. */
const assert=require('node:assert/strict');
const test=require('node:test');
const C=require('../assets/core.js');
const {harness,flush,deferred,errors,offlineBoundary}=require('./app.test.cjs');
const MONTH='2026-11',ID='p_fixture';
function fixture({start='2026-09',end=null,month=MONTH,plain=false}={}){
  const state=C.emptyState();state.activeMonth=month;
  state.people=[{id:ID,name:'Pessoa de Teste',startMonth:start,endMonth:end,notes:plain?'':'Observação interna fictícia',roles:plain?[]:[{kind:'regular',start,end:null}],...(plain?{}:{monthConditions:{[start]:'regular'}})}];
  return state;
}
function report(fields={}){return{received:true,kind:'regular',participated:true,hours:51,studies:2,notes:'Nota fictícia',receivedDate:null,updatedAt:null,...fields};}
function manager(data=fixture(),overrides={},options={}){return harness({read:async()=>({state:C.clone(data),revision:7}),...overrides},options);}
async function open(h,action='person-end'){h.click(action,ID);await flush();}
async function deleteForm(h){await open(h,'person-remove');h.click('person-delete',ID);await flush();}
const confirmation=()=>({confirmName:'Pessoa de Teste',agree:'on'});

test('managers can discover compact removal controls in checklist, list and edit tools',async()=>{
  const h=manager();await flush();let html=h.element('#app').innerHTML;assert.match(html,/person-remove-action[^>]*data-action="person-remove"/);assert.match(html,/aria-label="Remover publicador: Pessoa de Teste"/);assert.ok(html.indexOf('person-remove-action')<html.indexOf('class="status-mark'));
  h.click('tab','people');await flush();html=h.element('#app').innerHTML;assert.equal((html.match(/data-action="person-remove"/g)||[]).length,1);assert.ok(html.indexOf('person-remove-action')<html.indexOf('class="person-data"'));assert.doesNotMatch(html.slice(html.indexOf('class="person-actions')),/person-remove-action/);
  h.click('person-edit',ID);assert.match(h.element('#modal').innerHTML,/Remover publicador da lista/);assert.equal(h.saveCalls(),0);
});
test('removal options prefer ending accompaniment and explain permanent deletion constraints',async()=>{
  const h=manager(fixture(),{deletePublisher:async()=>{throw Error('not submitted');}});await flush();await open(h,'person-remove');
  const html=h.element('#modal').innerHTML;assert.match(html,/Encerrar acompanhamento/);assert.match(html,/Todos os cadastros/);assert.match(html,/Excluir cadastro/);assert.match(html,/acesso vinculado, diário, cronômetro/);assert.equal(h.saveCalls(),0);
});
test('ending proposes the preceding month and spells out the next month effective date',async()=>{
  const h=manager();await flush();await open(h);const html=h.element('#modal').innerHTML;
  assert.match(html,/Último mês acompanhado/);assert.match(html,/name="lastMonth"[^>]*value="2026-10"/);assert.match(html,/a partir de Novembro de 2026/);assert.match(html,/Este mês ainda faz parte/);
  await h.change('person-last-month','2026-11');assert.match(h.element('#person-removal-effective').textContent,/Dezembro de 2026/);assert.equal(h.saveCalls(),0);
});
test('ending changes only endMonth and preserves all card metadata, reports and reminders',async()=>{
  const before=fixture();before.reports['2026-09']={[ID]:report()};before.reports[MONTH]={[ID]:report({received:false})};before.reminders[MONTH]={[ID]:{at:'2026-11-02T12:00:00.000Z',count:2}};
  let candidate;const h=manager(before,{save:async(next,expectedRevision,groupId)=>{candidate=C.clone(next);assert.equal(expectedRevision,7);assert.equal(groupId,'group_a');return{state:next,revision:8};}});await flush();await open(h);
  await h.submit('modal-form',{lastMonth:'2026-10'});await flush();const after=h.window.EmDiaApp.getState();
  assert.equal(h.saveCalls(),1);assert.equal(after.people[0].endMonth,'2026-10');assert.deepEqual({...after.people[0],endMonth:null},before.people[0]);assert.deepEqual(after.reports,before.reports);assert.deepEqual(after.reminders,before.reminders);assert.deepEqual(candidate.people,after.people);assert.equal(h.element('#modal').open,false);
  assert.equal(C.monthly(after,MONTH).length,1,'existing draft remains represented');assert.equal(C.monthly(after,'2026-12').length,0);
});
test('ending removes future pending cards but all-cadastros retains the recoverable person',async()=>{
  const h=manager();await flush();await open(h);await h.submit('modal-form',{lastMonth:'2026-10'});await flush();assert.doesNotMatch(h.element('#app').innerHTML,/data-action="person-remove"/);
  h.click('tab','people');await flush();assert.doesNotMatch(h.element('#app').innerHTML,/Pessoa de Teste/);h.click('people-filter','all');assert.match(h.element('#app').innerHTML,/Pessoa de Teste|Fora do acompanhamento/);
  await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/Retomar acompanhamento/);
});
test('saved reports outside the ended period remain in the checklist and monthly totals',async()=>{
  const state=fixture();state.reports[MONTH]={[ID]:report()};const h=manager(state);await flush();await open(h);await h.submit('modal-form',{lastMonth:'2026-10'});await flush();
  const saved=h.window.EmDiaApp.getState();assert.equal(C.summary(saved,MONTH).received,1);assert.equal(C.summary(saved,MONTH).hours,51);assert.match(h.element('#app').innerHTML,/Pessoa de Teste/);
});
test('a first-month card cannot be silently moved before its initial accompaniment month',async()=>{
  const h=manager(fixture({start:MONTH}));await flush();await open(h);const html=h.element('#modal').innerHTML;
  assert.match(html,/value="2026-11"/);assert.match(html,/primeiro mês acompanhado/);assert.match(html,/a partir de Dezembro de 2026/);
  await h.submit('modal-form',{lastMonth:'2026-10'});assert.equal(h.saveCalls(),0);assert.equal(h.element('#modal').open,true);assert.match(h.element('#form-error').textContent,/último mês válido/);
});
test('ending handles minimum calendar month without inventing an invalid earlier month',async()=>{
  const h=manager(fixture({start:'1900-01',month:'1900-01'}));await flush();await open(h);assert.match(h.element('#modal').innerHTML,/value="1900-01"/);assert.doesNotMatch(h.element('#modal').innerHTML,/1899-/);await h.submit('modal-form',{lastMonth:'1900-01'});assert.equal(h.window.EmDiaApp.getState().people[0].endMonth,'1900-01');
});
test('ending handles last supported month without showing an invalid next-month label',async()=>{
  const h=manager(fixture({start:'2199-12',month:'2199-12'}));await flush();await open(h);assert.match(h.element('#modal').innerHTML,/meses seguintes ao encerramento/);assert.doesNotMatch(h.element('#modal').innerHTML,/Mês não informado/);
});
test('cancelling removal leaves the state untouched',async()=>{
  const before=fixture(),h=manager(before);await flush();await open(h);h.click('modal-close');await flush();assert.equal(h.saveCalls(),0);assert.deepEqual(h.window.EmDiaApp.getState().people,before.people);
});
test('removal does not save unsaved edits from the person form',async()=>{
  const h=manager();await flush();h.click('person-edit',ID);h.input();h.confirm(false);await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/Editar publicador/);assert.equal(h.saveCalls(),0);
  h.confirm(true);await open(h,'person-remove');h.click('person-end',ID);await h.submit('modal-form',{lastMonth:'2026-10'});await flush();assert.equal(h.window.EmDiaApp.getState().people[0].name,'Pessoa de Teste');assert.equal(h.saveCalls(),1);
});
test('ending waits for acknowledgement and keeps the form on save failure',async()=>{
  const pending=deferred(),h=manager(fixture(),{save:()=>pending.promise});await flush();await open(h);const submission=h.submit('modal-form',{lastMonth:'2026-10'});
  assert.equal(h.element('#modal').open,true);assert.equal(h.window.EmDiaApp.getState().people[0].endMonth,null);pending.reject(new errors.CloudError('Network failure'));await submission;await flush();assert.equal(h.element('#modal').open,true);assert.equal(h.window.EmDiaApp.getState().people[0].endMonth,null);assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,true);
});
test('ending works through the offline adapter and uses pending-sync feedback',async()=>{
  const h=manager(fixture(),{}, {online:false,offlineFactory:args=>offlineBoundary(args,{methods:{save:async(next,revision)=>({state:next,revision:revision+1,queued:true})}})});await flush();await open(h);await h.submit('modal-form',{lastMonth:'2026-10'});await flush();assert.equal(h.window.EmDiaApp.getState().people[0].endMonth,'2026-10');assert.equal(h.saveCalls(),0);assert.ok(h.notifications.some(text=>/Salvo neste aparelho.*sincronização/.test(text)));
});
test('resuming is explicit about all intervening pending months and preserves the card',async()=>{
  const before=fixture({end:'2026-09'}),h=manager(before);await flush();await open(h,'person-resume');assert.match(h.element('#modal').innerHTML,/incluindo os meses entre o encerramento e hoje/);
  await h.submit('modal-form',{});assert.equal(h.saveCalls(),0);await h.submit('modal-form',{agree:'on'});await flush();const after=h.window.EmDiaApp.getState();assert.deepEqual(after.people,[{...before.people[0],endMonth:null}]);assert.equal(C.summary(after,'2026-10').pending,1);
});
test('an already continuous person cannot be resumed again',async()=>{
  const h=manager();await flush();await open(h,'person-resume');assert.equal(h.element('#modal').open,false);assert.equal(h.saveCalls(),0);assert.ok(h.notifications.some(text=>/já está com acompanhamento contínuo/.test(text)));
});
test('reports, drafts and reminders each block deletion without dropping any object',async()=>{
  for(const kind of ['report','draft','reminder']){
    const state=fixture();if(kind==='reminder')state.reminders['2026-09']={[ID]:{at:'2026-09-01T12:00:00.000Z',count:1}};else state.reports['2026-09']={[ID]:report({received:kind!=='draft'})};let calls=0;
    const h=manager(state,{deletePublisher:async()=>{calls++;}});await flush();await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/data-action="person-delete"[^>]*disabled/);h.click('person-delete',ID);await flush();assert.equal(calls,0);assert.equal(h.saveCalls(),0);assert.deepEqual(h.window.EmDiaApp.getState().reports,state.reports);assert.deepEqual(h.window.EmDiaApp.getState().reminders,state.reminders);
  }
});
test('deletion cannot open offline and ending remains available',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;}},{online:false});await flush();await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/data-action="person-delete"[^>]*disabled/);assert.match(h.element('#modal').innerHTML,/encerrar o acompanhamento sem internet/);h.click('person-delete',ID);await flush();assert.equal(calls,0);h.click('person-end',ID);assert.match(h.element('#modal').innerHTML,/Último mês acompanhado/);
});
test('deletion is unavailable if the safe cloud method is missing',async()=>{
  const h=manager(fixture(),{deletePublisher:undefined});await flush();await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/data-action="person-delete"[^>]*disabled/);h.click('person-delete',ID);await flush();assert.equal(h.saveCalls(),0);assert.equal(h.window.EmDiaApp.getState().people.length,1);
});
test('deletion requires both exact typed name and explicit confirmation',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;}});await flush();await deleteForm(h);assert.match(h.element('#modal').innerHTML,/exclusão é definitiva/);
  for(const input of [{confirmName:'Pessoa de Teste'},{agree:'on',confirmName:'Outro Nome'},{}]){await h.submit('modal-form',input);assert.equal(calls,0);assert.equal(h.element('#modal').open,true);}assert.equal(h.saveCalls(),0);
});
test('deletion rechecks the current connection before sending',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;}},{online:true});await flush();await deleteForm(h);h.network(false);await h.submit('modal-form',confirmation());assert.equal(calls,0);assert.equal(h.window.EmDiaApp.getState().people.length,1);assert.match(h.element('#form-error').textContent,/precisa de conexão/);
});
test('deletion blocks while the account has pending offline changes',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;}},{online:true,offlineFactory:args=>offlineBoundary(args,{status:{pending:1}})});await flush();await open(h,'person-remove');assert.match(h.element('#modal').innerHTML,/Sincronize as alterações pendentes/);h.click('person-delete',ID);await flush();assert.equal(calls,0);assert.equal(h.saveCalls(),0);
});
test('confirmed deletion uses only dedicated RPC and loads the acknowledged group version',async()=>{
  let server=fixture(),reads=0,payload;const h=manager(server,{read:async()=>({state:C.clone(server),revision:++reads===1?7:8}),deletePublisher:async value=>{payload=C.clone(value);server.people=[];return{groupId:'group_a',personId:ID,revision:8,deleted:true};}});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());await flush();
  assert.deepEqual(payload,{groupId:'group_a',personId:ID,expectedRevision:7});assert.equal(h.saveCalls(),0);assert.equal(reads,2);assert.equal(h.window.EmDiaApp.getState().people.length,0);assert.equal(h.window.EmDiaApp.getCloudStatus().revision,8);assert.equal(h.element('#modal').open,false);assert.ok(h.notifications.includes('Cadastro sem histórico excluído.'));
});
test('a server protected-history rejection preserves state and offers safe ending',async()=>{
  const before=fixture(),h=manager(before,{deletePublisher:async()=>{throw new errors.CloudError('Protected','publisher_has_history');}});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());await flush();assert.deepEqual(h.window.EmDiaApp.getState().people,before.people);assert.equal(h.saveCalls(),0);assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,false);assert.match(h.element('#form-error').textContent,/histórico, acesso vinculado.*Encerrar acompanhamento/);
});
test('a local synchronization lease rejection does not imply an uncertain server deletion',async()=>{
  const h=manager(fixture(),{deletePublisher:async()=>{throw new errors.CloudError('Aguarde a sincronização.','sync_busy');}});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,false);assert.equal(h.window.EmDiaApp.getState().people.length,1);assert.match(h.element('#form-error').textContent,/Aguarde a sincronização/);assert.equal(h.saveCalls(),0);
});
test('uncertain deletion outcome blocks all repeat edits and keeps the original card visible',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;throw new errors.CloudError('Network lost');}});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());assert.equal(h.window.EmDiaApp.getState().people.length,1);assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,true);await h.submit('modal-form',confirmation());assert.equal(calls,1);h.click('person-end',ID);await flush();assert.equal(h.saveCalls(),0);
});
test('an invalid deletion receipt is not treated as success and cannot trigger broad save',async()=>{
  const h=manager(fixture(),{deletePublisher:async()=>({groupId:'other_group',personId:ID,revision:8,deleted:true})});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());assert.equal(h.window.EmDiaApp.getState().people.length,1);assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,true);assert.equal(h.saveCalls(),0);assert.equal(h.notifications.includes('Cadastro sem histórico excluído.'),false);
});
test('a confirmed delete followed by stale refresh blocks edits until a fresh snapshot',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;return{groupId:'group_a',personId:ID,revision:8,deleted:true,refreshRequired:true};}});await flush();await deleteForm(h);await h.submit('modal-form',confirmation());await flush();assert.equal(calls,1);assert.equal(h.window.EmDiaApp.getCloudStatus().blocked,true);assert.match(h.element('#app').innerHTML,/exclusão foi confirmada/);h.click('person-end',ID);await flush();assert.equal(h.saveCalls(),0);
});
test('duplicate submits send a single deletion until its response arrives',async()=>{
  const pending=deferred();let calls=0;const h=manager(fixture(),{deletePublisher:()=>{calls++;return pending.promise;}});await flush();await deleteForm(h);const first=h.submit('modal-form',confirmation());await h.submit('modal-form',confirmation());assert.equal(calls,1);assert.equal(h.window.EmDiaApp.getCloudStatus().adminBusy,true);assert.equal(h.window.EmDiaApp.getState().people.length,1);pending.reject(new errors.CloudError('Rejected','publisher_has_history'));await first;assert.equal(h.window.EmDiaApp.getCloudStatus().adminBusy,false);
});
test('late deletion response after sign-out cannot update state or show a success toast',async()=>{
  const pending=deferred(),h=manager(fixture(),{deletePublisher:()=>pending.promise});await flush();await deleteForm(h);const submission=h.submit('modal-form',confirmation());h.auth('SIGNED_OUT',null);await flush();pending.resolve({groupId:'group_a',personId:ID,revision:8,deleted:true});await submission;await flush();assert.equal(h.window.EmDiaApp.getState(),null);assert.equal(h.element('#modal').innerHTML,'');assert.equal(h.notifications.includes('Cadastro sem histórico excluído.'),false);assert.equal(h.saveCalls(),0);
});
test('changing groups clears the old deletion form and cannot submit its person in the new group',async()=>{
  let calls=0;const h=manager(fixture(),{deletePublisher:async()=>{calls++;}});await flush();await deleteForm(h);h.click('group-open','group_b');await flush();await h.submit('modal-form',confirmation());assert.equal(calls,0);assert.equal(h.window.EmDiaApp.getSelectedGroup().id,'group_b');assert.equal(h.element('#modal').open,false);
});
test('superintendent can end accompaniment only within the managed group',async()=>{
  const h=manager(fixture(),{profile:async()=>({userId:'owner',isAdmin:false,role:'superintendent',defaultGroupId:'group_a'})});await flush();await open(h);await h.submit('modal-form',{lastMonth:'2026-10'});assert.equal(h.saveCalls(),1);h.click('group-open','group_b');await flush();assert.equal(h.window.EmDiaApp.getSelectedGroup().id,'group_a');assert.equal(h.window.EmDiaApp.getState().people[0].endMonth,'2026-10');
});
test('unsigned visitors cannot invoke any removal action',async()=>{
  let deletes=0;const h=manager(fixture(),{session:async()=>null,deletePublisher:async()=>{deletes++;}});await flush();for(const action of ['person-remove','person-end','person-resume','person-delete'])await open(h,action);await h.submit('modal-form',confirmation());assert.equal(h.saveCalls(),0);assert.equal(deletes,0);assert.equal(h.window.EmDiaApp.getState(),null);assert.equal(h.element('#modal').open,false);
});
test('publishers and managers in their personal area cannot invoke removal actions',async()=>{
  for(const role of ['publisher','admin','superintendent']){
    const data=fixture({plain:true});data.settings.reminder='';let deletes=0;const groupId=role==='publisher'?'group_a':'group_b';
    const h=manager(fixture(),{profile:async()=>({userId:'owner',isAdmin:role==='admin',role,defaultGroupId:'group_a',publisherId:ID,personalGroupId:groupId}),readOwnCard:async()=>({groupId,personId:ID,group:{id:groupId,name:'Grupo pessoal fictício',createdAt:null},state:C.clone(data),revision:7,updatedAt:null,revisions:[]}),readOwnTimer:async()=>({groupId,personId:ID,timerId:null,status:'idle',version:0,startDate:null,startedAt:null,anchorAt:null,stoppedAt:null,accumulatedMs:0,elapsedMs:0,serverNow:new Date().toISOString()}),deletePublisher:async()=>{deletes++;}});await flush();if(role!=='publisher'){h.click('personal-open');await flush();}assert.equal(h.window.EmDiaApp.getUI().personalMode,true);
    assert.doesNotMatch(h.element('#app').innerHTML,/data-action="person-remove"/);for(const action of ['person-remove','person-end','person-resume','person-delete'])await open(h,action);await h.submit('modal-form',confirmation());assert.equal(h.saveCalls(),0);assert.equal(deletes,0);assert.equal(h.element('#modal').open,false);
  }
});

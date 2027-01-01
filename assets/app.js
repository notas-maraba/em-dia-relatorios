/* Em dia — interface privada com autenticação e salvamento na nuvem. */
(function(){'use strict';
const C=window.EmDiaCore,$=q=>document.querySelector(q),E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={check:'<path d="m5 12 4 4L19 6"/>',list:'<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4V2h6v2M8 10h8M8 14h5M8 18h6"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4c3 0 4 2 4 5"/>',report:'<path d="M6 3h9l4 4v14H5V3h1M14 3v5h5M9 12h6m-6 4h6"/>',data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v6m0-10h.01"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',book:'<path d="M12 5C7 2 2 4 2 4v15s5-2 10 1c5-3 10-1 10-1V4s-5-2-10 1v15"/>',edit:'<path d="m14 4 6 6M4 20l5-1L21 7l-5-5L4 14v6Z"/>',bell:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-9 12h6"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',share:'<path d="M12 16V3m-4 4 4-4 4 4M6 11H3v10h18V11h-3"/>',star:'<path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>',alert:'<path d="m12 3 10 18H2L12 3Zm0 6v5m0 3h.01"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||'')+'</svg>';
paths.send='<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>';
paths.moon='<path d="M20.9 13a9 9 0 0 1-9.9-9.9A9 9 0 1 0 20.9 13Z"/>';
paths.sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
paths.logout='<path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h10"/>';
const ONLINE_ACTIONS=new Set(['group-new','user-new','user-assign','publisher-access','publisher-transfer','revision-review','personal-binding','personal-binding-remove']);
const btn=(text,act,id='',cls='',ico='')=>`<button type="button" class="btn ${cls}" data-action="${act}" ${id?`data-id="${E(id)}"`:''} ${ONLINE_ACTIONS.has(act)&&!isOnline()?'disabled title="Esta opção precisa de conexão"':''}>${ico?icon(ico):''}${text}</button>`;
const installButton=()=>'<button type="button" class="btn soft full" data-install-app>'+icon('down')+'Instalar no celular</button>';
const badge=(text,kind='')=>`<span class="badge ${kind}">${E(text)}</span>`;
const note=(text,kind='')=>`<div class="notice ${kind}">${icon(kind==='danger'?'alert':'info')}<div class="grow">${text}</div></div>`;
const initials=p=>p.name.trim().split(/\s+/).filter(w=>!['da','de','do','dos','das'].includes(w.toLowerCase())).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const formatDate=d=>d?new Date(d.length===10?d+'T12:00:00':d).toLocaleDateString('pt-BR'):'Não informada';
let state=null,cloud=null,account=null,profileData=null,groupList=[],selectedGroup=null,usersList=[],cloudRevision=0,cloudMessage='',cloudPhase='loading',saving=false,loading=false,blocked=false,failedCandidate=null,authEpoch=0,groupEpoch=0,readEpoch=0,usersEpoch=0,loginBusy=false,adminBusy=false,usersLoading=false,usersError='';
let personalMode=false,managementGroupId=null,personalBindings=[],personalBindingDialog=null,personalBindingEpoch=0;
const firstMonth=C.emptyState().activeMonth;
const ui={tab:'checklist',month:firstMonth,filter:'all',query:'',peopleQuery:'',peopleScope:'tracked',reportMode:'monthly',year:Number(firstMonth.slice(0,4)),cycle:'civil',person:'all',reportScope:'received',annualYear:null};
let dirty=false,modalHandler=null,returnFocus=null;
let accessApi=null,loginEmailDraft=null,loginChoices=null;
let ownRevisions=[],pendingRevisions=[],revisionsLoading=false,revisionsError='',workflowEpoch=0;
let ownHours=null,hoursLoading=false,hoursError='',hoursBlocked=false,hoursEpoch=0;
let ownTimer=null,timerReceivedAt=0,timerLoading=false,timerBlocked=false,timerError='',timerEpoch=0,timerTick=null;
let ownAnnual=null,annualLoading=false,annualBlocked=false,annualError='',annualEpoch=0,preparedOwnShare=null,ownShareSourceKey='';
let offline=null,syncState=null,syncRunning=false,syncTask=null,syncRefreshPending=false,syncDialogOpen=false,syncRetry=null,syncRetryDelay=15000,syncRetryAt=0;
let accountApi=null,accountData=null,accountLoading=false,accountLoadPromise=null,accountLoadTicket=0,accountLoadOwner=null,accountError='',accountDraft=null,accountDialog=null;
const ACCESS_ROLES={admin:'Administrador',superintendent:'Superintendente',publisher:'Publicador'};
const isPublisher=()=>profileData?.role==='publisher';
const isManager=()=>profileData?.role==='admin'||profileData?.role==='superintendent';
const personalView=()=>isPublisher()||isManager()&&personalMode;
const personalGroupId=profile=>profile?.personalGroupId??(profile?.role==='publisher'?profile.defaultGroupId:null);
const scope=()=>authEpoch+':'+groupEpoch;
function toast(message,error=false){const box=document.createElement('div');box.className='toast'+(error?' danger':'');box.textContent=message;$('#toasts').append(box);setTimeout(()=>box.remove(),error?9000:4500);}
function isOnline(){const status=offline?.getSyncStatus?.();return status?status.online!==false:navigator.onLine!==false;}
function syncStatus(){const status=offline?.getSyncStatus?.()||syncState;return status?{...status,pending:Number.isSafeInteger(status.pending)?status.pending:0,conflicts:Array.isArray(status.conflicts)?status.conflicts:[]}:null;}
function queuedMessage(result,confirmed,local='Salvo neste aparelho. Aguardando sincronização.'){return result?.queued?local:confirmed;}
function readableError(error){if(error?.code==='online_required')return 'Esta opção precisa de conexão. As alterações salvas neste aparelho continuam protegidas.';if(error?.code==='offline_unavailable')return 'Conecte-se à internet para carregar estes dados neste aparelho.';if(error?.code==='pending_changes')return 'Há alterações pendentes neste aparelho. Sincronize ou guarde uma cópia privada antes de sair.';return error?.message||String(error);}
function syncLabel(status=syncStatus()){
  if(!status)return null;
  if(status.conflicts.length||status.blocked)return 'Conflito de sincronização';
  if(status.syncing)return 'Sincronizando';
  if(status.pending)return status.pending+' '+(status.pending===1?'alteração pendente':'alterações pendentes');
  if(!status.online)return 'Salvo neste aparelho';
  if(status.error)return 'Revisar sincronização';
  return 'Salvo na nuvem';
}
function syncNotice(){
  const status=syncStatus();if(!status||!account||!profileData||(!status.pending&&!status.conflicts.length&&!status.error&&!status.blocked))return '';
  const text=status.conflicts.length||status.blocked?'Há alterações que precisam de conferência. A nuvem não será sobrescrita automaticamente.':status.pending?'Alterações salvas neste aparelho. Elas aguardam confirmação na nuvem.':'Não foi possível concluir a sincronização. Seus dados salvos neste aparelho foram preservados.';
  return '<aside class="sync-notice '+(status.conflicts.length||status.blocked?'warn':'')+'"><p>'+E(text)+'</p>'+btn('Ver sincronização','sync-details','','ghost small','clock')+'</aside>';
}
function clearHours(){hoursEpoch++;ownHours=null;hoursLoading=false;hoursError='';hoursBlocked=false;}
function clearTimer(){timerEpoch++;ownTimer=null;timerReceivedAt=0;timerLoading=false;timerBlocked=false;timerError='';if(timerTick!==null)clearInterval(timerTick);timerTick=null;}
function clearAnnual(){annualEpoch++;ownAnnual=null;annualLoading=false;annualBlocked=false;annualError='';preparedOwnShare=null;ownShareSourceKey='';}
function clearGroup(){personalBindingDialog=null;personalBindingEpoch++;groupEpoch++;readEpoch++;usersEpoch++;workflowEpoch++;clearHours();clearTimer();clearAnnual();accountDraft=null;accountDialog=null;clearPasswordFields();syncDialogOpen=false;syncRefreshPending=false;ui.annualYear=null;state=null;selectedGroup=null;usersList=[];usersLoading=false;usersError='';ownRevisions=[];pendingRevisions=[];revisionsLoading=false;revisionsError='';cloudRevision=0;failedCandidate=null;blocked=false;saving=false;loading=false;dirty=false;modalHandler=null;returnFocus=null;$('#modal').close();$('#modal').innerHTML='';$('#toasts').innerHTML='';document.body.style.overflow='';ui.tab='checklist';ui.query='';ui.peopleQuery='';ui.person='all';}
function wipePrivateState(){personalMode=false;managementGroupId=null;personalBindings=[];personalBindingDialog=null;personalBindingEpoch++;authEpoch++;accountLoadTicket++;accountLoading=false;accountLoadPromise=null;accountLoadOwner=null;accountData=null;accountError='';accountDraft=null;accountDialog=null;accountApi?.clearMemory();clearGroup();account=null;profileData=null;groupList=[];usersList=[];usersLoading=false;usersError='';adminBusy=false;toggleBusy();}
function requireAccess(){if(!account||!profileData)throw Error('Entre na sua conta e aguarde a confirmação do seu acesso.');}
function requireAdmin(){requireAccess();if(profileData.role!=='admin')throw Error('Somente o administrador pode gerenciar usuários.');}
function requireManager(){requireAccess();if(!isManager()||personalView())throw Error('Abra Administração para administrar o grupo.');}
function closeDenied(error){if(error instanceof window.EmDiaCloud.AuthRequiredError||error instanceof window.EmDiaCloud.AccessDeniedError){wipePrivateState();cloudPhase='denied';cloudMessage='Seu acesso precisa ser confirmado novamente. Entre para continuar.';render();return true;}return false;}
function accountName(){return accountData?.userId===account?.id&&accountData.displayName||personalView()&&state?.people[0]?.name||'Minha conta';}
function accountAvatar(value=accountData?.userId===account?.id?accountData.avatarData:null,name=accountName()){
  const safe=typeof value==='string'&&value.length<=140000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  return safe?'<img src="'+E(value)+'" alt="" decoding="async">':'<span aria-hidden="true">'+E(initials({name})||'EU')+'</span>';
}
function updateHeader(){
  const box=$('#cloud-account');if(!box)return;const authenticated=!!account&&!!profileData,brand=$('#account-brand'),controls=$('#account-controls');
  if(brand){brand.classList?.toggle('profile-brand',authenticated);brand.innerHTML=authenticated?'<button type="button" class="account-chip" data-action="account-profile" aria-label="Meu perfil: '+E(accountName())+'" title="Meu perfil" '+(saving||adminBusy?'disabled':'')+'><span class="account-avatar">'+accountAvatar()+'</span><span class="account-copy"><strong class="account-name" title="'+E(accountName())+'">'+E(accountName())+'</strong><small class="account-role" title="'+E(ACCESS_ROLES[profileData.role])+'">'+E(ACCESS_ROLES[profileData.role])+'</small></span></button>':'<div class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4V2h6v2M8 12l3 3 5-6"/></svg></div><div><div class="brand-title">Em dia</div><small>RELATÓRIOS MENSAIS</small></div>';}
  controls?.classList?.toggle('profile-controls',authenticated);
  const label=saving?'Salvando…':adminBusy?'Aguarde…':loading?'Atualizando…':state?(syncLabel()||(blocked?'Revisar conexão':'Salvo na nuvem')):authenticated?'Grupo inicial':'Acesso privado',status=syncStatus();
  const short=status?.conflicts.length||status?.blocked||status?.error?'Revisar':saving?'Salvando':adminBusy||loading||status?.syncing?'Aguarde':status?.pending?status.pending+' pend.':status?.online===false?'Offline':'Nuvem';
  const stateClass=status?.conflicts.length||status?.blocked||status?.error?' sync-warning':status?.pending||status?.online===false?' sync-local':'';
  box.innerHTML=(offline&&authenticated?'<button type="button" class="cloud-status sync-status account-sync'+stateClass+'" data-action="sync-details" aria-label="Ver sincronização: '+E(label)+'" title="'+E(label)+'" '+(saving||adminBusy?'disabled':'')+'><span class="sync-dot" aria-hidden="true"></span><span class="sync-caption">'+E(short)+'</span></button>':'<span class="cloud-status" role="status">'+E(label)+'</span>')+(authenticated?'<button type="button" class="icon-btn account-control" data-action="theme-toggle" aria-label="'+(window.EmDiaTheme?.current()==='dark'?'Ativar modo claro':'Ativar modo escuro')+'" title="'+(window.EmDiaTheme?.current()==='dark'?'Modo claro':'Modo escuro')+'">'+icon(window.EmDiaTheme?.current()==='dark'?'sun':'moon')+'</button><button type="button" class="icon-btn account-control" data-action="sign-out" aria-label="Sair da conta" title="Sair da conta" '+(saving||adminBusy?'disabled':'')+'>'+icon('logout')+'</button>':'');
}
async function accountDenied(error,owner,epoch){
  if(epoch!==authEpoch||account?.id!==owner)return false;
  if(!['auth_required','access_denied','auth_changed'].includes(error?.code))return false;
  wipePrivateState();const deniedEpoch=authEpoch;cloudPhase='denied';cloudMessage='Seu acesso precisa ser confirmado novamente. Entre para continuar. As alterações pendentes foram preservadas.';render();
  if(error.code!=='auth_changed')try{await offline?.invalidateAccess?.({userId:owner,reason:error.code});}catch(_){if(authEpoch===deniedEpoch&&!account){cloudMessage='O acesso foi fechado nesta tela. Conecte-se e entre novamente antes de continuar. As alterações pendentes foram preservadas.';render();}}
  return true;
}
async function loadAccountInfo({refresh=true}={}){
  if(!accountApi||!account||!profileData)return null;
  const owner=account.id,epoch=authEpoch;if(accountLoading&&accountLoadOwner===owner)return accountLoadPromise;
  const ticket=++accountLoadTicket,current=()=>epoch===authEpoch&&account?.id===owner&&ticket===accountLoadTicket;
  accountLoading=true;accountLoadOwner=owner;accountError='';
  accountLoadPromise=(async()=>{try{
    let cached=null;try{cached=await accountApi.getCached({expectedUserId:owner});}catch(error){if(!isOnline()&&['auth_required','access_denied','auth_changed'].includes(error?.code))throw error;/* A fresh authorized read can recover an unavailable cache. */}
    if(!current())return null;if(cached?.userId===owner){accountData=cached;updateHeader();}
    const incoming=refresh&&isOnline()?await accountApi.load({expectedUserId:owner}):cached;
    if(!current())return null;if(incoming?.userId===owner){accountData=incoming;accountError=incoming.cacheWarning?'Perfil carregado. A cópia da foto neste aparelho ainda não pôde ser preparada.':'';updateHeader();return incoming;}
    accountError='Conecte-se à internet para carregar seu perfil neste aparelho.';return null;
  }catch(error){if(!current())return null;if(await accountDenied(error,owner,epoch))return null;accountError=readableError(error);return accountData?.userId===owner?accountData:null;}
  finally{if(current()){accountLoading=false;accountLoadOwner=null;accountLoadPromise=null;updateHeader();}}})();return accountLoadPromise;
}
function clearPasswordFields(){document.querySelectorAll('#modal input[type="password"],#modal input[name="nonce"]').forEach(input=>{input.value='';});}
function accountProfileForm(data){
  requireAccess();const owner=account.id,epoch=authEpoch,draft={userId:owner,epoch,avatarData:data.avatarData,version:data.version,preparing:false,photoTicket:0};
  modal('Meu perfil','<div class="account-photo-editor"><span class="account-avatar account-avatar-large" id="account-photo-preview">'+accountAvatar(data.avatarData)+'</span><div class="stack"><label class="btn soft" for="account-photo">Escolher foto</label><input type="file" id="account-photo" accept="image/jpeg,image/png,image/webp" class="account-photo-input" '+(!isOnline()?'disabled':'')+'>'+btn('Remover foto','account-photo-remove','','ghost small','trash')+'</div></div><div class="field spaced"><label for="account-display-name">Nome de exibição</label><input id="account-display-name" name="displayName" maxlength="80" autocomplete="nickname" value="'+E(data.displayName)+'" placeholder="'+E(accountName())+'" '+(!isOnline()?'disabled':'')+'></div><p class="help" id="account-photo-message" role="status">Escolha uma foto JPG, PNG ou WebP de até 5 MB.</p>'+(!isOnline()?note('Seu perfil está disponível para consulta. Conecte-se para alterar a foto, o nome ou a senha.','warn'):'')+(accountError?note(E(accountError),'warn'):'')+'<div class="stack spaced">'+btn('Alterar senha','account-password','','soft full','edit')+btn('Recarregar perfil','account-profile','','ghost full','clock')+'</div>',async fd=>{
    if(accountDraft!==draft||owner!==account?.id||epoch!==authEpoch)throw Error('O acesso mudou. Abra seu perfil novamente.');
    if(draft.preparing)throw Error('Aguarde a preparação da foto.');if(!isOnline())throw Error('Conecte-se para salvar seu perfil.');
    const displayName=String(fd.get('displayName')||'').trim().replace(/\s+/g,' ');adminBusy=true;toggleBusy();
    try{const result=await accountApi.save({displayName,avatarData:draft.avatarData,expectedVersion:draft.version,expectedUserId:owner});if(epoch!==authEpoch||account?.id!==owner||accountDraft!==draft)return;accountData=result;accountError='';closeModal(true);render();toast(result.cacheWarning?'Perfil salvo na nuvem. A cópia da foto neste aparelho ainda precisa ser atualizada.':'Perfil atualizado.');}
    catch(error){if(epoch!==authEpoch||account?.id!==owner)return;if(await accountDenied(error,owner,epoch))return;throw error;}
    finally{if(epoch===authEpoch&&account?.id===owner){adminBusy=false;toggleBusy();}}
  },'Salvar perfil',ACCESS_ROLES[profileData.role]);accountDraft=draft;accountDialog={kind:'profile',owner,epoch};if(!isOnline())$('#modal-submit').disabled=true;
}
async function openAccountProfile(){
  requireAccess();if(saving||adminBusy)throw Error('Aguarde a operação em andamento.');if(!accountApi)throw Error('As opções de perfil não estão disponíveis nesta versão. Atualize o aplicativo.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para abrir seu perfil?'))return;
  const owner=account.id,epoch=authEpoch,dialog={kind:'profile-loading',owner,epoch};modal('Meu perfil','<p role="status">Carregando seu perfil…</p>');accountDialog=dialog;
  const data=await loadAccountInfo();if(accountDialog!==dialog||epoch!==authEpoch||account?.id!==owner)return;
  if(data)return accountProfileForm(data);
  modal('Meu perfil',note(E(accountError||'Conecte-se para carregar seu perfil.'),'warn')+'<div class="stack">'+btn('Tentar novamente','account-profile','','soft full','clock')+btn('Alterar senha','account-password','','ghost full','edit')+'</div>',null,'',ACCESS_ROLES[profileData.role]);accountDialog={kind:'profile-unavailable',owner,epoch};
}
async function prepareAccountPhoto(file){
  const draft=accountDraft;if(!file||!draft||!accountApi)return;if(!isOnline())throw Error('Conecte-se para alterar sua foto.');
  const owner=account?.id,epoch=authEpoch,ticket=++draft.photoTicket,current=()=>accountDraft===draft&&owner===account?.id&&epoch===authEpoch&&ticket===draft.photoTicket;draft.preparing=true;const message=$('#account-photo-message');if(message)message.textContent='Preparando a foto…';
  try{const image=await window.EmDiaAccount.prepareAvatar(file);if(!current())return;draft.avatarData=image;$('#account-photo-preview').innerHTML=accountAvatar(image);dirty=true;message.textContent='Foto pronta. Toque em Salvar perfil para confirmar.';}
  catch(error){if(current()){if(message)message.textContent='A foto anterior foi mantida.';throw error;}}
  finally{if(current()){draft.preparing=false;const picker=$('#account-photo');if(picker)picker.value='';}}
}
function openAccountPassword(){
  requireAccess();if(saving||adminBusy)throw Error('Aguarde a operação em andamento.');if(!accountApi)throw Error('Atualize o aplicativo para alterar sua senha.');if(!isOnline())throw Error('Conecte-se para alterar sua senha.');
  if(dirty&&!confirm('Descartar as alterações de perfil ainda não salvas para alterar a senha?'))return;
  const owner=account.id,epoch=authEpoch,dialog={kind:'password',owner,epoch};
  modal('Alterar senha','<div class="stack"><div class="field"><label for="account-current-password">Senha atual</label><input id="account-current-password" name="currentPassword" type="password" autocomplete="current-password" required maxlength="128"></div><div class="field"><label for="account-new-password">Nova senha</label><input id="account-new-password" name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128"><p class="help">Use pelo menos 8 caracteres.</p></div><div class="field"><label for="account-confirm-password">Confirmar nova senha</label><input id="account-confirm-password" name="confirmPassword" type="password" autocomplete="new-password" required minlength="8" maxlength="128"></div><div id="account-password-code" hidden><p class="help">Sua conta exige uma confirmação adicional. Solicite o código e informe-o abaixo.</p>'+btn('Receber código de confirmação','account-password-code','','soft full','bell')+'<div class="field spaced"><label for="account-password-nonce">Código recebido</label><input id="account-password-nonce" name="nonce" inputmode="numeric" autocomplete="one-time-code" maxlength="32"></div><p class="help" id="account-code-status" role="status"></p></div></div>',async fd=>{
    let currentPassword=String(fd.get('currentPassword')||''),password=String(fd.get('password')||''),confirmation=String(fd.get('confirmPassword')||''),nonce=String(fd.get('nonce')||'').trim();
    try{if(accountDialog!==dialog||epoch!==authEpoch||account?.id!==owner)throw Error('O acesso mudou. Abra a alteração de senha novamente.');
      if(!currentPassword)throw Error('Informe sua senha atual.');if(password.length<8)throw Error('A nova senha deve ter pelo menos 8 caracteres.');if(password!==confirmation)throw Error('A confirmação não corresponde à nova senha.');if(password===currentPassword)throw Error('Escolha uma senha diferente da atual.');
      adminBusy=true;toggleBusy();await accountApi.changePassword({currentPassword,password,nonce:nonce||undefined,expectedUserId:owner});if(epoch!==authEpoch||account?.id!==owner||accountDialog!==dialog)return;closeModal(true);toast('Senha alterada. Use a nova senha nos próximos acessos.');
    }catch(error){if(epoch!==authEpoch||account?.id!==owner)return;if(await accountDenied(error,owner,epoch))return;if(error?.code==='reauth_required'){$('#account-password-code').hidden=false;}throw error;}
    finally{currentPassword='';password='';confirmation='';nonce='';for(const key of ['currentPassword','password','confirmPassword','nonce'])fd.delete?.(key);if(epoch===authEpoch&&account?.id===owner&&accountDialog===dialog)clearPasswordFields();if(epoch===authEpoch&&account?.id===owner){adminBusy=false;toggleBusy();}}
  },'Alterar senha',ACCESS_ROLES[profileData.role]);accountDialog=dialog;
}
async function requestAccountPasswordCode(){
  requireAccess();const dialog=accountDialog;if(dialog?.kind!=='password'||!accountApi)return;if(adminBusy)throw Error('Aguarde a operação em andamento.');
  const owner=account.id,epoch=authEpoch;adminBusy=true;toggleBusy();clearPasswordFields();
  try{await accountApi.requestPasswordNonce({expectedUserId:owner});if(epoch!==authEpoch||account?.id!==owner||accountDialog!==dialog)return;$('#account-code-status').textContent='Código solicitado. Confira o e-mail da sua conta antes de continuar.';toast('Código de confirmação solicitado.');}
  catch(error){if(epoch!==authEpoch||account?.id!==owner)return;if(await accountDenied(error,owner,epoch))return;throw error;}
  finally{if(epoch===authEpoch&&account?.id===owner){adminBusy=false;toggleBusy();}}
}
function toggleBusy(){const busy=saving||adminBusy;document.body.classList.toggle('cloud-saving',busy);document.querySelectorAll('#app button,#app input,#app textarea,#app select,#modal button,#modal input,#modal textarea,#modal select,#desktop-nav button,#mobile-nav button').forEach(el=>{if(busy){if(!el.disabled)el.dataset.cloudDisabled='1';el.disabled=true;}else if(el.dataset.cloudDisabled){el.disabled=false;delete el.dataset.cloudDisabled;}});updateHeader();}
function requireData(){requireAccess();if(!state||!selectedGroup)throw Error('Selecione um grupo e aguarde o carregamento dos dados.');}
function recoveryCopy(){requireManager();requireData();const saved=failedCandidate||state;C.validate(saved);download(JSON.stringify(saved,null,2),'backup-em-dia-'+today()+(failedCandidate?'-alteracao-nao-confirmada':'')+'.json','application/json');toast(failedCandidate?'Cópia da alteração não confirmada baixada. Confira antes de reimportar.':'Backup do grupo baixado. Guarde-o em um lugar privado.');}
async function commit(fn,message='Alterações salvas na nuvem.'){
requireManager();requireData();if(saving||loading||adminBusy)throw Error('Aguarde a operação em andamento.');if(blocked)throw Error('Confira a cópia de segurança e recarregue os dados da nuvem antes de editar.');
const next=C.clone(state);fn(next);next.settings.group=selectedGroup.name;next.revision=state.revision+1;next.updatedAt=new Date().toISOString();C.validate(next);const token=scope(),groupId=selectedGroup.id;
saving=true;toggleBusy();
try{const saved=await cloud.save(next,cloudRevision,groupId);if(token!==scope())throw Error('O acesso mudou durante a operação.');C.validate(saved.state);state=C.clone(saved.state);state.settings.group=selectedGroup.name;cloudRevision=saved.revision;failedCandidate=null;blocked=false;cloudMessage='';dirty=false;render();if(message)toast(queuedMessage(saved,message));}
catch(error){if(token!==scope())throw error;if(error instanceof window.EmDiaCloud.AuthRequiredError||error instanceof window.EmDiaCloud.AccessDeniedError){wipePrivateState();cloudPhase='signed-out';cloudMessage='Seu acesso precisa ser confirmado novamente. Entre para continuar.';render();}else{failedCandidate=next;blocked=true;cloudMessage=error?.code==='pending_personal_reports'?readableError(error):error instanceof window.EmDiaCloud.ConflictError?'Outro aparelho salvou uma versão mais recente deste grupo. Baixe a cópia da alteração não confirmada e recarregue os dados antes de continuar.':'Não foi possível confirmar o salvamento. A alteração foi preservada nesta tela para baixar uma cópia. Recarregue os dados da nuvem antes de editar novamente.';render();}throw error;}
finally{if(token===scope()){saving=false;toggleBusy();}}
}
function ownState(bundle,profile){
  const incoming=C.clone(bundle?.state);C.validate(incoming);
  if(!profile.publisherId||bundle.personId!==profile.publisherId||bundle.groupId!==personalGroupId(profile)||
    !bundle.group||bundle.group.id!==personalGroupId(profile)||typeof bundle.group.name!=='string'||
    incoming.people.length!==1||incoming.people[0].id!==profile.publisherId||incoming.people[0].notes||
    incoming.sourceNote||Object.keys(incoming.reminders).length||!Array.isArray(bundle.revisions))throw Error('A nuvem retornou um cartão inválido. Recarregue seu acesso.');
  const person=incoming.people[0],reports={},monthConditions=person.monthConditions;
  if(monthConditions!==undefined&&(!monthConditions||typeof monthConditions!=='object'||Array.isArray(monthConditions)||Object.keys(monthConditions).length>3600||Object.entries(monthConditions).some(([month,kind])=>!C.validMonth(month)||!Object.hasOwn(C.KINDS,kind))))throw Error('O cartão retornou condições mensais inválidas. Recarregue seu acesso.');
  for(const [month,entries] of Object.entries(incoming.reports)){
    if(Object.keys(entries).some(id=>id!==profile.publisherId))throw Error('A nuvem retornou registros fora do seu cartão.');
    const r=entries[profile.publisherId];if(!r)continue;if(r.notes)throw Error('O cartão contém um campo interno não permitido.');
    reports[month]={[profile.publisherId]:{received:r.received,kind:r.kind,participated:r.participated,hours:r.hours,studies:r.studies,notes:'',receivedDate:r.receivedDate,updatedAt:r.updatedAt}};
  }
  const clean={...C.emptyState(),revision:incoming.revision,updatedAt:incoming.updatedAt,activeMonth:incoming.activeMonth,
    settings:{group:bundle.group.name,congregation:incoming.settings.congregation,reminder:''},
    people:[{id:person.id,name:person.name,startMonth:person.startMonth,endMonth:person.endMonth,notes:'',roles:person.roles.map(r=>({kind:r.kind,start:r.start,end:r.end})),...(monthConditions===undefined?{}:{monthConditions:{...monthConditions}})}],reports};
  C.validate(clean);return clean;
}
async function loadCloud({discard=false,quiet=false,afterLogin=false}={}){
if(saving||loading||adminBusy)return;
if((dirty||failedCandidate)&&!discard){if(quiet)return;if(!confirm('Recarregar os dados da nuvem e descartar as alterações não salvas desta tela? Baixe uma cópia primeiro, se precisar preservá-las.'))return;discard=true;}
const epoch=authEpoch,requestedGroupId=selectedGroup?.id||null;
let ticket=++readEpoch,groupToken=groupEpoch,hadState=!!state;
const current=()=>epoch===authEpoch&&ticket===readEpoch&&groupToken===groupEpoch;
const resetGroup=()=>{clearGroup();ticket=++readEpoch;groupToken=groupEpoch;hadState=false;loading=true;};
loading=true;cloudMessage='';if(!profileData)cloudPhase='loading';updateHeader();if(!quiet)render();
try{
  const session=await cloud.session();if(!current())return;
  if(!session){wipePrivateState();cloudPhase='signed-out';render();return;}
  if(account&&account.id!==session.user.id){wipePrivateState();cloudPhase='loading';render();loading=false;return loadCloud();}
  account=session.user;
  const profile=await cloud.profile();if(!current())return;
  if(profile.userId!==account.id||!Object.hasOwn(ACCESS_ROLES,profile.role)||profile.isAdmin!==(profile.role==='admin'))throw new window.EmDiaCloud.AccessDeniedError();
  const changedProfile=profileData&&(profileData.role!==profile.role||profileData.publisherId!==profile.publisherId||personalGroupId(profileData)!==personalGroupId(profile)||
    (!personalView()&&profile.role!=='admin'&&selectedGroup&&selectedGroup.id!==profile.defaultGroupId));
  if(changedProfile){const roleChanged=profileData.role!==profile.role;resetGroup();if(roleChanged)personalMode=false;profileData=profile;groupList=[];cloudPhase='loading';render();}
  profileData=profile;if(accountApi&&accountData?.userId!==account.id&&!accountLoading)loadAccountInfo();
  if(personalView()){
    usersList=[];pendingRevisions=[];if(isPublisher())groupList=[];
    if(!profile.publisherId||!personalGroupId(profile)){if(state||selectedGroup)resetGroup();cloudPhase='ready';cloudMessage='Peça ao responsável para vincular seu acesso ao seu cartão.';render();return;}
    if(!state){cloudPhase='loading';render();}
    const bundle=await cloud.readOwnCard();if(!current())return;
    const incoming=ownState(bundle,profile);
    if(quiet&&(dirty||$('#modal').open||saving||failedCandidate))return;
    state=incoming;selectedGroup={...bundle.group};if(isPublisher())groupList=[{...bundle.group}];ownRevisions=C.clone(bundle.revisions);
    cloudRevision=bundle.revision||0;blocked=false;failedCandidate=null;cloudMessage='';cloudPhase='ready';ui.person=profile.publisherId;ui.reportScope='all';
    if(!hadState){const currentMonth=serviceToday().slice(0,7),person=state.people[0];ui.month=C.inPeriod(person,currentMonth)&&ownKind(currentMonth)!=='publisher'?currentMonth:state.activeMonth;ui.year=Math.min(2198,Number(ui.month.slice(0,4)));ui.tab='my-card';}
    if(!['my-card','reports','annual-progress'].includes(ui.tab))ui.tab='my-card';
    if(discard){closeModal(true);dirty=false;}render();loadOwnHours({quiet});loadOwnTimer({quiet});if(ui.tab==='annual-progress')loadOwnAnnual(ui.annualYear,{quiet});return;
  }
  ownRevisions=[];
  const groups=await cloud.groups();if(!current())return;
  groupList=profile.role==='admin'?groups:groups.filter(g=>g.id===profile.defaultGroupId);
  if(profile.role!=='admin'){usersList=[];if(['users','groups'].includes(ui.tab))ui.tab='checklist';}
  const wantedId=profile.role==='admin'&&(managementGroupId||requestedGroupId)?managementGroupId||requestedGroupId:profile.defaultGroupId;
  const group=groupList.find(g=>g.id===wantedId);
  if(!group){
    if(selectedGroup||state)resetGroup();
    cloudPhase='ready';cloudMessage=profile.role==='admin'?'Defina o grupo inicial da sua conta em Usuários.':'Peça ao administrador para vincular sua conta ao grupo correto.';
    if(discard){closeModal(true);dirty=false;}render();return;
  }
  if(selectedGroup&&selectedGroup.id!==group.id)resetGroup();
  selectedGroup=group;managementGroupId=group.id;
  if(!state){cloudPhase='loading';ui.tab='checklist';render();}
  const row=await cloud.read(group.id);if(!current())return;
  if(quiet&&(dirty||$('#modal').open||saving||failedCandidate))return;
  const incoming=row?C.clone(row.state):C.emptyState();incoming.settings.group=group.name;C.validate(incoming);
  state=incoming;selectedGroup=group;cloudRevision=row?row.revision:0;blocked=false;failedCandidate=null;cloudMessage='';cloudPhase='ready';
  if(!hadState){ui.month=state.activeMonth;ui.year=Number(ui.month.slice(0,4));ui.tab='checklist';}
  if(discard){closeModal(true);dirty=false;}render();loadRevisions({quiet:true});
}catch(error){
  if(!current())return;
  if(error instanceof window.EmDiaCloud.AuthRequiredError){wipePrivateState();cloudPhase='signed-out';cloudMessage='Sua sessão terminou. Entre novamente para continuar.';}
  else if(error instanceof window.EmDiaCloud.AccessDeniedError){wipePrivateState();account=null;cloudPhase='denied';cloudMessage='Esta conta não tem autorização para acessar os relatórios.';}
  else{blocked=true;cloudPhase=profileData?'ready':'error';cloudMessage=afterLogin&&!state?'Seu acesso foi confirmado, mas não foi possível carregar os dados privados. Toque em Tentar carregar novamente quando a conexão voltar.':error?.code==='offline_unavailable'?readableError(error):state?'Não foi possível atualizar a nuvem. Os dados exibidos foram carregados anteriormente. Recarregue para voltar a editar.':'Não foi possível carregar os dados privados. Verifique a conexão e tente novamente.';if(quiet&&state&&(dirty||$('#modal').open||saving||failedCandidate)){updateHeader();toast(cloudMessage,true);return;}}
  render();
}finally{if(current()){loading=false;toggleBusy();}}
}
async function selectGroup(id){
requireAdmin();if(personalView())throw Error('Abra Administração antes de trocar o grupo em consulta.');if(saving||adminBusy)throw Error('Aguarde a operação em andamento antes de trocar de grupo.');
const group=groupList.find(g=>g.id===id);if(!group)throw Error('Esse grupo não está disponível para sua conta.');
if(selectedGroup?.id===id&&state)return;
if((dirty||failedCandidate)&&!confirm('Trocar de grupo e descartar as alterações não salvas desta tela? Baixe uma cópia antes, se precisar preservá-las.'))return;
clearGroup();managementGroupId=group.id;selectedGroup=group;cloudPhase='loading';render();const token=scope();await loadCloud();if(token===scope())window.scrollTo({top:0,behavior:'instant'});
}
function captureLoginDraft(){loginEmailDraft=$('#login-email')?.value??'';loginChoices={email:loginEmailDraft,rememberEmail:!!$('#login-remember')?.checked,stayConnected:!!$('#login-stay')?.checked};}
function loginPreferences(){return loginChoices||accessApi?.preferences()||{rememberEmail:false,email:'',stayConnected:false};}
function loginPage(){
  const error=cloudPhase==='error'||cloudPhase==='denied',prefs=loginPreferences(),email=loginEmailDraft??prefs.email??'';
  const message=cloudMessage?'<div class="notice '+(error?'danger':'')+'" role="'+(error?'alert':'status')+'">'+E(cloudMessage)+'</div>':'';
  return '<section class="welcome login-card"><div class="brand-mark">'+icon('check')+'</div><div class="eyebrow muted">ACESSO PRIVADO</div><h1 class="spaced">Entre no Em dia</h1><p>Seus grupos, cadastros e relatórios só aparecem depois da confirmação do seu acesso.</p>'+message+(cloudPhase==='loading'?'<p role="status">Conferindo seu acesso…</p>':'<form id="login-form" class="stack"><div class="field"><label for="login-email">Seu e-mail</label><input id="login-email" name="email" type="email" autocomplete="username" required maxlength="254" placeholder="nome@exemplo.com" value="'+E(email)+'"></div><div class="field"><label for="login-password">Senha</label><input id="login-password" name="password" type="password" autocomplete="current-password" required></div><div class="login-preferences"><label class="login-preference" for="login-remember"><input id="login-remember" name="rememberEmail" type="checkbox" '+(prefs.rememberEmail?'checked':'')+'>Lembrar meu e-mail</label><label class="login-preference" for="login-stay"><input id="login-stay" name="stayConnected" type="checkbox" '+(prefs.stayConnected?'checked':'')+'>Permanecer conectado</label><p class="help">Marque no seu aparelho para reabrir os dados preparados sem internet.</p></div><button type="submit" class="btn primary full" '+(loginBusy?'disabled':'')+'>'+(loginBusy?'Entrando…':'Entrar')+'</button></form>'+btn('Tentar carregar novamente','cloud-reload','','ghost full'))+installButton()+'<p class="help">O acesso é restrito às contas e grupos autorizados. Em um aparelho compartilhado, saia do sistema ao terminar.</p></section>';
}
async function submitLogin(form){
  if(loginBusy||!cloud||!accessApi)return;const fields=new FormData(form),email=String(fields.get('email')||'').trim(),rememberEmail=fields.has('rememberEmail'),stayConnected=fields.has('stayConnected');let password=String(fields.get('password')||'');fields.delete?.('password');
  if(!email||!$('#login-email').checkValidity()){password='';toast('Informe um e-mail válido.',true);return;}if(!password){toast('Informe a senha.',true);return;}
  loginEmailDraft=email;loginChoices={email,rememberEmail,stayConnected};loginBusy=true;cloudMessage='';$('#login-password').value='';render();
  try{accessApi.prepareLogin({stayConnected});const result=await cloud.loginPassword(email,password);password='';let preferenceWarning='';try{accessApi.rememberSuccessfulEmail(email,rememberEmail);}catch(_){preferenceWarning='Você entrou, mas não foi possível guardar a preferência de e-mail neste aparelho.';}loginEmailDraft=null;loginChoices=null;if(result?.privateDataReady===false){cloudPhase='error';cloudMessage='Seu acesso foi confirmado, mas não foi possível preparar os dados privados neste aparelho. Toque em Tentar carregar novamente quando a conexão voltar.';}else await loadCloud({afterLogin:true});if(preferenceWarning)toast(preferenceWarning,true);}
  catch(error){cloudPhase='error';const messages={login_failed:'Não foi possível entrar. Confira o e-mail autorizado e a senha.',login_rate_limit:'Aguarde um pouco antes de tentar entrar novamente.',login_unavailable:'O serviço de acesso está temporariamente indisponível. Tente novamente em alguns instantes.',login_network_error:'Não foi possível conectar ao serviço de acesso. Verifique a internet e tente novamente.',network_error:'A conexão não respondeu. Tente entrar novamente quando a internet estiver disponível.',online_required:'Conecte-se à internet para entrar na sua conta.',login_unconfirmed:'Não foi possível confirmar o acesso. Tente entrar novamente.',auth_required:'Não foi possível confirmar o acesso. Entre novamente para continuar.',access_denied:'Esta conta ou vínculo não tem autorização para abrir os dados. As pendências deste aparelho permanecem salvas. Peça ao administrador para conferir seu acesso.'};cloudMessage=['storage_unavailable','auth_changed'].includes(error?.code)?readableError(error):messages[error?.code]||'Não foi possível entrar. Confira o e-mail, a senha e sua conexão.';}
  finally{password='';loginBusy=false;render();}
}

async function signOut(){
  if(saving||adminBusy)throw Error('Aguarde a operação terminar antes de sair.');
  const token=scope();if(offline&&await offline.hasPending()){if(token!==scope())return;toast('A saída foi bloqueada para preservar alterações pendentes. Sincronize ou baixe uma cópia privada.',true);return openSyncPanel();}if(token!==scope())return;
  if((dirty||failedCandidate)&&!confirm('Sair e descartar as alterações não salvas desta tela? Baixe uma cópia antes, se precisar preservá-las.'))return;
  const owner=account?.id;
  if(offline){try{await offline.logoutSafe();if(account&&token===scope()){wipePrivateState();cloudPhase='signed-out';render();}}catch(error){if(token!==scope())return;if(error?.code==='pending_changes'){toast(readableError(error),true);return openSyncPanel();}throw Error(readableError(error));}await forgetSignedOutAccount(owner);return;}
  const previousAccount=account;wipePrivateState();cloudPhase='signed-out';render();try{await cloud.logout();}catch(error){account=previousAccount;cloudMessage='Os dados foram fechados nesta tela, mas não foi possível encerrar a sessão no servidor. Tente sair novamente quando a conexão voltar.';cloudPhase='error';render();return;}await forgetSignedOutAccount(owner);
}
async function forgetSignedOutAccount(owner){if(!owner||!accountApi)return;try{await accountApi.forget(owner);}catch(_){const message='A sessão foi encerrada, mas não foi possível apagar a cópia do perfil deste aparelho. Confira o armazenamento do navegador.';if(!account){cloudPhase='signed-out';cloudMessage=message;render();}else toast(message,true);}}
function autoRefresh(){if(account&&profileData&&!dirty&&!saving&&!loading&&!adminBusy&&!failedCandidate&&!$('#modal').open&&ui.tab!=='users')loadCloud({quiet:true});}
function offlineIdentity(){return accessApi?.identity()||null;}
function safeSyncRefresh(){if(syncRefreshPending&&account&&profileData&&!dirty&&!saving&&!loading&&!adminBusy&&!failedCandidate&&!$('#modal').open){syncRefreshPending=false;loadCloud({quiet:true});}}
function receiveSyncStatus(status){
  const previous=syncState;syncState=status;
  const codes=[status.blockedReason,typeof status.error==='string'?status.error:status.error?.code,status.code,...(Array.isArray(status.conflicts)?status.conflicts.map(item=>item.code):[])];
  if(account&&profileData&&codes.some(code=>['auth_required','access_denied','binding_changed'].includes(code))){wipePrivateState();cloudPhase='denied';cloudMessage='Seu acesso mudou ou precisa ser confirmado novamente. Conecte-se à internet e entre novamente. As alterações pendentes deste aparelho foram preservadas.';render();return;}
  const next=status.scope;
  if(account&&profileData&&next&&(next.userId!==account.id||next.role!==profileData.role||(next.defaultGroupId??null)!==(profileData.defaultGroupId??null)||(next.publisherId??null)!==(profileData.publisherId??null)||(next.personalGroupId??null)!==(profileData.personalGroupId??null))){
    const sameUser=next.userId===account.id;wipePrivateState();cloudPhase=sameUser?'loading':'signed-out';cloudMessage=sameUser?'Seu acesso foi atualizado. Carregando os dados autorizados.':'A conta deste aparelho mudou. Entre novamente para continuar.';const epoch=authEpoch;render();
    if(sameUser)Promise.resolve().then(()=>{if(epoch===authEpoch&&!account&&!loading)loadCloud({discard:true});});return;
  }
  if(status.pending===0){syncRetryDelay=15000;syncRetryAt=0;}
  if((previous?.syncing&&!status.syncing)||(previous?.pending>0&&status.pending===0))syncRefreshPending=true;
  updateHeader();if(!account||!profileData)return;
  if(!dirty&&!saving&&!loading&&!adminBusy&&!$('#modal').open)render();
  safeSyncRefresh();
}
async function requestSync({manual=false}={}){
  if(!offline||!account||!profileData)return;if(syncRunning)return syncTask;
  if(navigator.onLine===false){if(manual)toast('Sem conexão. As alterações continuam salvas neste aparelho.',true);return;}
  const token=scope(),owner=account.id;syncRunning=true;
  try{syncTask=offline.sync();await syncTask;if(token!==scope()||account?.id!==owner)return;syncRefreshPending=true;const status=syncStatus();if(status?.pending||status?.error||status?.needsRefresh){syncRetryAt=Date.now()+syncRetryDelay;syncRetryDelay=Math.min(60000,syncRetryDelay*2);}else{syncRetryDelay=15000;syncRetryAt=0;}if(manual){if(syncDialogOpen){closeModal(true);openSyncPanel();}else toast(status?.conflicts.length?'Há alterações que precisam de conferência.':status?.pending?'As alterações continuam salvas neste aparelho, aguardando sincronização.':status?.needsRefresh||status?.error?'A sincronização ainda precisa atualizar a cópia deste aparelho. Seus dados foram preservados.':'Sincronização concluída.');}}
  catch(error){if(token!==scope()||account?.id!==owner)return;syncRetryAt=Date.now()+syncRetryDelay;syncRetryDelay=Math.min(60000,syncRetryDelay*2);if(manual)toast(readableError(error),true);}
  finally{syncRunning=false;syncTask=null;if(token===scope()&&account?.id===owner){updateHeader();safeSyncRefresh();}}
}
async function reloadFromCloud(){
  if(!offline)return loadCloud();if(saving||loading||adminBusy)return;
  if((dirty||failedCandidate)&&!confirm('Recarregar os dados confirmados e descartar o formulário ainda não salvo? As alterações já salvas na fila deste aparelho serão preservadas.'))return;
  const token=scope();closeModal(true);await requestSync();if(token===scope())await loadCloud({discard:true});
}
function ensureSyncRetry(){if(!offline||syncRetry!==null)return;syncRetry=setInterval(()=>{const status=syncStatus();if(document.visibilityState==='visible'&&account&&profileData&&(status?.pending||status?.needsRefresh)&&!status.conflicts.length&&!status.blocked&&!syncRunning&&Date.now()>=syncRetryAt)requestSync();},15000);}
function openSyncPanel(){
  requireAccess();if(!offline)throw Error('A sincronização deste aparelho não está disponível.');
  if(dirty&&!confirm('Descartar o formulário ainda não salvo para abrir a sincronização? As alterações já salvas neste aparelho serão preservadas.'))return;
  const status=syncStatus(),conflicts=status.conflicts,items=conflicts.map(item=>'<li><strong>Alteração em conflito</strong><p>'+E(item.message||'A versão na nuvem mudou. Guarde uma cópia privada antes de descartar e refazer a alteração.')+'</p></li>').join('');
  syncDialogOpen=true;modal('Sincronização','<div class="sync-summary"><strong>'+E(syncLabel(status))+'</strong><p>'+status.pending+' '+(status.pending===1?'alteração pendente':'alterações pendentes')+' neste aparelho.</p></div>'+(!status.online?note('Sem conexão. Continue trabalhando com os dados já carregados. As alterações salvas ficam neste aparelho até a conexão voltar.'):'')+(conflicts.length||status.blocked?note('A nuvem não foi sobrescrita. Baixe uma cópia privada das alterações e confira antes de descartar os dados pendentes deste aparelho. Depois, você poderá refazer a alteração com a versão atual.','warn'):'')+(status.error?note('A sincronização ainda não terminou. As alterações locais foram preservadas.','warn'):'')+(items?'<ul class="sync-conflicts">'+items+'</ul>':'')+'<div class="stack spaced"><button type="button" class="btn primary full" data-action="sync-now" '+(!status.online||status.syncing||conflicts.length||status.blocked?'disabled':'')+'>'+icon('clock')+'Sincronizar agora</button><button type="button" class="btn soft full" data-action="sync-export" '+(!status.pending?'disabled':'')+'>'+icon('down')+'Baixar cópia privada das pendências</button><button type="button" class="btn danger full" data-action="sync-discard" '+(!status.pending?'disabled':'')+'>'+icon('trash')+'Descartar todas as alterações pendentes</button></div><p class="help">Sair apaga as cópias já sincronizadas deste aparelho. A saída fica bloqueada enquanto houver alterações pendentes. Fechar o aplicativo preserva os dados salvos.</p>');
}
async function exportSyncCopy(){requireAccess();if(!offline)throw Error('A sincronização não está disponível.');const token=scope(),owner=account.id,copy=await offline.exportPending();if(token!==scope()||account?.id!==owner)return;download(JSON.stringify(copy,null,2),'em-dia-pendencias-privadas-'+today()+'.json','application/json');toast('Cópia privada baixada. Guarde-a fora de pastas públicas.');}
async function discardSyncPending(){
  requireAccess();if(!offline||saving||adminBusy)return;
  if(!confirm('Descartar TODAS as alterações pendentes deste aparelho? Baixe a cópia privada antes. A versão confirmada na nuvem será preservada; as alterações descartadas precisarão ser refeitas.'))return;
  const token=scope(),owner=account.id;adminBusy=true;toggleBusy();
  try{await offline.discardPending();if(token!==scope()||account?.id!==owner)return;closeModal(true);failedCandidate=null;blocked=false;}
  finally{if(token===scope()){adminBusy=false;toggleBusy();}}
  if(token===scope()){await loadCloud({discard:true});toast('Pendências descartadas. A versão confirmada foi recarregada.');}
}
async function initializeCloud(){
  try{const config=window.EMDIA_CLOUD_CONFIG;if(!config||!window.supabase||!window.EmDiaCloud)throw Error('Configuração de acesso indisponível.');
    if(!window.EmDiaAccess)throw Error('Atualize o aplicativo para preparar o acesso.');
    accessApi=window.EmDiaAccess.create({localStorage:window.localStorage,sessionStorage:window.sessionStorage});
    const client=window.supabase.createClient(config.url,config.publishableKey,{auth:{storageKey:'em-dia-auth-v1',storage:accessApi.storage,flowType:'implicit',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}),raw=window.EmDiaCloud.create({client,redirectTo:config.redirectTo||'https://notas-maraba.github.io/em-dia-relatorios/'});
    accountApi=window.EmDiaAccount?window.EmDiaAccount.create({client,indexedDB:window.indexedDB,identity:offlineIdentity,online:()=>navigator.onLine!==false,now:()=>Date.now(),authUrl:config.url.replace(/\/$/,'')+'/auth/v1',publishableKey:config.publishableKey}):null;
    offline=window.EmDiaOffline?window.EmDiaOffline.create({cloud:raw,core:C,indexedDB:window.indexedDB,identity:offlineIdentity,online:()=>navigator.onLine!==false,now:()=>Date.now()}):null;cloud=offline||raw;
    cloud.subscribeAuth((event,session)=>{if(event==='SIGNED_OUT'){loginEmailDraft=null;loginChoices=null;wipePrivateState();cloudPhase='signed-out';render();return;}if(account&&session?.user?.id&&session.user.id!==account.id){wipePrivateState();cloudPhase='loading';render();Promise.resolve().then(()=>loadCloud());return;}if(event==='SIGNED_IN'&&!profileData&&!loading&&!loginBusy)Promise.resolve().then(()=>loadCloud());});
    if(offline){await offline.ready();syncState=offline.getSyncStatus();offline.subscribeSync(receiveSyncStatus);ensureSyncRetry();}
    await loadCloud();if(offline)requestSync();
  }catch(error){cloudPhase='error';cloudMessage=error?.code==='offline_unavailable'?readableError(error):'O acesso aos dados deste aparelho está indisponível. Conecte-se à internet e tente novamente.';render();}
}
function nav(){
const tabs=[];
if(selectedGroup&&state){
  if(personalView())tabs.push(['my-card','Meu cartão','list'],['send','Enviar','send'],['reports','Meus relatórios','report']);
  else tabs.push(['checklist','Checklist','list'],['people','Publicadores','users'],['reviews','Revisões'+(pendingRevisions.length?' ('+pendingRevisions.length+')':''),'check'],['reports','Relatórios','report'],['data','Dados','data']);
}
if(profileData?.role==='admin'&&!personalView())tabs.push(['users','Usuários','users']);
for(const target of ['desktop-nav','mobile-nav'])$('#'+target).innerHTML=tabs.map(([id,t,ic])=>'<button type="button" data-action="'+(id==='send'?'own-send':'tab')+'" data-id="'+id+'" class="'+(target==='desktop-nav'?'nav-btn ':'')+(id==='send'?'publisher-send ':'')+((ui.tab===id||ui.tab==='annual-progress'&&id==='my-card')?'active':'')+'" '+(ui.tab===id?'aria-current="page"':'')+'>'+icon(ic)+'<span>'+E(t)+'</span></button>').join('');
}
function groupContext(){
const switcher=isManager()?'<section class="personal-mode-switch" aria-label="Área de uso">'+btn('Administração','management-open','',personalView()?'ghost small':'soft small','users')+btn('Meu cartão','personal-open','',personalView()?'soft small':'ghost small','list')+'</section>':'';
if(personalView())return switcher+(selectedGroup?'<section class="group-context"><strong>'+E(selectedGroup.name)+'</strong>'+badge('Meu cartão')+'</section>':'');
if(profileData.role==='admin')return switcher+'<section class="group-context group-context-admin"><div class="field grow"><label for="group-selector">Grupo em consulta</label><select id="group-selector" aria-label="Grupo em consulta"><option value="" '+(!selectedGroup?'selected':'')+' disabled>Escolha um grupo</option>'+groupList.map(g=>'<option value="'+E(g.id)+'" '+(selectedGroup?.id===g.id?'selected':'')+'>'+E(g.name)+'</option>').join('')+'</select></div>'+btn('Gerenciar grupos','show-groups','','ghost small','users')+'</section>';
return switcher+(selectedGroup?'<section class="group-context"><strong>'+E(selectedGroup.name)+'</strong>'+badge(ACCESS_ROLES[profileData.role])+'</section>':'');
}
async function switchPersonalView(enabled){
  requireAccess();if(!isManager())throw Error('Esta opção é para responsáveis.');
  if(saving||loading||adminBusy)throw Error('Aguarde a operação em andamento.');if(personalMode===enabled)return;
  if((dirty||failedCandidate)&&!confirm('Trocar de área e descartar as alterações ainda não salvas desta tela? As alterações já salvas neste aparelho serão preservadas.'))return;
  if(!personalMode&&selectedGroup)managementGroupId=selectedGroup.id;
  clearGroup();personalMode=enabled;cloudPhase='loading';render();await loadCloud({discard:true});window.scrollTo({top:0,behavior:'instant'});
}

function initialGroupPage(){
if(cloudPhase==='loading'&&!blocked)return '<section class="section-card"><p class="notice" role="status">Carregando os dados do seu grupo…</p></section>';
const title=blocked?'Não foi possível abrir seus dados':personalView()?'Cartão ainda não vinculado':profileData.role==='admin'?'Defina seu grupo inicial':'Grupo ainda não definido';
return '<section class="section-card"><h1>'+title+'</h1><p class="spaced">'+E(personalView()&&!blocked?(isManager()?'O administrador precisa vincular esta conta ao seu cartão em Administração → Usuários → Cartão pessoal. Seu perfil de responsável será mantido.':'Peça ao responsável para vincular seu acesso ao seu cartão.'):cloudMessage||'Peça ao administrador para conferir o vínculo da sua conta.')+'</p><div class="stack spaced">'+btn('Tentar carregar novamente','cloud-reload','','primary full','clock')+(personalView()&&isManager()?btn('Voltar à administração','management-open','','soft full','users'):profileData.isAdmin?btn('Gerenciar usuários','tab','users','soft full','users'):'')+'</div></section>';
}
function groupsPage(){requireAdmin();return '<div class="page-head"><div><div class="eyebrow muted">ADMINISTRAÇÃO</div><h1 style="margin-top:7px">Grupos</h1><p>Crie grupos e consulte seus cadastros e relatórios.</p></div>'+btn('Novo grupo','group-new','','primary','plus')+'</div><div class="groups-grid">'+(groupList.length?groupList.map(g=>'<section class="group-card section-card"><div class="group-card-icon">'+icon('users')+'</div><h2>'+E(g.name)+'</h2><p>Publicadores, entregas, pendências e relatórios deste grupo.</p>'+(selectedGroup?.id===g.id?badge('Grupo selecionado','success'):'')+btn('Abrir grupo','group-open',g.id,'primary full','right')+'</section>').join(''):'<div class="empty">'+icon('users')+'<h3>Nenhum grupo cadastrado</h3><p>Crie um grupo e vincule o responsável em Usuários.</p></div>')+'</div>';}
async function loadUsers(){
requireAdmin();if(usersLoading||adminBusy||dirty||$('#modal').open)return;const token=scope(),ticket=++usersEpoch;usersLoading=true;usersError='';render();
try{const [result,bindings]=await Promise.all([cloud.listUsers(),cloud.listPersonalBindings?cloud.listPersonalBindings():Promise.resolve([])]);if(token!==scope()||ticket!==usersEpoch||!profileData?.isAdmin||personalView())return;usersList=result.users||[];personalBindings=bindings||[];}
catch(error){if(token!==scope()||ticket!==usersEpoch)return;if(closeDenied(error))return;usersError='Não foi possível carregar os usuários. Tente atualizar a lista.';}
finally{if(token===scope()&&ticket===usersEpoch){usersLoading=false;if(ui.tab==='users'&&!dirty&&!$('#modal').open)render();}}
}
function usersPage(){requireAdmin();return '<div class="page-head"><div><div class="eyebrow muted">ADMINISTRAÇÃO</div><h1 style="margin-top:7px">Usuários</h1><p>Defina o perfil e o grupo inicial de cada responsável.</p></div>'+btn('Novo usuário','user-new','','primary','plus')+'</div><div class="row wrap spaced">'+btn('Atualizar lista','users-refresh','','','clock')+'</div>'+(usersError?note(E(usersError),'danger'):'')+(usersLoading?'<p class="notice" role="status">Carregando usuários…</p>':'')+'<div class="users-list spaced">'+(!usersLoading&&!usersList.length?'<div class="empty"><h3>Nenhum usuário nesta lista</h3><p>Atualize a lista ou cadastre um acesso.</p></div>':usersList.map(user=>'<section class="section-card user-card"><div class="grow"><h2>'+E(user.email||'Conta cadastrada')+'</h2><p>'+E(user.groupName||'Sem grupo vinculado')+'</p>'+badge(ACCESS_ROLES[user.role]||'Vínculo pendente',user.role==='admin'?'success':'')+'</div>'+'<div class="stack">'+btn('Alterar perfil e grupo','user-assign',user.id,'soft','edit')+(['admin','superintendent'].includes(user.role)?btn('Cartão pessoal','personal-binding',user.id,'ghost','list'):'')+'</div></section>').join(''))+'</div>'+note('Vincule o Cartão pessoal dos responsáveis para que usem suas próprias horas e relatórios sem mudar o perfil. O administrador consulta todos os grupos. O superintendente administra somente seu grupo. Crie o acesso de publicador em Publicadores → Editar → Acesso do publicador, vinculado ao cartão existente.');}
function groupFields(user){const mode=groupList.length?'existing':'new';return '<div class="field"><label for="user-group-mode">Grupo inicial</label><select id="user-group-mode" name="groupMode"><option value="existing" '+(mode==='existing'?'selected':'')+' '+(!groupList.length?'disabled':'')+'>Vincular a um grupo existente</option><option value="new" '+(mode==='new'?'selected':'')+'>Criar um novo grupo</option></select></div><div class="field" id="user-existing-wrap" '+(mode!=='existing'?'hidden':'')+'><label for="user-group">Escolha o grupo</label><select id="user-group" name="groupId" '+(mode==='existing'?'required':'')+'>'+groupList.map(g=>'<option value="'+E(g.id)+'" '+(user?.groupId===g.id?'selected':'')+'>'+E(g.name)+'</option>').join('')+'</select></div><div class="field" id="user-new-wrap" '+(mode!=='new'?'hidden':'')+'><label for="user-new-group">Nome do novo grupo</label><input id="user-new-group" name="newGroupName" maxlength="80" '+(mode==='new'?'required':'')+' placeholder="Nome do grupo"></div>';}
async function openPersonalBinding(userId){
  requireAdmin();if(personalView())throw Error('Abra Administração para vincular cartões.');if(!cloud.bindPersonalCard||!cloud.listPersonalBindings)throw Error('Atualize o aplicativo para vincular cartões pessoais.');
  const user=usersList.find(x=>x.id===userId);if(!user||!['admin','superintendent'].includes(user.role))throw Error('Atualize a lista e escolha um responsável.');
  if(dirty&&!confirm('Descartar as alterações não salvas para vincular o cartão?'))return;
  const old=personalBindings.find(x=>x.userId===userId)||null,groupId=old?.groupId||user.groupId||selectedGroup?.id||'';
  const dialog={userId,expectedGroupId:old?.groupId||null,expectedPersonId:old?.personId||null,groupId:null,people:[],loading:false,token:scope(),ticket:0};
  modal('Cartão pessoal do responsável','<p class="note-box">'+E(user.email||'Conta cadastrada')+'</p>'+note('Escolha o cartão que pertence a esta pessoa. O perfil de responsável e o grupo da administração serão mantidos. Horas, cronômetro e relatórios pessoais usam somente o cartão vinculado.')+'<div class="stack spaced"><div class="field"><label for="personal-binding-group">Grupo do cartão pessoal</label><select id="personal-binding-group" name="groupId" required><option value="" disabled '+(!groupId?'selected':'')+'>Escolha o grupo</option>'+groupList.map(g=>'<option value="'+E(g.id)+'" '+(groupId===g.id?'selected':'')+'>'+E(g.name)+'</option>').join('')+'</select></div><div class="field"><label for="personal-binding-person">Cartão desta pessoa</label><select id="personal-binding-person" name="personId" required disabled><option value="">Carregando cartões…</option></select></div><p id="personal-binding-status" class="help" role="status"></p></div>'+(old?btn('Remover vínculo pessoal','personal-binding-remove','','danger full spaced','trash'):''),async fd=>{
    requireAdmin();if(personalBindingDialog!==dialog||dialog.token!==scope())throw Error('Abra o vínculo novamente.');
    const chosenGroup=String(fd.get('groupId')||''),personId=String(fd.get('personId')||'');
    if(dialog.loading||chosenGroup!==dialog.groupId||!dialog.people.some(p=>p.id===personId))throw Error('Escolha um cartão válido do grupo carregado.');
    await savePersonalBinding(dialog,{groupId:chosenGroup,personId});
  },'Vincular cartão pessoal');personalBindingDialog=dialog;if(groupId)await loadPersonalBindingPeople(groupId);else $('#modal-submit').disabled=true;
}
async function loadPersonalBindingPeople(groupId){
  requireAdmin();const dialog=personalBindingDialog;if(!dialog)return;const ticket=++dialog.ticket;dialog.groupId=null;dialog.people=[];dialog.loading=true;
  const current=()=>personalBindingDialog===dialog&&dialog.token===scope()&&ticket===dialog.ticket;
  $('#personal-binding-person').disabled=true;$('#personal-binding-person').innerHTML='<option value="">Carregando cartões…</option>';$('#modal-submit').disabled=true;$('#personal-binding-status').textContent='Carregando os cartões deste grupo…';
  try{if(!groupList.some(g=>g.id===groupId))throw Error('Escolha um grupo disponível.');const row=await cloud.read(groupId);if(!current())return;const incoming=row?C.clone(row.state):C.emptyState();C.validate(incoming);
    dialog.groupId=groupId;dialog.people=incoming.people.map(p=>({id:p.id,name:p.name}));
    $('#personal-binding-person').innerHTML='<option value="" selected disabled>Escolha o cartão desta pessoa</option>'+dialog.people.map(p=>'<option value="'+E(p.id)+'" '+(dialog.expectedGroupId===groupId&&dialog.expectedPersonId===p.id?'selected':'')+'>'+E(p.name)+'</option>').join('');
    $('#personal-binding-person').disabled=!dialog.people.length;$('#modal-submit').disabled=!dialog.people.length;$('#personal-binding-status').textContent=dialog.people.length?'O cartão não será criado nem alterado por este vínculo.':'Este grupo ainda não tem publicadores cadastrados.';
  }catch(error){if(!current())return;if(closeDenied(error))return;$('#personal-binding-status').textContent='Não foi possível carregar os cartões. Escolha o grupo novamente.';throw error;}
  finally{if(current())dialog.loading=false;}
}
async function savePersonalBinding(dialog,value){
  requireAdmin();if(!isOnline())throw Error('Conecte-se para alterar vínculos.');const owner=account.id,token=scope();adminBusy=true;toggleBusy();
  try{await cloud.bindPersonalCard({userId:dialog.userId,...value,expectedGroupId:dialog.expectedGroupId,expectedPersonId:dialog.expectedPersonId});if(token!==scope()||owner!==account?.id)return;closeModal(true);personalBindings=[];toast('Vínculo pessoal atualizado. O perfil de responsável foi mantido.');}
  catch(error){if(token!==scope())return;if(closeDenied(error))return;throw error;}
  finally{if(token===scope()){adminBusy=false;toggleBusy();}}
  if(token!==scope())return;if(dialog.userId===owner){await loadCloud({discard:true});if(profileData?.isAdmin&&!personalView()){ui.tab='users';render();}}await loadUsers();
}
async function removePersonalBinding(){
  requireAdmin();const dialog=personalBindingDialog;if(!dialog||!dialog.expectedPersonId)throw Error('Abra novamente o vínculo pessoal.');
  if(!confirm('Remover somente o vínculo pessoal desta conta? O cartão, as horas e os relatórios serão preservados.'))return;
  await savePersonalBinding(dialog,{groupId:null,personId:null});
}
function userForm(id){
requireAdmin();const user=id?usersList.find(x=>x.id===id):null;if(id&&!user)throw Error('Atualize a lista de usuários antes de continuar.');
const initialRole=user?.role==='publisher'?'':user?.role||'superintendent';
const roles='<div class="field"><label for="user-role">Perfil de acesso</label><select id="user-role" name="role" required>'+(user?.role==='publisher'?'<option value="" selected disabled>Escolha o novo perfil de responsável</option>':'')+['superintendent','admin'].map(role=>'<option value="'+role+'" '+(initialRole===role?'selected':'')+'>'+ACCESS_ROLES[role]+'</option>').join('')+'</select><p class="help">Administrador: todos os grupos e usuários. Superintendente: somente o grupo vinculado.</p></div>';
modal(user?'Alterar perfil e grupo':'Novo usuário',(user?'<p class="note-box">'+E(user.email||'Conta cadastrada')+'</p>':'<div class="field"><label for="user-email">E-mail do usuário</label><input id="user-email" name="email" type="email" autocomplete="off" maxlength="254" required></div><div class="field"><label for="user-password">Senha inicial</label><input id="user-password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><p class="help">Use pelo menos 12 caracteres. Entregue a senha por um meio privado.</p></div>')+(user?.role==='publisher'?note('Este acesso é de publicador. Para levá-lo a outro grupo com seu histórico, use Transferir cartão no cadastro. Aqui você pode transformá-lo em responsável; o cartão e o histórico serão preservados.','warn'):'')+(initialRole==='admin'?note('Este é o grupo que abre ao entrar. O administrador pode consultar os demais grupos.'):'' )+roles+groupFields(user),async fd=>{
requireAdmin();let password=String(fd.get('password')||'');const passwordInput=$('#user-password');if(passwordInput)passwordInput.value='';fd.delete?.('password');const role=String(fd.get('role')||(user?.role==='publisher'?'':initialRole)),mode=fd.get('groupMode'),name=String(fd.get('newGroupName')||'').trim(),groupId=String(fd.get('groupId')||''),email=String(fd.get('email')||'').trim();
if(!['admin','superintendent'].includes(role)){password='';throw Error(user?.role==='publisher'?'Transfira o cartão para manter o perfil de publicador, ou escolha um novo perfil de responsável.':'Escolha um perfil de responsável.');}
if(mode==='existing'&&!groupList.some(g=>g.id===groupId)){password='';throw Error('Escolha um grupo disponível.');}if(mode!=='existing'&&mode!=='new'){password='';throw Error('Escolha como vincular o grupo.');}if(mode==='new'&&(!name||name.length>80)){password='';throw Error('Informe o nome do novo grupo com até 80 caracteres.');}if(!user&&(password.length<12||password.length>128)){password='';throw Error('Use pelo menos 12 caracteres e no máximo 128.');}if(!user&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){password='';throw Error('Informe um e-mail válido.');}
const selection=mode==='existing'?{groupId}:{newGroupName:name},token=scope();adminBusy=true;toggleBusy();let payload,partialNotice='',ownRoleChanged=false;
try{payload=user?{userId:user.id,role,...selection}:{email,password,role,...selection};const result=await(user?cloud.assignUser(payload):cloud.createUser(payload));if(token!==scope())return;if(result?.code==='account_created_needs_assignment'||result?.code==='account_exists_needs_assignment'||result?.partial){const partial=Error('Vínculo pendente.');partial.code='account_created_needs_assignment';throw partial;}
if(user?.id===account.id){ownRoleChanged=profileData.role!==role;profileData={...profileData,role,isAdmin:role==='admin',defaultGroupId:result?.group?.id||groupId||profileData.defaultGroupId};}
closeModal(true);usersList=[];usersError='';ui.tab='users';toast(user?'Perfil e grupo do usuário atualizados.':'Usuário cadastrado e vinculado ao grupo.');}
catch(error){if(token!==scope())return;if(closeDenied(error))return;const partial=['account_created_needs_assignment','account_exists_needs_assignment'].includes(error?.code);if(partial){partialNotice='A conta pode ter sido criada, mas o vínculo não foi confirmado. Confira a lista atualizada e use “Alterar perfil e grupo” para concluir o vínculo, sem cadastrar a conta novamente.';closeModal(true);ui.tab='users';usersList=[];}else throw Error(error?.message||'Não foi possível confirmar o cadastro. Atualize a lista antes de tentar novamente.');}
finally{password='';if(payload&&'password'in payload)payload.password='';if(passwordInput)passwordInput.value='';if(token===scope()){adminBusy=false;toggleBusy();}}
if(token!==scope())return;if(ownRoleChanged){clearGroup();groupList=[];cloudPhase='loading';render();await loadCloud({discard:true});return;}
groupList=await cloud.groups();if(token!==scope())return;render();await loadUsers();if(token===scope()&&partialNotice){usersError=partialNotice+(usersError?' '+usersError:'');render();}
},user?'Salvar perfil e vínculo':'Cadastrar usuário');
}
function newGroupForm(){requireAdmin();modal('Novo grupo','<div class="field"><label for="new-group-name">Nome do grupo</label><input id="new-group-name" name="name" maxlength="80" required autocomplete="off"></div>',async fd=>{const name=String(fd.get('name')||'').trim();if(!name||name.length>80)throw Error('Informe um nome de grupo com até 80 caracteres.');const token=scope();adminBusy=true;toggleBusy();let created;
try{created=await cloud.createGroup(name);if(token!==scope())return;groupList=await cloud.groups();if(token!==scope())return;closeModal(true);toast('Grupo criado.');}
catch(error){if(token!==scope())return;if(closeDenied(error))return;throw error;}
finally{if(token===scope()){adminBusy=false;toggleBusy();}}
if(token===scope()){render();if(created?.id)await selectGroup(created.id);}
},'Criar grupo');}
function monthPicker(){return `<div class="month-picker"><button class="icon-btn" data-action="prev-month" aria-label="Mês anterior">${icon('left')}</button><label class="month-center"><span>${E(C.MONTHS[Number(ui.month.slice(5))-1])} ${ui.month.slice(0,4)}</span><input aria-label="Mês do relatório" id="active-month" type="month" min="1900-01" max="2199-12" value="${ui.month}"></label><button class="icon-btn" data-action="next-month" aria-label="Próximo mês">${icon('right')}</button></div>`;}
function render(){
document.body.classList.toggle('cloud-locked',!account||!profileData);updateHeader();
if(!account||!profileData){$('#desktop-nav').innerHTML='';$('#mobile-nav').innerHTML='';$('#app').innerHTML=loginPage();return;}
nav();let html=groupContext()+syncNotice();
if(personalView()){
  if(!state||!selectedGroup)html+=initialGroupPage();
  else{
    if(blocked)html+=note(E(cloudMessage||'Recarregue seu cartão antes de enviar novamente.'),'danger')+'<div class="cloud-recovery">'+btn('Recarregar meu cartão','cloud-reload','','primary full','clock')+'</div>';
    html+=ui.tab==='reports'?reportsPage():ui.tab==='annual-progress'?ownAnnualPage():ownCardPage();
  }
}else if(ui.tab==='groups'&&profileData.role==='admin')html+=groupsPage();
else if(ui.tab==='users'&&profileData.role==='admin')html+=usersPage();
else if(!state||!selectedGroup)html+=initialGroupPage();
else{
  if(blocked)html+=note(E(cloudMessage||'Recarregue a nuvem antes de continuar.'),'danger')+'<div class="row wrap cloud-recovery">'+btn(failedCandidate?'Baixar alteração não confirmada':'Baixar cópia dos dados exibidos','recovery-copy','','soft','down')+btn('Recarregar da nuvem','cloud-reload','','primary')+'</div>';
  html+=ui.tab==='checklist'?(state.people.length?checklist():welcome()):ui.tab==='people'?peoplePage():ui.tab==='reviews'?revisionsPage():ui.tab==='reports'?reportsPage():dataPage();
}
$('#app').innerHTML=html;syncTimerTick();if(saving||adminBusy)toggleBusy();
}
function ownPerson(){requireData();if(!personalView()||selectedGroup.id!==personalGroupId(profileData)||state.people.length!==1||state.people[0].id!==profileData.publisherId)throw Error('Seu cartão não está disponível. Recarregue seu acesso.');return state.people[0];}
function activityFields(report){
if(!report)return '<p class="small muted">Sem relatório aprovado neste mês.</p>';
const participation=C.participation(report);
return '<dl class="activity-details"><div><dt>Condição no mês</dt><dd>'+E(C.KINDS[report.kind]||'Não informado')+'</dd></div><div><dt>Participação</dt><dd>'+E(participation===null?'Não informado':participation?'Sim':'Não')+'</dd></div><div><dt>Horas</dt><dd>'+E(report.kind==='publisher'?'—':C.number(report.hours))+'</dd></div><div><dt>Estudos bíblicos</dt><dd>'+E(C.number(report.studies))+'</dd></div></dl>';
}
function ownMonthPicker(){
const currentMonth=serviceToday().slice(0,7);return '<div class="month-picker"><button class="icon-btn" data-action="prev-month" aria-label="Mês anterior">'+icon('left')+'</button><label class="month-center"><span>'+E(C.MONTHS[Number(ui.month.slice(5))-1])+' '+E(ui.month.slice(0,4))+'</span><input aria-label="Mês das minhas atividades" id="active-month" type="month" min="1900-01" max="'+currentMonth+'" value="'+E(ui.month)+'"></label><button class="icon-btn" data-action="next-month" aria-label="Próximo mês" '+(ui.month>=currentMonth?'disabled':'')+'>'+icon('right')+'</button></div>';
}
function serviceToday(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(key=>parts.find(p=>p.type===key).value).join('-');}
function ownKind(month=ui.month){const p=ownPerson(),r=C.getReport(state,p.id,month);return p.monthConditions&&Object.hasOwn(p.monthConditions,month)?p.monthConditions[month]:r?.received?r.kind:C.roleAt(p,month);}
function declaredConditionNotice(p,month=ui.month,report=C.getReport(state,p.id,month)){
  const kind=p.monthConditions?.[month];return kind&&report?.received&&kind!==report.kind?'<div class="reminder-note declared-condition-note">Condição informada no mês: <strong>'+E(C.KINDS[kind])+'</strong>. O relatório recebido continua como '+E(C.KINDS[report.kind])+' até uma correção ser aceita.</div>':'';
}
function ownConditionPanel(){
  const p=ownPerson(),month=ui.month,kind=ownKind(),available=month<=serviceToday().slice(0,7)&&(C.inPeriod(p,month)||!!C.getReport(state,p.id,month));
  return '<section class="section-card own-condition"><div class="section-title"><div><span class="small muted">Minha condição neste mês</span><h2>'+E(C.KINDS[kind])+'</h2></div><button type="button" class="btn ghost small" data-action="own-condition" '+(!available||blocked?'disabled':'')+'>'+icon('edit')+'Alterar</button></div>'+(!available?'<p class="help">Escolha um mês dentro do acompanhamento do seu cartão para informar a condição.</p>':'')+declaredConditionNotice(p)+'</section>';
}
function ownConditionForm(){
  const p=ownPerson(),month=ui.month;if(!C.validMonth(month)||month>serviceToday().slice(0,7)||!C.inPeriod(p,month)&&!C.getReport(state,p.id,month))throw Error('Escolha um mês acompanhado pelo seu cartão.');
  if(blocked||saving||loading||adminBusy)throw Error('Atualize seu cartão antes de alterar a condição.');if(!cloud.saveOwnCondition)throw Error('Atualize o aplicativo para informar sua condição no mês.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para informar sua condição neste mês?'))return;
  const token=scope(),owner=account.id,groupId=selectedGroup.id,personId=p.id,expectedRevision=cloudRevision,kind=ownKind(month);
  const choices=['publisher','regular','auxiliary'].map(value=>'<label><input type="radio" name="kind" value="'+value+'" '+(kind===value?'checked':'')+' required>'+E(C.KINDS[value])+'</label>').join('');
  modal('Minha condição no mês','<p class="small muted">Esta escolha vale somente para <strong>'+E(C.monthLabel(month))+'</strong> e aparecerá para o responsável pelo grupo.</p><div class="choice spaced" role="radiogroup" aria-label="Condição neste mês">'+choices+'</div>'+note('Pioneiro regular ou auxiliar libera o diário e o cronômetro neste mês. Os lançamentos já salvos e o tempo do cronômetro são preservados ao trocar a condição.')+(C.getReport(state,p.id,month)?.received?note('O relatório recebido permanece como está. Use o aviãozinho Enviar para reenviar a condição e o total corrigidos; o superintendente decide se aceita a alteração.','warn'):''),async fd=>{
    ownPerson();if(token!==scope()||account?.id!==owner||ui.month!==month||selectedGroup.id!==groupId)throw Error('O cartão ou mês mudou. Abra a opção novamente.');
    const kind=String(fd.get('kind')||'');if(!Object.hasOwn(C.KINDS,kind))throw Error('Escolha sua condição neste mês.');let result;saving=true;toggleBusy();
    try{result=await cloud.saveOwnCondition({month,kind,expectedRevision});if(token!==scope()||account?.id!==owner)return;
      if(!result||result.groupId!==groupId||result.personId!==personId||result.month!==month||result.kind!==kind||!Number.isSafeInteger(result.revision)||result.revision<expectedRevision||typeof result.unchanged!=='boolean')throw Error('A condição retornada não corresponde ao seu cartão.');
      clearHours();clearTimer();clearAnnual();closeModal(true);
    }catch(error){if(token!==scope()||account?.id!==owner)return;if(closeDenied(error))return;dirty=true;blocked=true;cloudMessage='Não foi possível confirmar sua condição. Atualize o cartão antes de tentar novamente; os lançamentos salvos foram preservados.';render();throw Error(cloudMessage);}
    finally{if(token===scope()){saving=false;toggleBusy();}}
    if(token===scope()){await loadCloud({discard:true});if(token===scope())toast(queuedMessage(result,'Condição do mês atualizada.','Condição salva neste aparelho. O responsável verá a alteração após a sincronização.'));}
  },'Salvar condição',p.name+' · '+C.monthLabel(month));
}
function validDay(value){return typeof value==='string'&&/^(19|20|21)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;}
function duration(minutes){return Math.floor(minutes/60)+'h'+String(minutes%60).padStart(2,'0');}
function checkedOwnHours(bundle,month){
  const p=ownPerson(),limits=C.DIARY_LIMITS;
  if(!bundle||bundle.groupId!==selectedGroup.id||bundle.personId!==p.id||bundle.month!==month||bundle.kind!==ownKind(month)||
    !['publisher','regular','auxiliary'].includes(bundle.kind)||!validDay(bundle.today)||typeof bundle.closed!=='boolean'||bundle.closed!==(month<bundle.today.slice(0,7))||
    !Number.isSafeInteger(bundle.version)||bundle.version<0||!bundle.entries||typeof bundle.entries!=='object'||Array.isArray(bundle.entries)||
    Object.entries(bundle.entries).some(([date,minutes])=>!validDay(date)||date.slice(0,7)!==month||date>bundle.today||!Number.isSafeInteger(minutes)||minutes<0||minutes>limits.maxMinutes)||
    !Number.isSafeInteger(bundle.totalMinutes)||bundle.totalMinutes<0||bundle.totalMinutes>limits.maxMinutes||bundle.totalMinutes!==Object.values(bundle.entries).reduce((total,minutes)=>total+minutes,0)||
    !Array.isArray(bundle.launches)||bundle.launches.length>1000)throw Error('O diário retornado não corresponde ao seu cartão e mês. Recarregue seus dados.');
  const ids=new Set(),totals=Object.create(null),launches=bundle.launches.map(launch=>{
    if(!launch||typeof launch!=='object'||Array.isArray(launch)||!validLaunchId(launch.id)||ids.has(launch.id.toLowerCase())||
      !validDay(launch.date)||launch.date.slice(0,7)!==month||launch.date>bundle.today||
      !Number.isSafeInteger(launch.minutes)||launch.minutes<0||launch.minutes>limits.maxMinutes||
      (launch.note!==undefined&&(typeof launch.note!=='string'||launch.note.length>limits.maxNoteLength)))throw Error('O diário retornou lançamentos inválidos. Atualize seu cartão.');
    const id=launch.id.toLowerCase();ids.add(id);totals[launch.date]=(totals[launch.date]||0)+launch.minutes;
    return {id,date:launch.date,minutes:launch.minutes,note:launch.note||''};
  });
  if(Object.keys(totals).length!==Object.keys(bundle.entries).length||Object.entries(totals).some(([date,minutes])=>bundle.entries[date]!==minutes)||
    (bundle.version===0&&launches.length))throw Error('A soma dos lançamentos não corresponde ao diário. Atualize seu cartão.');
  return {groupId:bundle.groupId,personId:bundle.personId,month,kind:bundle.kind,entries:{...bundle.entries},launches,version:bundle.version,totalMinutes:bundle.totalMinutes,closed:bundle.closed,today:bundle.today,updatedAt:bundle.updatedAt||null};
}
function validLaunchId(value){return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
function newHoursLaunchId(){const id=window.crypto?.randomUUID?.();if(!validLaunchId(id))throw Error('Atualize o navegador para registrar horas com segurança.');return id.toLowerCase();}
function checkedOwnTimer(bundle){
  const p=ownPerson(),statuses=['idle','running','paused','stopped'];
  if(!bundle||bundle.groupId!==selectedGroup.id||bundle.personId!==p.id||!statuses.includes(bundle.status)||
    !Number.isSafeInteger(bundle.version)||bundle.version<0||!Number.isSafeInteger(bundle.elapsedMs)||bundle.elapsedMs<0||
    !Number.isSafeInteger(bundle.accumulatedMs)||bundle.accumulatedMs<0||!Number.isFinite(Date.parse(bundle.serverNow))||
    (bundle.status==='idle'?(bundle.timerId!==null||bundle.startDate!==null||bundle.elapsedMs!==0):
      (!validLaunchId(bundle.timerId)||!validDay(bundle.startDate))))throw Error('O cronômetro retornado não corresponde ao seu cartão. Atualize antes de continuar.');
  return {groupId:bundle.groupId,personId:bundle.personId,timerId:bundle.timerId?.toLowerCase()||null,status:bundle.status,version:bundle.version,startDate:bundle.startDate,
    startedAt:bundle.startedAt||null,anchorAt:bundle.anchorAt||null,stoppedAt:bundle.stoppedAt||null,accumulatedMs:bundle.accumulatedMs,elapsedMs:bundle.elapsedMs,serverNow:bundle.serverNow};
}
function timerDuration(milliseconds){const seconds=Math.floor(milliseconds/1000);return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(value=>String(value).padStart(2,'0')).join(':');}
function timerElapsed(){return ownTimer?C.timerElapsedMs({...ownTimer,receivedAt:timerReceivedAt},Date.now()):0;}
function paintTimer(){if(!personalView()||!state||!ownTimer)return;const clock=$('#own-timer-elapsed');if(clock)clock.textContent=timerDuration(timerElapsed());}
function syncTimerTick(){
  const running=personalView()&&state&&ownTimer?.status==='running'&&document.visibilityState!=='hidden';
  if(!running&&timerTick!==null){clearInterval(timerTick);timerTick=null;}
  if(running&&timerTick===null)timerTick=setInterval(paintTimer,1000);
  if(running)paintTimer();
}
function acceptOwnTimer(bundle){ownTimer=checkedOwnTimer(bundle);timerReceivedAt=Date.now();timerBlocked=false;timerError='';syncTimerTick();}
async function loadOwnTimer({quiet=false}={}){
  if(!personalView()||!state||!selectedGroup||saving||adminBusy)return;
  const token=scope(),ticket=++timerEpoch,personId=ownPerson().id,groupId=selectedGroup.id;
  timerLoading=true;if(!quiet&&!dirty&&!$('#modal').open)render();
  try{
    const result=await cloud.readOwnTimer();
    if(token!==scope()||ticket!==timerEpoch||!personalView()||profileData.publisherId!==personId||selectedGroup?.id!==groupId)return;
    acceptOwnTimer(result);
  }catch(error){
    if(token!==scope()||ticket!==timerEpoch)return;if(closeDenied(error))return;
    timerBlocked=true;timerError='Não foi possível confirmar o cronômetro. A contagem na nuvem pode continuar. Atualize antes de usar os controles.';
  }finally{if(token===scope()&&ticket===timerEpoch){timerLoading=false;if(!dirty&&!$('#modal').open)render();else paintTimer();}}
}
function canStartOwnTimer(){const p=ownPerson(),month=serviceToday().slice(0,7);return ui.month===month&&C.inPeriod(p,month)&&['regular','auxiliary'].includes(ownKind(month));}
function ownTimerPanel({standalone=false}={}){
  const active=ownTimer&&ownTimer.status!=='idle',canStart=canStartOwnTimer();if(!active&&!canStart&&!timerError)return '';
  const status=timerBlocked?'Status a confirmar':timerLoading?'Atualizando…':ownTimer?({idle:'Pronto para iniciar',running:'Em contagem',paused:'Pausado',stopped:'Aguardando lançamento'})[ownTimer.status]:'Carregando…';
  const disabled=timerLoading||timerBlocked||!ownTimer,button=(text,action,cls='soft')=>'<button type="button" class="btn '+cls+'" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
  let controls='';
  if(ownTimer?.status==='idle'&&canStart)controls=button('Iniciar','own-timer-start');
  else if(ownTimer?.status==='running')controls=button('Pausar','own-timer-pause')+button('Parar','own-timer-stop');
  else if(ownTimer?.status==='paused')controls=button('Continuar','own-timer-resume')+button('Parar','own-timer-stop');
  else if(ownTimer?.status==='stopped')controls=button('Conferir e lançar','own-timer-review','primary grow')+button('Descartar','own-timer-discard','ghost');
  return '<'+(standalone?'section':'div')+' class="'+(standalone?'section-card ':'')+'hours-timer"><div class="section-title"><h2>Cronômetro</h2>'+badge(status)+'</div><div class="hours-timer-clock"><strong id="own-timer-elapsed" aria-label="Tempo do cronômetro">'+E(timerDuration(timerElapsed()))+'</strong>'+(active?'<span>Iniciado em '+E(formatDate(ownTimer.startDate))+'</span>':'')+'</div>'+(timerError?note(E(timerError),'warn'):'')+'<div class="hours-timer-actions">'+controls+btn('Atualizar','own-timer-refresh','','ghost small','clock')+'</div><p class="help">'+(ownTimer?.status==='stopped'?'Confira o total e lance as horas no diário. O tempo permanece guardado até lançar ou descartar.':'Fechar o aplicativo não pausa nem apaga o cronômetro. Pause ou pare pelos botões.')+'</p></'+(standalone?'section':'div')+'>';
}
async function changeOwnTimer(action){
  ownPerson();if(timerLoading||timerBlocked||!ownTimer)throw Error('Atualize o cronômetro antes de continuar.');
  const required={start:'idle',pause:'running',resume:'paused',stop:ownTimer.status,discard:'stopped'};
  if(!Object.hasOwn(required,action)||ownTimer.status!==required[action]||(action==='stop'&&!['running','paused'].includes(ownTimer.status)))throw Error('Atualize o cronômetro para usar este controle.');
  if(action==='start'&&!canStartOwnTimer())throw Error('Inicie o cronômetro no mês atual de pioneiro regular ou auxiliar.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para usar o cronômetro?'))return;
  if(action==='discard'&&!confirm('Descartar o tempo parado sem lançar horas? Esta ação não poderá ser desfeita.'))return;
  closeModal(true);const token=scope(),ticket=++timerEpoch,timerId=action==='start'?newHoursLaunchId():ownTimer.timerId,expectedVersion=ownTimer.version;let review=false;
  saving=true;toggleBusy();
  try{const result=await cloud.changeOwnTimer({action,timerId,expectedVersion});if(token!==scope()||ticket!==timerEpoch)return;acceptOwnTimer(result);render();toast(queuedMessage(result,action==='discard'?'Tempo descartado.':'Cronômetro confirmado na nuvem.','Cronômetro salvo neste aparelho. Aguardando sincronização.'));review=action==='stop'&&ownTimer.status==='stopped'&&ownTimer.timerId===timerId;}
  catch(error){if(token!==scope()||ticket!==timerEpoch)return;if(closeDenied(error))return;timerBlocked=true;timerError='Não foi possível confirmar esta ação. A contagem na nuvem pode continuar. Atualize o cronômetro antes de tentar novamente.';render();}
  finally{if(token===scope()){saving=false;toggleBusy();}}
  if(review&&token===scope())ownTimerForm();
}
function ownTimerForm(){
  const p=ownPerson(),timer=ownTimer;if(timerBlocked||timerLoading||!timer||timer.status!=='stopped')throw Error('Pare e atualize o cronômetro antes de lançar as horas.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para conferir o cronômetro?'))return;
  const launchId=newHoursLaunchId(),minutes=Math.round(timer.elapsedMs/60000);
  modal('Conferir tempo e lançar','<div class="note-box hours-send-total"><span>Tempo cronometrado</span><strong>'+E(timerDuration(timer.elapsedMs))+'</strong></div><p class="help">O total sugerido foi arredondado para o minuto mais próximo. Ajuste a data, as horas e os minutos antes de lançar, se necessário.</p><div class="stack"><div class="field"><label for="timer-launch-date">Data do lançamento</label><input id="timer-launch-date" name="date" type="date" min="1900-01-01" max="'+E(serviceToday())+'" value="'+E(timer.startDate)+'" required></div><div class="grid2 hours-entry"><div class="field"><label for="timer-launch-hours">Horas</label><input id="timer-launch-hours" name="dayHours" type="number" inputmode="numeric" min="0" max="'+Math.floor(C.DIARY_LIMITS.maxMinutes/60)+'" step="1" value="'+Math.floor(minutes/60)+'"></div><div class="field"><label for="timer-launch-minutes">Minutos</label><input id="timer-launch-minutes" name="dayMinutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="'+minutes%60+'"></div></div><div class="field"><label for="timer-launch-note">Observação (opcional)</label><textarea id="timer-launch-note" name="note" rows="2" maxlength="'+C.DIARY_LIMITS.maxNoteLength+'"></textarea><p class="help">A observação fica privada no diário e não entra no relatório mensal.</p></div></div>',async fd=>{
    ownPerson();if(timerBlocked)throw Error('Atualize o cronômetro antes de tentar novamente.');
    const date=String(fd.get('date')||''),hoursRaw=String(fd.get('dayHours')??'').trim(),minutesRaw=String(fd.get('dayMinutes')??'').trim(),hours=Number(hoursRaw),remainder=Number(minutesRaw),note=String(fd.get('note')??'').trim(),total=hours*60+remainder;
    if(!validDay(date)||date>serviceToday())throw Error('Escolha uma data válida até hoje.');
    if((!hoursRaw&&!minutesRaw)||!Number.isInteger(hours)||!Number.isInteger(remainder)||hours<0||remainder<0||remainder>59||total>C.DIARY_LIMITS.maxMinutes)throw Error('Preencha as horas ou os minutos com números inteiros válidos.');
    if(note.length>C.DIARY_LIMITS.maxNoteLength)throw Error('Use até '+C.DIARY_LIMITS.maxNoteLength+' caracteres na observação.');
    const token=scope(),ticket=++timerEpoch,month=date.slice(0,7);saving=true;toggleBusy();let posting=false;
    try{
      const diary=checkedOwnHours(await cloud.readOwnHours(month),month);if(token!==scope()||ticket!==timerEpoch)return;
      if(!['regular','auxiliary'].includes(diary.kind))throw Error('Escolha uma data de um mês em que você é pioneiro regular ou auxiliar.');
      if(diary.launches.length>=1000||diary.totalMinutes+total>C.DIARY_LIMITS.maxMinutes)throw Error('Confira os lançamentos deste mês: o limite é de 1000 registros e '+C.number(C.DIARY_LIMITS.maxMinutes/60)+' horas.');
      posting=true;hoursEpoch++;
      const result=await cloud.postOwnTimer({timerId:timer.timerId,expectedTimerVersion:timer.version,launchId,date,minutes:total,note,expectedHoursVersion:diary.version,expectedKind:diary.kind});
      if(token!==scope()||ticket!==timerEpoch)return;
      const incoming=checkedOwnHours(result.diary,month),confirmed=incoming.launches.find(item=>item.id===launchId),receipt=result.receipt;
      if(result.launchId!==launchId||!receipt||receipt.timerId!==timer.timerId||receipt.launchId!==launchId||receipt.date!==date||receipt.minutes!==total||receipt.note!==note||
        (!result.unchanged&&(!confirmed||confirmed.date!==date||confirmed.minutes!==total||confirmed.note!==note)))throw Error('O lançamento do cronômetro não foi confirmado.');
      acceptOwnTimer(result.timer);if(ui.month===month){ownHours=incoming;hoursBlocked=false;hoursError='';}closeModal(true);render();toast(queuedMessage(result,'Tempo lançado no diário de '+C.monthLabel(month)+'.','Tempo salvo no diário neste aparelho. Aguardando sincronização.'));
    }catch(error){
      if(token!==scope()||ticket!==timerEpoch)return;if(closeDenied(error))return;
      if(posting){timerBlocked=true;timerError='Não foi possível confirmar o lançamento. Atualize o cronômetro e o diário antes de continuar; o tempo pode já ter sido lançado.';hoursBlocked=true;dirty=true;render();throw Error(timerError);}
      throw error;
    }finally{if(token===scope()){saving=false;toggleBusy();}}
  },'Lançar',p.name);
}
function checkedOwnAnnual(bundle,year){
  const p=ownPerson(),months=C.periodMonths(year,'service'),sources=['approved','diary','retroactive','missing','future','not_regular'],validMinutes=value=>value===null||Number.isSafeInteger(value)&&value>=0&&value<=C.DIARY_LIMITS.maxMinutes,validStudies=value=>value===null||Number.isSafeInteger(value)&&value>=0&&value<=9999;
  if(!bundle||bundle.groupId!==selectedGroup.id||bundle.personId!==p.id||bundle.serviceYear!==year||!validDay(bundle.today)||
    !Number.isInteger(year)||year<1900||year>2198||!Number.isSafeInteger(bundle.version)||bundle.version<0||
    !Number.isSafeInteger(bundle.targetMinutes)||bundle.targetMinutes<1||bundle.targetMinutes>C.DIARY_LIMITS.maxMinutes*12||!Array.isArray(bundle.months)||bundle.months.length!==12||
    bundle.months.some((row,index)=>!row||row.month!==months[index]||!['publisher','regular','auxiliary'].includes(row.kind)||!sources.includes(row.source)||
      !validMinutes(row.minutes)||!validStudies(row.studies)||!validMinutes(row.retroMinutes)||!validStudies(row.retroStudies)||typeof row.canEditRetro!=='boolean'))throw Error('O progresso anual retornado não corresponde ao seu cartão. Atualize antes de continuar.');
  C.regularAnnualProgress(bundle);return C.clone(bundle);
}
function annualRetroRow(month=ui.month){return !annualBlocked&&!annualLoading&&ownAnnual?.serviceYear===C.serviceYearForMonth(month)?ownAnnual.months.find(row=>row.month===month&&row.kind==='regular'&&row.source==='retroactive'):null;}
async function loadOwnAnnual(year,{quiet=false}={}){
  ownPerson();if(saving||adminBusy||dirty||$('#modal').open)return;const token=scope(),ticket=++annualEpoch;
  annualLoading=true;annualError='';if(!quiet)render();
  try{const bundle=await cloud.readOwnAnnual(year);if(token!==scope()||ticket!==annualEpoch||ui.annualYear!==year||!personalView())return;const incoming=checkedOwnAnnual(bundle,year);if(dirty||$('#modal').open)return;ownAnnual=incoming;annualBlocked=false;}
  catch(error){if(token!==scope()||ticket!==annualEpoch)return;if(closeDenied(error))return;annualBlocked=true;annualError='Não foi possível carregar o progresso anual. Atualize antes de editar o histórico ou a meta.';}
  finally{if(token===scope()&&ticket===annualEpoch){annualLoading=false;if(!dirty&&!$('#modal').open)render();}}
}
async function openOwnAnnual(year=C.serviceYearForMonth(ui.month)){
  ownPerson();if(ownKind(ui.month)!=='regular'&&ui.tab!=='annual-progress')throw Error('O progresso anual está disponível no mês de pioneiro regular.');
  const maxYear=Math.min(2198,C.serviceYearForMonth(serviceToday().slice(0,7)));if(!Number.isInteger(year)||year<1900||year>maxYear)throw Error('Escolha um ano de serviço já iniciado, entre 1900 e '+maxYear+'.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para abrir outro ano de serviço?'))return;
  closeModal(true);if(ui.annualYear!==year){clearAnnual();ui.annualYear=year;}ui.tab='annual-progress';render();await loadOwnAnnual(year);
}
function ownAnnualPage(){
  const p=ownPerson(),year=ui.annualYear,annual=ownAnnual?.serviceYear===year?ownAnnual:null,ready=!!annual&&!annualLoading&&!annualBlocked;
  const head='<div class="page-head"><div><div class="eyebrow muted">ACOMPANHAMENTO PESSOAL</div><h1>Progresso anual</h1><p>'+E(p.name)+' · 1º de setembro a 31 de agosto</p></div></div><div class="annual-toolbar">'+btn('Voltar ao cartão','annual-back','','ghost small','left')+'<div class="field grow"><label for="annual-service-year">Ano inicial do período</label><input id="annual-service-year" type="number" min="1900" max="'+Math.min(2198,C.serviceYearForMonth(serviceToday().slice(0,7)))+'" step="1" value="'+E(year)+'"></div>'+btn('Atualizar','annual-refresh','','ghost small','clock')+'</div><p class="small muted">'+E(year)+'/'+E(year+1)+' · Setembro '+E(year)+' a agosto '+E(year+1)+'</p>';
  if(!ready)return head+(annualError?note(E(annualError),'danger'):'<p class="notice" role="status">Carregando o progresso anual…</p>');
  const goal=C.regularAnnualProgress(annual),known=goal.knownMonths>0,sourceNames={approved:'Relatório recebido',diary:'Diário pessoal',retroactive:'Histórico pessoal',missing:'Não informado',future:'Mês futuro',not_regular:'Fora do período regular'};
  const progress=known?'<div class="hours-goal-progress" role="progressbar" aria-label="Progresso da meta anual" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+E(goal.barPercentage)+'" aria-valuetext="'+E(duration(goal.recordedMinutes)+' registradas; '+duration(goal.remainingMinutes)+' para a meta')+'"><span style="width:'+E(goal.barPercentage)+'%"></span></div><p class="small annual-caption">'+E(C.number(goal.percentage))+'% da meta · '+goal.knownMonths+' meses com horas informadas</p>':'<p class="small muted">As horas ainda não foram informadas neste período.</p>';
  const pace=known?(goal.excessMinutes?'<p class="small success">'+E(duration(goal.excessMinutes))+' além da meta.</p>':goal.status==='achieved'?'<p class="small success">Meta anual atingida.</p>':goal.closed?'<p class="small muted">Período encerrado. Diferença calculada somente com os meses informados.</p>':'<p class="small">Média necessária: <strong>'+E(duration(goal.monthlyMinutesNeeded))+'/mês</strong> nos '+goal.monthsRemaining+' meses restantes, incluindo o mês atual.</p>'):'';
  const summary='<section class="section-card annual-summary"><div class="section-title"><h2>Meta do ano de serviço</h2>'+btn('Ajustar meta','annual-goal','','ghost small','edit')+'</div><div class="annual-stats"><div><span>Registradas</span><strong>'+E(known?duration(goal.recordedMinutes):'Não informado')+'</strong></div><div><span>Meta</span><strong>'+E(duration(goal.targetMinutes))+'</strong></div><div><span>'+E(goal.closed?'Diferença':'Faltam')+'</span><strong>'+E(known?duration(goal.remainingMinutes):'Não informado')+'</strong></div></div>'+progress+pace+(goal.unknownMonths?'<p class="help">'+goal.unknownMonths+' meses regulares sem horas informadas. Os totais são parciais; meses em branco não contam como zero.</p>':'')+'<p class="help">Soma dos estudos por mês: '+E(goal.knownStudyMonths?C.number(goal.studies):'Não informado')+(goal.unknownStudyMonths?' · há meses sem estudos informados.':'.')+'</p></section>';
  const rows=annual.months.map(row=>'<li class="annual-month"><div class="annual-month-data"><strong>'+E(C.monthLabel(row.month))+'</strong><span class="small muted">'+E(sourceNames[row.source])+'</span><div class="annual-month-values"><span>Horas: <strong>'+E(row.minutes===null?'Não informado':duration(row.minutes))+'</strong></span><span>Estudos: <strong>'+E(row.studies===null?'Não informado':C.number(row.studies))+'</strong></span></div></div>'+(row.canEditRetro?btn(row.retroMinutes===null?'Cadastrar':'Editar','annual-retro',row.month,'ghost small','edit'):'')+'</li>').join('');
  return head+summary+'<section class="section-card"><h2>Meses do período</h2><p class="help">Cada mês usa uma única fonte: relatório recebido, diário ou histórico pessoal. Salvar o histórico não envia relatório ao superintendente.</p><ul class="annual-months">'+rows+'</ul></section>';
}
function annualGoalForm(){
  ownPerson();const annual=ownAnnual;if(!annual||annual.serviceYear!==ui.annualYear||annualLoading||annualBlocked)throw Error('Atualize o progresso anual antes de ajustar a meta.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas?'))return;
  modal('Ajustar meta anual','<div class="grid2 hours-entry"><div class="field"><label for="annual-target-hours">Horas</label><input id="annual-target-hours" name="hours" type="number" inputmode="numeric" min="0" max="8928" step="1" value="'+Math.floor(annual.targetMinutes/60)+'"></div><div class="field"><label for="annual-target-minutes">Minutos</label><input id="annual-target-minutes" name="minutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="'+annual.targetMinutes%60+'"></div></div>'+note('A meta vale somente para seu cartão no ano de serviço '+annual.serviceYear+'/'+(annual.serviceYear+1)+'. A referência mensal de 50 horas permanece a mesma.'),async fd=>{
    ownPerson();if(annualBlocked)throw Error('Atualize o progresso anual antes de tentar novamente.');
    const h=String(fd.get('hours')??'').trim(),m=String(fd.get('minutes')??'').trim(),hours=Number(h),minutes=Number(m),targetMinutes=hours*60+minutes;
    if((!h&&!m)||!Number.isInteger(hours)||!Number.isInteger(minutes)||hours<0||minutes<0||minutes>59||targetMinutes<1||targetMinutes>C.DIARY_LIMITS.maxMinutes*12)throw Error('Informe uma meta de 1 minuto até 8928 horas, com horas e minutos inteiros.');
    const token=scope(),ticket=++annualEpoch;saving=true;toggleBusy();
    try{const result=await cloud.saveOwnAnnualGoal({serviceYear:annual.serviceYear,targetMinutes,expectedVersion:annual.version});if(token!==scope()||ticket!==annualEpoch)return;ownAnnual=checkedOwnAnnual(result,annual.serviceYear);annualBlocked=false;annualError='';closeModal(true);render();toast(queuedMessage(result,'Meta anual salva.','Meta anual salva neste aparelho. Aguardando sincronização.'));}
    catch(error){if(token!==scope()||ticket!==annualEpoch)return;if(closeDenied(error))return;annualBlocked=true;annualError='Não foi possível confirmar a meta. Preserve o que digitou e atualize o progresso anual antes de tentar novamente.';dirty=true;render();throw Error(annualError);}
    finally{if(token===scope()){saving=false;toggleBusy();}}
  },'Salvar meta',annual.serviceYear+'/'+(annual.serviceYear+1));
}
function annualRetroForm(month){
  ownPerson();const annual=ownAnnual,row=annual?.months.find(item=>item.month===month);if(!annual||annual.serviceYear!==ui.annualYear||!row?.canEditRetro||annualLoading||annualBlocked)throw Error('Este mês não permite editar o histórico pessoal. Atualize o progresso anual.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para abrir outro mês?'))return;
  const exists=row.retroMinutes!==null,minutes=row.retroMinutes;
  modal(exists?'Editar histórico pessoal':'Cadastrar histórico pessoal','<div class="stack"><div class="grid2 hours-entry"><div class="field"><label for="annual-retro-hours">Horas</label><input id="annual-retro-hours" name="hours" type="number" inputmode="numeric" min="0" max="744" step="1" value="'+(minutes===null?'':Math.floor(minutes/60))+'"></div><div class="field"><label for="annual-retro-minutes">Minutos</label><input id="annual-retro-minutes" name="minutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="'+(minutes===null?'':minutes%60)+'"></div></div><div class="field"><label for="annual-retro-studies">Estudos bíblicos</label><input id="annual-retro-studies" name="studies" type="number" inputmode="numeric" min="0" max="9999" step="1" value="'+E(row.retroStudies??'')+'"></div></div>'+note('Este histórico é pessoal e privado. Informe zero quando não houve horas ou estudos. Salvar não marca o relatório como recebido nem envia dados ao superintendente. O envio é uma etapa separada.'),async(fd,submitter)=>{
    ownPerson();if(annualBlocked)throw Error('Atualize o progresso anual antes de tentar novamente.');
    const removing=submitter?.value==='remove',h=String(fd.get('hours')??'').trim(),m=String(fd.get('minutes')??'').trim(),s=String(fd.get('studies')??'').trim(),hours=Number(h),remainder=Number(m),minutes=removing?null:hours*60+remainder,studies=removing?null:Number(s);
    if(!removing&&((!h&&!m)||!s||!Number.isInteger(hours)||!Number.isInteger(remainder)||hours<0||remainder<0||remainder>59||minutes>C.DIARY_LIMITS.maxMinutes||!Number.isSafeInteger(studies)||studies<0||studies>9999))throw Error('Preencha horas ou minutos e estudos com números inteiros válidos. Use zero explicitamente quando necessário.');
    if(removing&&!confirm('Remover somente este histórico pessoal? Os relatórios recebidos e o diário serão preservados.'))return;
    const token=scope(),ticket=++annualEpoch;saving=true;toggleBusy();
    try{const result=await cloud.saveOwnAnnualRetro({serviceYear:annual.serviceYear,month,minutes,studies,expectedVersion:annual.version});if(token!==scope()||ticket!==annualEpoch)return;ownAnnual=checkedOwnAnnual(result,annual.serviceYear);annualBlocked=false;annualError='';closeModal(true);render();toast(queuedMessage(result,removing?'Histórico pessoal removido.':'Histórico pessoal salvo. O envio continua separado.','Histórico pessoal salvo neste aparelho. Aguardando sincronização. O envio continua separado.'));}
    catch(error){if(token!==scope()||ticket!==annualEpoch)return;if(closeDenied(error))return;annualBlocked=true;annualError='Não foi possível confirmar o histórico. Preserve os dados digitados e atualize o progresso anual antes de tentar novamente.';dirty=true;render();throw Error(annualError);}
    finally{if(token===scope()){saving=false;toggleBusy();}}
  },'Salvar histórico',C.monthLabel(month),exists?'<button type="submit" name="remove" value="remove" class="btn danger" formnovalidate>Remover histórico</button>':'');
}
async function loadOwnHours({quiet=false}={}){
  if(!personalView()||!state||!selectedGroup||saving||adminBusy||dirty||$('#modal').open)return;
  const p=ownPerson(),month=ui.month;
  if(ownKind(month)==='publisher'||(!C.inPeriod(p,month)&&!C.getReport(state,p.id,month))||month>serviceToday().slice(0,7)){clearHours();return;}
  const token=scope(),ticket=++hoursEpoch,personId=p.id,groupId=selectedGroup.id;
  hoursLoading=true;hoursError='';if(!quiet)render();
  try{
    const result=await cloud.readOwnHours(month);
    if(token!==scope()||ticket!==hoursEpoch||ui.month!==month||!personalView()||profileData.publisherId!==personId||selectedGroup?.id!==groupId)return;
    const incoming=checkedOwnHours(result,month);
    if(dirty||$('#modal').open)return;
    ownHours=incoming;hoursBlocked=false;
  }catch(error){
    if(token!==scope()||ticket!==hoursEpoch||ui.month!==month)return;
    if(closeDenied(error))return;
    hoursBlocked=true;hoursError='Não foi possível carregar o diário. Atualize seu cartão antes de lançar ou enviar horas.';
  }finally{
    if(token===scope()&&ticket===hoursEpoch&&ui.month===month){hoursLoading=false;if(!dirty&&!$('#modal').open)render();}
  }
}
function ownMonthlyGoal(diary){
  const entries=Object.keys(diary.entries).length,goal=C.regularMonthlyGoal({kind:diary.kind,month:diary.month,today:diary.today,totalMinutes:diary.totalMinutes,entryCount:entries});
  if(!goal)return '';
  const heading='<div class="hours-goal-heading"><strong>Meta mensal</strong><span>'+E(C.number(goal.targetMinutes/60))+'h</span></div>';
  if(goal.status==='no_entries')return '<div class="hours-goal" aria-label="Acompanhamento mensal do pioneiro regular">'+heading+'<p class="help">Sem lançamentos no diário neste mês. O relatório recebido permanece separado deste acompanhamento.</p></div>';
  const remainingLabel=goal.status==='closed_short'?'Faltaram':'Faltam',percent=C.number(goal.percentage),recorded=duration(goal.recordedMinutes),remaining=duration(goal.remainingMinutes);
  const progress='<div class="hours-goal-progress" role="progressbar" aria-label="Progresso da meta mensal de '+E(C.number(goal.targetMinutes/60))+' horas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+E(goal.barPercentage)+'" aria-valuetext="'+E(recorded+' registradas no diário; '+remaining+' para a meta')+'"><span style="width:'+E(goal.barPercentage)+'%"></span></div>';
  const pace=goal.status==='achieved'?'<p class="hours-goal-pace success"><strong>Meta de horas atingida.</strong>'+(goal.excessMinutes?' '+E(duration(goal.excessMinutes))+' além da meta.':'')+'</p>':goal.closed?'<p class="hours-goal-pace">Mês encerrado. Diferença calculada com os dias registrados.</p>':'<p class="hours-goal-pace">Média necessária: <strong>'+E(duration(goal.dailyMinutesNeeded))+'/dia</strong><span>'+goal.daysRemaining+' '+(goal.daysRemaining===1?'dia restante, incluindo hoje.':'dias restantes, incluindo hoje.')+'</span></p>';
  return '<div class="hours-goal" aria-label="Acompanhamento mensal do pioneiro regular">'+heading+'<div class="hours-goal-stats"><div><span>Registradas no diário</span><strong>'+E(recorded)+'</strong></div><div><span>'+remainingLabel+'</span><strong>'+E(remaining)+'</strong></div></div>'+progress+'<div class="hours-goal-caption"><span>'+E(percent)+'% da meta</span><span>'+diary.launches.length+' '+(diary.launches.length===1?'lançamento':'lançamentos')+' em '+entries+' '+(entries===1?'dia':'dias')+'</span></div>'+pace+'</div>';
}
function ownAnnualButton(){return ownKind()==='regular'?btn('Progresso anual','annual-open','','soft full spaced annual-entry','report'):'';}
function ownHoursPanel(){
  const p=ownPerson();if(ownKind()==='publisher'||(!C.inPeriod(p,ui.month)&&!C.getReport(state,p.id,ui.month)))return ownTimerPanel({standalone:true})+ownAnnualButton();
  const diary=ownHours?.month===ui.month?ownHours:null,entries=diary?Object.entries(diary.entries).sort(([a],[b])=>b.localeCompare(a)):[],ready=!!diary&&!hoursLoading&&!hoursBlocked&&!blocked;
  const rows=entries.map(([date,minutes])=>'<li class="hours-day"><div class="hours-day-heading"><strong>'+E(formatDate(date))+'</strong><span>Total da data: '+E(duration(minutes))+'</span></div><ol class="hours-launches">'+diary.launches.filter(launch=>launch.date===date).map((launch,index)=>'<li><div><span class="hours-launch-order">Lançamento '+(index+1)+'</span><strong>'+E(duration(launch.minutes))+'</strong>'+(launch.note?'<p class="hours-launch-note">'+E(launch.note)+'</p>':'')+'</div><button type="button" class="btn ghost small" data-action="own-hours-edit" data-id="'+E(launch.id)+'" aria-label="Editar lançamento '+(index+1)+' de '+E(formatDate(date))+'" '+(!ready?'disabled':'')+'>'+icon('edit')+'Editar</button></li>').join('')+'</ol></li>').join('');
  const summary=ready?(diary.kind==='regular'?ownMonthlyGoal(diary):'<div class="hours-summary"><strong>'+E(duration(diary.totalMinutes))+'</strong><span>'+diary.launches.length+' '+(diary.launches.length===1?'lançamento':'lançamentos')+' em '+entries.length+' '+(entries.length===1?'dia':'dias')+'</span></div>'):'';
  return '<section class="section-card hours-diary"><div class="section-title"><h2>Diário de horas</h2>'+badge(diary?.closed?'Mês encerrado':'Em andamento')+'</div>'+summary+'<p class="help">Salve seus lançamentos. O diário é privado; somente o total de horas entra no relatório quando você enviar o mês.</p>'+ownTimerPanel()+(hoursLoading?'<p class="small muted" role="status">Carregando diário…</p>':'')+(hoursError?note(E(hoursError),'danger')+btn('Atualizar meu cartão','cloud-reload','','soft full','clock'):'')+'<div class="hours-actions"><button type="button" class="btn soft grow" data-action="own-hours-edit" '+(!ready?'disabled':'')+'>'+icon('plus')+'Lançar horas</button>'+btn('Recarregar diário','own-hours-refresh','','ghost small','clock')+'</div>'+(rows?'<details class="hours-days"><summary>Ver lançamentos ('+diary.launches.length+')</summary><ul>'+rows+'</ul></details>':'<p class="small muted spaced">Nenhum lançamento salvo. As horas já recebidas não são divididas automaticamente entre os dias.</p>')+ownAnnualButton()+'<p class="help">'+(diary&&!diary.closed?'Use o aviãozinho Enviar para conferir o total do diário. O mês está em andamento: você pode enviar agora e continuar lançando horas. Correções posteriores aguardam decisão do superintendente.':'Use o aviãozinho Enviar para conferir o total do diário e os estudos bíblicos. Um reenvio corrigido aguarda decisão do superintendente.')+'</p></section>';
}
function ownHoursForm(editId=''){
  const p=ownPerson(),month=ui.month,diary=ownHours;
  if(ownKind()==='publisher'||!diary||diary.month!==month||hoursLoading||hoursBlocked||blocked)throw Error('Recarregue seu diário antes de lançar horas.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para abrir outro lançamento?'))return;
  const editing=editId!=='',old=editing?diary.launches.find(launch=>launch.id===editId):null;
  if(editing&&!old)throw Error('Este lançamento não está no diário. Recarregue antes de editar.');
  if(!editing&&diary.launches.length>=1000)throw Error('Este mês atingiu o limite de lançamentos. Confira os registros antes de continuar.');
  const launchId=editing?old.id:newHoursLaunchId();
  if(!editing&&diary.launches.some(launch=>launch.id===launchId))throw Error('Não foi possível preparar um novo lançamento. Atualize seu cartão e tente novamente.');
  const lastDay=C.addMonth(month,1)+'-01',lastDate=new Date(new Date(lastDay+'T12:00:00Z').getTime()-86400000).toISOString().slice(0,10),maxDate=lastDate<diary.today?lastDate:diary.today;
  const date=editing?old.date:month===diary.today.slice(0,7)?diary.today:maxDate,value=editing?old.minutes:null,savedNote=editing?old.note||'':'';
  modal(editing?'Editar lançamento':'Novo lançamento de horas','<div class="stack"><div class="field"><label for="hours-date">Data do lançamento</label><input id="hours-date" name="date" type="date" min="'+E(month+'-01')+'" max="'+E(maxDate)+'" value="'+E(date)+'" '+(editing?'readonly aria-readonly="true"':'')+' required></div><div class="grid2 hours-entry"><div class="field"><label for="hours-duration">Horas</label><input id="hours-duration" name="dayHours" type="number" inputmode="numeric" min="0" max="'+Math.floor(C.DIARY_LIMITS.maxMinutes/60)+'" step="1" value="'+(value===null?'':Math.floor(value/60))+'" placeholder="Ex.: 2"></div><div class="field"><label for="hours-minutes">Minutos</label><input id="hours-minutes" name="dayMinutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="'+(value===null?'':value%60)+'" placeholder="Ex.: 30"></div></div><p class="help">Você pode registrar horas acumuladas acima de 24 horas na mesma data. Cada lançamento será somado ao mês. Preencha horas ou minutos; informe zero explicitamente quando necessário.</p><div class="field"><label for="hours-note">Observação (opcional)</label><textarea id="hours-note" name="note" rows="2" maxlength="'+C.DIARY_LIMITS.maxNoteLength+'">'+E(savedNote)+'</textarea><p class="help">A observação fica privada no diário e não entra no relatório mensal.</p></div></div>'+note(editing?'Salvar altera somente este lançamento. Os demais registros e o relatório recebido permanecem preservados.':'Salvar adiciona este lançamento ao diário na nuvem. O relatório mensal recebido permanece como está.'),async(fd,submitter)=>{
    ownPerson();if(hoursBlocked||blocked)throw Error('Recarregue o diário antes de tentar novamente.');
    const removing=submitter?.value==='remove',selectedDate=editing?old.date:String(fd.get('date')||''),hoursRaw=String(fd.get('dayHours')??'').trim(),minutesRaw=String(fd.get('dayMinutes')??'').trim(),hours=Number(hoursRaw),minutes=Number(minutesRaw),launchNote=removing?null:String(fd.get('note')??'').trim();
    if(!validDay(selectedDate)||selectedDate.slice(0,7)!==month||selectedDate>diary.today)throw Error('Escolha um dia válido deste mês, até hoje.');
    if(!removing&&((!hoursRaw&&!minutesRaw)||!Number.isInteger(hours)||!Number.isInteger(minutes)||hours<0||minutes<0||minutes>59||hours*60+minutes>C.DIARY_LIMITS.maxMinutes))throw Error('Preencha as horas ou os minutos com números inteiros válidos.');
    if(!removing&&launchNote.length>C.DIARY_LIMITS.maxNoteLength)throw Error('Use até '+C.DIARY_LIMITS.maxNoteLength+' caracteres na observação.');
    const launchMinutes=removing?null:hours*60+minutes,monthMinutes=diary.totalMinutes-(editing?old.minutes:0)+(launchMinutes||0);
    if(!removing&&monthMinutes>C.DIARY_LIMITS.maxMinutes)throw Error('O total do mês pode ter até '+C.number(C.DIARY_LIMITS.maxMinutes/60)+' horas. Confira os lançamentos.');
    if(removing&&(!editing||!confirm('Remover somente este lançamento? Os demais registros e o relatório mensal serão preservados.')))return;
    const token=scope();hoursEpoch++;saving=true;toggleBusy();
    try{
      const result=await cloud.saveOwnHoursLaunch({id:launchId,date:selectedDate,minutes:launchMinutes,note:launchNote,expectedVersion:diary.version});
      if(token!==scope()||ui.month!==month)return;
      const incoming=checkedOwnHours(result,month),confirmed=incoming.launches.find(launch=>launch.id===launchId);
      if(removing?!!confirmed:!confirmed||confirmed.date!==selectedDate||confirmed.minutes!==launchMinutes||confirmed.note!==launchNote)throw Error('O lançamento não foi confirmado. Atualize o diário antes de continuar.');
      ownHours=incoming;hoursBlocked=false;hoursError='';closeModal(true);render();toast(queuedMessage(result,removing?'Lançamento removido do diário.':'Lançamento salvo na nuvem.'));
    }catch(error){
      if(token!==scope()||ui.month!==month)return;if(closeDenied(error))return;
      dirty=true;hoursBlocked=true;hoursError='Não foi possível confirmar este lançamento. Preserve o que digitou e recarregue o diário antes de tentar novamente.';render();throw Error(hoursError);
    }finally{if(token===scope()){saving=false;toggleBusy();}}
  },'Salvar lançamento',p.name+' · '+C.monthLabel(month),editing?'<button type="submit" name="remove" value="remove" class="btn danger" formnovalidate>Remover lançamento</button>':'');
}
function ownCardPage(){
const p=ownPerson(),r=C.getReport(state,p.id,ui.month),revision=ownRevisions.find(x=>x.month===ui.month),pending=revision?.status==='pending',queued=revision?.status==='queued';
const pioneer=ownKind()!=='publisher';
const available=C.inPeriod(p,ui.month)||!!r;
const status=r?.received?'Relatório recebido':!available?'Sem acompanhamento':ui.month>C.currentMonth()?'Mês futuro':ui.month===C.currentMonth()?'Mês em andamento':'Ainda não enviado';
let review='';
if(queued)review=note('Relatório salvo neste aparelho, aguardando sincronização. Ele ainda não foi entregue ao responsável.','warn')+'<div class="note-box spaced"><strong>Envio pendente neste aparelho</strong>'+activityFields(revision.report)+'</div>';
else if(pending)review=note('Sua alteração aguarda decisão do superintendente. O relatório aprovado continua valendo.','warn')+'<div class="note-box spaced"><strong>Alteração em análise</strong>'+activityFields(revision.report)+'</div>';
else if(revision?.status==='ignored')review=note('O último reenvio foi ignorado. Os dados aprovados foram mantidos.','warn');
else if(revision?.status==='accepted'&&r?.received)review=note('Os dados recebidos aparecem no seu histórico e nos seus relatórios.');
return '<div class="page-head"><div><div class="eyebrow muted">MEU CARTÃO</div><h1 style="margin-top:7px">'+E(p.name)+'</h1></div>'+ownMonthPicker()+'</div>'+ownConditionPanel()+ownHoursPanel()+'<section class="section-card own-card"><div class="section-title"><h2>'+E(C.monthLabel(ui.month))+'</h2>'+badge(status,r?.received?'success':'warning')+'</div><p class="small muted">Dados recebidos</p>'+activityFields(r?.received?r:null)+review+'<p class="help">Use o aviãozinho Enviar para '+(pioneer?'escolher o total do diário ou informar o total do mês. ':'conferir e enviar suas atividades. ')+'Após a confirmação na nuvem, o primeiro envio entra como recebido. Reenvios ficam em análise até o responsável aceitar ou ignorar.</p></section><section class="section-card"><h2>Meu acompanhamento</h2><p class="small muted spaced">A partir de '+E(C.monthLabel(p.startMonth))+(p.endMonth?' até '+E(C.monthLabel(p.endMonth)):'')+'.</p>'+btn('Ver meu relatório anual','person-annual',p.id,'soft full','report')+'</section>';
}
async function loadRevisions({quiet=false}={}){
if(!isManager()||personalView()||!selectedGroup||!state||saving||adminBusy||dirty||$('#modal').open)return;
const token=scope(),ticket=++workflowEpoch,groupId=selectedGroup.id;revisionsLoading=true;revisionsError='';if(!quiet)render();
try{const result=await cloud.listRevisions(groupId);if(token!==scope()||ticket!==workflowEpoch||!isManager()||personalView())return;pendingRevisions=result.revisions||[];}
catch(error){if(token!==scope()||ticket!==workflowEpoch)return;if(closeDenied(error))return;revisionsError='Não foi possível carregar os reenvios. Atualize a lista antes de decidir.';}
finally{if(token===scope()&&ticket===workflowEpoch){revisionsLoading=false;if(ui.tab==='reviews'&&!dirty&&!$('#modal').open)render();else nav();}}
}
function revisionsPage(){
requireManager();return '<div class="page-head"><div><div class="eyebrow muted">CONFERÊNCIA</div><h1 style="margin-top:7px">Alterações recebidas</h1></div>'+btn('Atualizar lista','revisions-refresh','','soft','clock')+'</div>'+note('O primeiro envio já conta como recebido. Aqui você decide sobre alterações enviadas depois; ignorar mantém o relatório aprovado.')+(revisionsError?note(E(revisionsError),'danger'):'')+(revisionsLoading?'<p class="notice" role="status">Carregando alterações…</p>':'')+'<div class="stack">'+(pendingRevisions.length?pendingRevisions.map(item=>'<section class="section-card revision-card"><h2>'+E(item.personName)+'</h2><p class="small muted spaced">'+E(C.monthLabel(item.month))+' · Enviada em '+E(formatDate(item.submittedAt))+'</p>'+btn('Conferir alteração','revision-review',item.id,'primary full','report')+'</section>').join(''):'<section class="empty"><h2>Nenhuma alteração pendente</h2><p>Os reenvios do grupo aparecerão aqui.</p></section>')+'</div>';
}

function ownShareSources(){
  const p=ownPerson(),month=ui.month,approved=C.getReport(state,p.id,month),pending=ownRevisions.find(item=>item.month===month&&['pending','queued'].includes(item.status)),retro=annualRetroRow(month),sources=[];
  const fromReport=(key,label,report)=>({key,label,kind:report.kind,minutes:report.hours===null||report.hours===undefined?null:Math.round(report.hours*60),studies:report.studies??null,participated:report.participated??null});
  if(pending)sources.push(fromReport('pending',pending.status==='queued'?'Envio salvo neste aparelho':'Alteração enviada para análise',pending.report));
  if(approved?.received)sources.push(fromReport('approved','Relatório recebido',approved));
  if(ownHours?.month===month&&!hoursLoading&&!hoursBlocked&&ownHours.launches.length)sources.push({key:'diary',label:'Total salvo no diário',kind:ownHours.kind,minutes:ownHours.totalMinutes,studies:pending?.report.studies??approved?.studies??null,participated:ownHours.totalMinutes>0?true:null});
  if(retro)sources.push({key:'retro',label:'Histórico pessoal',kind:'regular',minutes:retro.minutes,studies:retro.studies,participated:retro.minutes>0?true:null});
  sources.push({key:'manual',label:'Preenchimento manual',kind:Object.hasOwn(p.monthConditions||{},month)?ownKind(month):retro?'regular':ownKind(month),minutes:null,studies:null,participated:null});return sources;
}
async function ownSendDialog(){
  const p=ownPerson(),month=ui.month,token=scope();if(month>serviceToday().slice(0,7))throw Error('Não é possível preparar o envio de um mês futuro.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para escolher como enviar este mês?'))return;
  closeModal(true);const approved=C.getReport(state,p.id,month),available=C.inPeriod(p,month)||!!approved,kind=ownKind(month),pioneer=kind!=='publisher';
  if(pioneer&&available&&!ownHours&&!hoursLoading)await loadOwnHours();if(token!==scope()||ui.month!==month)return;
  const normal=available&&!blocked,diary=ownHours?.month===month&&!hoursLoading&&!hoursBlocked&&ownHours.launches.length,retro=annualRetroRow(month);
  const control=(text,source,enabled=true)=>'<button type="button" class="btn soft full" data-action="own-send-normal" data-id="'+source+'" '+(!enabled?'disabled':'')+'>'+text+'</button>';
  let normalControls=pioneer?control('Usar total do diário','diary',normal&&!!diary)+control('Informar total do mês','manual',normal):control('Conferir atividades','manual',normal);
  if(normal&&kind==='regular'&&C.inPeriod(p,month)&&retro)normalControls+=control('Usar histórico pessoal','retro');
  const explanation=!available?'O envio ao superintendente não está disponível: este mês está fora do período de acompanhamento do seu cartão.':blocked?'Atualize seu cartão para voltar a enviar ao superintendente.':month===serviceToday().slice(0,7)?'O mês está em andamento. Você pode enviar agora e continuar lançando horas. Correções posteriores aguardam decisão do superintendente.':'O envio passa pela conferência habitual. Reenvios aguardam decisão do superintendente.';
  modal('Enviar '+C.monthLabel(month),'<div class="stack"><section><h3>Ao superintendente</h3><p class="help">'+E(explanation)+'</p><div class="stack spaced">'+normalControls+'</div></section><section><h3>Compartilhar por WhatsApp</h3><p class="help">Confira um texto para compartilhar. Isso não marca o relatório como recebido no sistema.</p>'+btn('Preparar texto','own-whatsapp','','primary full','send')+'</section></div>',null,'',p.name);
}
function ownSendNormal(source){
  const p=ownPerson(),month=ui.month,retro=annualRetroRow(month);if(!['manual','diary','retro'].includes(source))throw Error('Escolha uma fonte válida para o relatório.');
  if(source==='retro'&&(!retro||!C.inPeriod(p,month)||ownKind(month)!=='regular'))throw Error('Este histórico pessoal não está disponível para envio neste mês do cartão.');
  ownReportForm({useDiary:source==='diary',personalHistory:source==='retro'?retro:null});
}
function ownWhatsAppForm(sourceKey=''){
  const p=ownPerson(),month=ui.month;if(month>serviceToday().slice(0,7))throw Error('Não é possível compartilhar um mês futuro.');
  if(dirty&&!confirm('Descartar as alterações ainda não salvas para trocar a fonte do texto?'))return false;
  const sources=ownShareSources(),source=sourceKey?sources.find(item=>item.key===sourceKey):sources[0];if(!source)throw Error('Atualize seu cartão para conferir esta fonte.');ownShareSourceKey=source.key;
  const pioneer=source.kind!=='publisher',value=source.minutes,body='<div class="field"><label for="own-share-source">Dados usados para começar</label><select id="own-share-source">'+sources.map(item=>'<option value="'+E(item.key)+'" '+(item.key===source.key?'selected':'')+'>'+E(item.label)+'</option>').join('')+'</select><p class="help">'+E(C.KINDS[source.kind])+'. Confira todos os valores antes de gerar o texto.</p></div>'+(month===serviceToday().slice(0,7)?note('Mês em andamento: confira os totais até agora.','warn'):'')+'<div class="stack spaced">'+(pioneer?'<div class="grid2 hours-entry"><div class="field"><label for="own-share-hours">Horas</label><input id="own-share-hours" name="hours" type="number" inputmode="numeric" min="0" max="744" step="1" value="'+(value===null?'':Math.floor(value/60))+'"></div><div class="field"><label for="own-share-minutes">Minutos</label><input id="own-share-minutes" name="minutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="'+(value===null?'':value%60)+'"></div></div>':'<div class="field"><label>Participou no ministério?</label><div class="choice">'+[['yes','Sim'],['no','Não']].map(([answer,label])=>'<label><input type="radio" name="participated" value="'+answer+'" '+((source.participated===true?'yes':source.participated===false?'no':'')===answer?'checked':'')+'>'+label+'</label>').join('')+'</div></div>')+'<div class="field"><label for="own-share-studies">Estudos bíblicos</label><input id="own-share-studies" name="studies" type="number" inputmode="numeric" min="0" max="9999" step="1" value="'+E(source.studies??'')+'"></div></div>'+note('Compartilhar o texto não envia pelo sistema, não altera relatórios recebidos e não inclui observações privadas.');modal('Conferir para WhatsApp',body,async fd=>{
    ownPerson();const h=String(fd.get('hours')??'').trim(),m=String(fd.get('minutes')??'').trim(),s=String(fd.get('studies')??'').trim(),hours=Number(h),remainder=Number(m),answer=String(fd.get('participated')||''),minutes=pioneer?hours*60+remainder:null,studies=Number(s);
    if(pioneer&&((!h&&!m)||!Number.isInteger(hours)||!Number.isInteger(remainder)||hours<0||remainder<0||remainder>59||minutes>C.DIARY_LIMITS.maxMinutes))throw Error('Informe horas ou minutos inteiros válidos; use zero quando não houve horas.');
    if(!pioneer&&!['yes','no'].includes(answer))throw Error('Informe se participou no ministério.');
    if(!s||!Number.isSafeInteger(studies)||studies<0||studies>9999)throw Error('Informe os estudos como um número inteiro. Use zero quando não houve estudos.');
    const text=C.publisherReportText({name:p.name,month,kind:source.kind,participated:pioneer?minutes>0?true:null:answer==='yes',minutes,studies});
    preparedOwnShare={token:scope(),month,text};const url='https://wa.me/?text='+encodeURIComponent(text);
    modal('Texto para compartilhar','<p class="small muted">Confira o destinatário no WhatsApp. O relatório permanece sem alteração no sistema.</p><div class="field spaced"><label for="own-share-text">Relatório de '+E(C.monthLabel(month))+'</label><textarea id="own-share-text" rows="9" readonly>'+E(text)+'</textarea></div><div class="stack spaced"><a class="btn primary full" href="'+E(url)+'" target="_blank" rel="noopener noreferrer">'+icon('send')+'Abrir WhatsApp</a>'+btn('Copiar texto','own-whatsapp-copy','','soft full','copy')+'</div>',null,'',p.name);
  },'Conferir texto',p.name+' · '+C.monthLabel(month));return true;
}
function ownReportForm({useDiary=false,personalHistory=null}={}){
const p=ownPerson(),month=ui.month,approved=C.getReport(state,p.id,month),revision=ownRevisions.find(x=>x.month===month);
if(blocked)throw Error('Recarregue seu cartão antes de enviar novamente.');
if(month>serviceToday().slice(0,7)||(!C.inPeriod(p,month)&&!approved))throw Error('Este mês não está disponível para envio no seu cartão.');
if(dirty&&!confirm('Descartar as alterações ainda não salvas para conferir o relatório mensal?'))return;
const current=personalHistory?{kind:'regular',hours:Math.round(personalHistory.minutes/60*100)/100,studies:personalHistory.studies,participated:personalHistory.minutes>0?true:null}:revision&&['pending','queued'].includes(revision.status)?revision.report:approved?.received?approved:null;
const kind=ownKind(month),diary=useDiary?checkedOwnHours(ownHours,month):null;
if(useDiary&&(kind==='publisher'||hoursLoading||hoursBlocked||!Object.keys(diary.entries).length||diary.version<1))throw Error('Lance e salve pelo menos um dia antes de enviar o total do diário. Se não houve horas, registre um dia com zero.');
const participation=current?.participated===true?'yes':current?.participated===false?'no':'unknown';
const hoursField=useDiary?'<div class="note-box hours-send-total"><span>Total dos dias salvos</span><strong>'+E(duration(diary.totalMinutes))+'</strong><p class="help">O relatório receberá '+E(C.number(Math.round(diary.totalMinutes/60*100)/100))+' horas. Esse total é calculado novamente na nuvem; os dias continuam preservados no diário.</p></div>':kind!=='publisher'?'<div class="field"><label for="own-hours">Horas do mês</label><input id="own-hours" name="hours" type="text" inputmode="decimal" value="'+E(current?.hours===null||current?.hours===undefined?'':C.number(current.hours))+'" placeholder="Ex.: 15,5"><p class="help">Em branco = não informado. Horas positivas indicam participação. Informar o total manualmente não altera os dias do diário.</p></div>':'';
const participationField=useDiary&&diary.totalMinutes>0?'<div class="note-box"><strong>Participação: Sim</strong><p class="help">As horas de serviço positivas indicam participação no ministério.</p></div>':'<div class="field"><label>Participou no ministério?</label><div class="choice">'+[['yes','Sim'],['no','Não'],['unknown','A informar']].map(([value,label])=>'<label><input type="radio" name="participated" value="'+value+'" '+(participation===value?'checked':'')+'>'+label+'</label>').join('')+'</div></div>';
const body=(month===serviceToday().slice(0,7)&&kind!=='publisher'?note('Mês em andamento: você pode enviar agora e continuar lançando horas. Correções posteriores aguardam decisão do superintendente.'):'')+(personalHistory?note('Dados iniciais do histórico pessoal. Confira antes de enviar; salvar o histórico não enviou este relatório.'):'')+'<div class="note-box"><strong>'+E(C.KINDS[kind])+'</strong><p class="help">A condição deste mês pode ser informada em Meu cartão.</p></div><div class="stack spaced">'+hoursField+participationField+'<div class="field"><label for="own-studies">Estudos bíblicos</label><input id="own-studies" name="studies" type="number" inputmode="numeric" min="0" max="9999" step="1" value="'+E(current?.studies??'')+'" placeholder="Quantidade"><p class="help">Use zero quando não houve estudos; deixe em branco se ainda não souber.</p></div></div>'+note(approved?.received?'Este reenvio será uma proposta de alteração. Até a decisão do superintendente, permanece o relatório aprovado.':'O primeiro envio conta como recebido após a confirmação na nuvem. Enquanto aguarda sincronização, permanece salvo neste aparelho. Você poderá reenviar correções para o superintendente conferir.');
modal(useDiary?'Conferir e enviar o mês':approved?.received?'Reenviar atividades':'Enviar atividades',body,async fd=>{
  ownPerson();if(blocked)throw Error('Recarregue seu cartão antes de enviar novamente.');
  if(useDiary&&hoursBlocked)throw Error('Recarregue seu diário antes de enviar novamente.');
  const answer=useDiary&&diary.totalMinutes>0?'yes':String(fd.get('participated')||'unknown'),hours=kind==='publisher'?null:useDiary?Math.round(diary.totalMinutes/60*100)/100:C.num(fd.get('hours')),studies=C.num(fd.get('studies'));
  if(!['yes','no','unknown'].includes(answer))throw Error('Confira a informação de participação.');
  if(hours!==null&&(!Number.isFinite(hours)||hours<0||hours>744||Math.abs(hours*100-Math.round(hours*100))>1e-7))throw Error('Informe as horas de 0 a 744, com até duas casas decimais.');
  if(studies!==null&&(!Number.isSafeInteger(studies)||studies<0||studies>9999))throw Error('Informe os estudos como um número inteiro de 0 a 9999.');
  const report={kind,participated:answer==='yes'?true:answer==='no'?false:null,hours,studies},token=scope();let result;
  saving=true;toggleBusy();
  try{result=useDiary?await cloud.submitOwnHours({month,participated:report.participated,studies,expectedHoursVersion:diary.version,expectedReportVersion:revision?.version||0,expectedKind:kind}):await cloud.submitOwnReport({month,report,expectedVersion:revision?.version||0});if(token!==scope())return;closeModal(true);}
  catch(error){if(token!==scope())return;if(closeDenied(error))return;dirty=true;blocked=true;cloudMessage='Não foi possível confirmar este envio. Preserve os dados digitados e recarregue seu cartão antes de reenviar.';render();throw Error(cloudMessage);}
  finally{if(token===scope()){saving=false;toggleBusy();}}
  if(token===scope()){await loadCloud({discard:true});if(token===scope())toast(queuedMessage(result,result.status==='pending'?'Alteração enviada para análise do superintendente.':'Atividades enviadas e recebidas.','Relatório salvo neste aparelho. Ele só será enviado ao responsável após a sincronização.'));}
},approved?.received?'Enviar alteração':'Enviar atividades',p.name+' · '+C.monthLabel(month));
}
function reviewRevisionForm(id){
requireManager();requireData();const revision=pendingRevisions.find(x=>x.id===id);if(!revision)throw Error('Atualize a lista de alterações antes de conferir.');
modal('Conferir alteração','<div class="revision-comparison"><section><h3>Relatório aprovado</h3>'+activityFields(revision.approvedReport)+'</section><section><h3>Alteração enviada</h3>'+activityFields(revision.proposedReport)+'</section></div>'+note('Aceitar substitui as atividades aprovadas por esta versão. Ignorar mantém o relatório aprovado.'),async(fd,submitter)=>{
  requireManager();const decision=submitter?.value==='ignore'?'ignore':'accept',token=scope();let conflict=false,done=false;
  adminBusy=true;toggleBusy();
  try{await cloud.reviewRevision({revisionId:revision.id,expectedVersion:revision.version,decision});if(token!==scope())return;closeModal(true);done=true;}
  catch(error){if(token!==scope())return;if(closeDenied(error))return;if(error instanceof window.EmDiaCloud.ConflictError){conflict=true;closeModal(true);}else throw Error(error.message||'Não foi possível confirmar a decisão. Atualize os dados antes de tentar novamente.');}
  finally{if(token===scope()){adminBusy=false;toggleBusy();}}
  if(token!==scope())return;
  if(done||conflict){await loadCloud({discard:true});if(token!==scope())return;await loadRevisions();toast(conflict?'A alteração ou o relatório mudou. Confira a versão atual antes de decidir.':decision==='accept'?'Alteração aceita.':'Alteração ignorada; o relatório aprovado foi mantido.',conflict);}
},'Aceitar alteração',revision.personName+' · '+C.monthLabel(revision.month),'<button type="submit" name="decision" value="ignore" class="btn soft">Ignorar alteração</button>');
}
async function publisherAccessForm(id){
requireManager();requireData();const p=state.people.find(x=>x.id===id);if(!p)throw Error('Escolha um publicador deste grupo.');
if(dirty&&!confirm('Descartar as alterações não salvas para abrir o acesso do publicador?'))return;
closeModal(true);const token=scope(),groupId=selectedGroup.id;let accounts;
adminBusy=true;toggleBusy();
try{accounts=await cloud.publisherAccounts(groupId);if(token!==scope())return;}
catch(error){if(token!==scope())return;if(closeDenied(error))return;throw Error('Não foi possível conferir o acesso deste cartão. Tente novamente.');}
finally{if(token===scope()){adminBusy=false;toggleBusy();}}
if(token!==scope())return;
if(accounts.some(x=>x.personId===id)){modal('Acesso do publicador',note('Já existe um acesso de publicador vinculado a este cartão. Esse acesso vê somente o próprio cartão e seus relatórios.')+'<p class="help">Para alterar os dados de entrada, procure o administrador.</p>',null,'',p.name);return;}
modal('Criar acesso de publicador','<div class="stack"><div class="field"><label for="publisher-email">E-mail do publicador</label><input id="publisher-email" name="email" type="email" autocomplete="off" maxlength="254" required></div><div class="field"><label for="publisher-password">Senha inicial</label><input id="publisher-password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><p class="help">Use pelo menos 12 caracteres e entregue a senha por um meio privado.</p></div></div>'+note('O novo acesso ficará vinculado somente a este cartão. Ele não poderá consultar os demais publicadores nem administrar o grupo.'),async fd=>{
  requireManager();const email=String(fd.get('email')||'').trim();let password=String(fd.get('password')||'');const input=$('#publisher-password');input.value='';fd.delete?.('password');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){password='';throw Error('Informe um e-mail válido.');}
  if(password.length<12||password.length>128){password='';throw Error('Use uma senha entre 12 e 128 caracteres.');}
  const current=scope();let payload,created=false;adminBusy=true;toggleBusy();
  try{payload={email,password,groupId,personId:id};await cloud.createPublisherUser(payload);if(current!==scope())return;closeModal(true);created=true;}
  catch(error){if(current!==scope())return;if(closeDenied(error))return;throw Error(error.message||'Não foi possível confirmar o acesso. Peça ao administrador para conferir a conta antes de cadastrá-la novamente.');}
  finally{password='';if(payload)payload.password='';input.value='';if(current===scope()){adminBusy=false;toggleBusy();}}
  if(created&&current===scope()){await loadCloud({discard:true});if(current===scope())toast('Acesso de publicador criado e vinculado ao cartão.');}
},'Criar acesso',p.name);
}
async function transferPublisherForm(id){
requireManager();requireData();const p=state.people.find(x=>x.id===id);if(!p)throw Error('Escolha um publicador deste grupo.');
if(dirty&&!confirm('Descartar as alterações não salvas para abrir a transferência?'))return;
closeModal(true);const token=scope(),fromGroupId=selectedGroup.id,expectedRevision=cloudRevision;let destinations;
adminBusy=true;toggleBusy();
try{destinations=(await cloud.transferGroups()).filter(g=>g.id!==fromGroupId);if(token!==scope())return;}
catch(error){if(token!==scope())return;if(closeDenied(error))return;throw Error('Não foi possível carregar os grupos de destino. Tente novamente.');}
finally{if(token===scope()){adminBusy=false;toggleBusy();}}
if(token!==scope())return;
if(!destinations.length){modal('Transferir cartão',note('Não há outro grupo disponível para receber este cartão. Peça ao administrador para cadastrar o grupo.'),null,'',p.name);return;}
modal('Transferir cartão','<div class="field"><label for="transfer-group">Grupo de destino</label><select id="transfer-group" name="toGroupId" required><option value="" selected disabled>Escolha o grupo</option>'+destinations.map(g=>'<option value="'+E(g.id)+'">'+E(g.name)+'</option>').join('')+'</select></div>'+note('O cartão, os períodos de pioneiro, todo o histórico, os reenvios e o acesso de publicador serão levados ao grupo escolhido. O grupo atual deixará de consultar esse cartão. A transferência não mescla cadastros.','warn')+'<label class="checkline spaced"><input type="checkbox" name="agree" required><span>Conferi o destino e quero transferir este cartão com seu histórico.</span></label>',async fd=>{
  requireManager();if(!fd.has('agree'))throw Error('Confirme a transferência com o histórico.');const toGroupId=String(fd.get('toGroupId')||'');if(!destinations.some(g=>g.id===toGroupId))throw Error('Escolha um grupo de destino válido.');
  const current=scope();let done=false;adminBusy=true;toggleBusy();
  try{await cloud.transferPublisher({fromGroupId,toGroupId,personId:id,expectedRevision});if(current!==scope())return;closeModal(true);done=true;}
  catch(error){if(current!==scope())return;if(closeDenied(error))return;throw Error(error.message||'Não foi possível confirmar a transferência. Recarregue os dados antes de tentar novamente.');}
  finally{if(current===scope()){adminBusy=false;toggleBusy();}}
  if(done&&current===scope()){ui.tab='people';ui.person='all';await loadCloud({discard:true});if(current===scope())toast('Cartão e histórico transferidos para o grupo escolhido.');}
},'Transferir cartão',p.name+' · '+selectedGroup.name);
}

function welcome(){return `<section class="welcome"><div class="brand-mark">${icon('check')}</div><div class="eyebrow muted">UM MÊS DE CADA VEZ</div><h1 class="spaced">Relatórios organizados.<br>Sem deixar ninguém de fora.</h1><p>Cadastre os publicadores, acompanhe quem já entregou e reúna os relatórios mensais e anuais em um só lugar.</p>${btn('Cadastrar primeiro publicador','person-new','','primary full','plus')}${btn('Importar meus dados','import','','full','upload')}${btn('Conhecer com exemplo fictício','demo','','ghost full')}${note('Seus dados ficam na nuvem, vinculados à sua conta. Selecione o mesmo grupo em outro aparelho e mantenha backups privados.')}</section>`;}
function checklist(){const a=C.summary(state,ui.month),pct=a.total?Math.round(a.received/a.total*100):0;return `<div class="page-head"><div><div class="eyebrow muted">ACOMPANHAMENTO</div><h1 style="margin-top:7px">Checklist do mês</h1><p>${E([state.settings.congregation,state.settings.group].filter(Boolean).join(' · ')||'Cada relatório recebido, uma pendência a menos.')}</p></div>${monthPicker()}</div><section class="hero"><div><div class="eyebrow">${E(C.monthLabel(ui.month))}</div><h2>${a.received} de ${a.total} recebidos</h2><p>${!a.total?'Nenhum publicador acompanhado neste mês.':a.pending?`Faltam ${a.pending} relatórios para completar o mês.`:a.review?'Todos entregaram. Ainda há dados a conferir.':'Todos os relatórios deste mês estão completos.'}</p><div class="progress" role="progressbar" aria-label="Relatórios recebidos" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div></div><div class="percent">${pct}<span style="font-size:.48em">%</span></div></section><div class="stats"><div class="stat amber"><div class="stat-top">Pendentes${icon('clock')}</div><strong>${a.pending}</strong><small>${a.total} publicadores acompanhados</small></div><div class="stat"><div class="stat-top">A conferir${icon('list')}</div><strong>${a.review}</strong><small>Recebidos com dados faltando</small></div><div class="stat"><div class="stat-top">Horas de pioneiros${icon('star')}</div><strong>${C.number(a.hours)}${a.unknownHours?'*':''}</strong><small>${C.number(a.regularHours)} regulares · ${C.number(a.auxiliaryHours)} auxiliares</small></div><div class="stat"><div class="stat-top">Estudos bíblicos${icon('book')}</div><strong>${a.studies}${a.unknownStudies?'*':''}</strong><small>${a.unknownStudies?'* Há valores não informados':'Somente relatórios recebidos'}</small></div></div>${state.sourceNote?`<details class="source-note"><summary>Sobre os dados carregados</summary><div class="row"><p class="grow">${E(state.sourceNote)}</p><button class="icon-btn" data-action="dismiss-note" aria-label="Fechar aviso">${icon('close')}</button></div></details>`:''}${ui.month>=C.currentMonth()?note(ui.month===C.currentMonth()?'Este mês está em andamento. As marcações não representam atraso.':'Este é um mês futuro. Use apenas para preparar o acompanhamento.'):''}<div class="tools"><div class="search">${icon('search')}<input type="search" id="check-search" placeholder="Buscar publicador" aria-label="Buscar publicador" value="${E(ui.query)}"></div>${btn('<span class="hide-mobile">Novo </span>publicador','person-new','','','plus')}</div><div class="filters" aria-label="Filtrar checklist">${[['all','Todos',a.total],['pending','Pendentes',a.pending],['received','Recebidos',a.received],['review','A conferir',a.review],['pioneers','Pioneiros',C.monthly(state,ui.month,'pioneers').length]].map(([id,t,n])=>`<button type="button" class="chip ${ui.filter===id?'active':''}" data-action="filter" data-id="${id}" aria-pressed="${ui.filter===id}">${t}<span>${n}</span></button>`).join('')}</div><div class="list-head"><small id="list-count">${C.monthly(state,ui.month,ui.filter,ui.query).length} publicadores</small>${btn('Gerar relatório','go-month-report','','ghost small','report')}</div><div class="people-list" id="check-list">${checkCards()}</div>${a.pending?`<div class="spaced">${btn('Copiar lista de pendentes','copy-pending','','full','copy')}</div>`:''}<p class="lock-note">Receber o relatório não significa que houve participação.<br>Campos em branco nunca são tratados como zero.</p>`;}
function checkCards(){const rows=C.monthly(state,ui.month,ui.filter,ui.query);if(!rows.length)return `<div class="empty">${icon('check')}<h3>${ui.filter==='pending'?'Nenhuma pendência nesta busca':'Nenhum publicador encontrado'}</h3><p>Altere os filtros, escolha outro mês ou cadastre um publicador.</p></div>`;return rows.map(({p,r,kind,status})=>{const rem=state.reminders[ui.month]?.[p.id],a=C.participation(r),sub=kind!=='publisher'?`Horas <strong>${r?.received?C.number(r.hours):'—'}</strong>`:`Participação <strong>${r?.received?(a===null?'A informar':a?'Sim':'Não'):'—'}</strong>`;return `<article class="person-card"><div class="person-top"><div class="avatar ${kind!=='publisher'?'pioneer':''}">${E(initials(p))}</div><div class="grow"><h3>${E(p.name)}</h3><div class="badges">${kind!=='publisher'?badge(C.KINDS[kind],'purple'):''}${badge(status==='pending'?'Pendente':status==='review'?'Recebido · conferir':'Recebido',status==='complete'?'success':'warning')}</div></div>${personRemovalButton(p)}<button class="status-mark ${status==='complete'?'done':status==='review'?'review':''}" data-action="${status==='pending'?'quick-receive':'report-edit'}" data-id="${E(p.id)}" aria-label="${status==='pending'?'Marcar recebido: ':'Editar relatório de '}${E(p.name)}">${status==='pending'?'':icon(status==='complete'?'check':'alert')}</button></div><div class="person-data"><span>${sub}</span><span>Estudos <strong>${r?.received?C.number(r.studies):'—'}</strong></span></div>${declaredConditionNotice(p,ui.month,r)}${status==='review'?`<div class="reminder-note">Falta informar: ${E(C.missing(r).join(', '))}.</div>`:''}${rem&&status==='pending'?`<div class="reminder-note">Lembrete registrado em ${formatDate(rem.at)} · ${rem.count} vez${rem.count>1?'es':''}</div>`:''}<div class="person-actions">${status==='pending'?btn('Lembrar','reminder',p.id,'ghost','bell'):''}${btn(status==='pending'?'Lançar relatório':'Editar relatório','report-edit',p.id,status==='pending'?'soft':'ghost',status==='pending'?'plus':'edit')}</div></article>`;}).join('');}
function peoplePage(){return `<div class="page-head"><div><div class="eyebrow muted">CADASTROS</div><h1 style="margin-top:7px">Publicadores</h1><p>Nomes, acompanhamento e períodos de pioneiro.</p></div>${btn('Novo publicador','person-new','','primary','plus')}</div><div class="tools"><div class="search">${icon('search')}<input id="people-search" type="search" placeholder="Buscar por nome" aria-label="Buscar cadastro" value="${E(ui.peopleQuery)}"></div></div><div class="filters">${[['tracked','Acompanhados no mês'],['all','Todos os cadastros']].map(([id,t])=>`<button class="chip ${ui.peopleScope===id?'active':''}" data-action="people-filter" data-id="${id}">${t}</button>`).join('')}</div><div class="small muted" style="margin-bottom:14px">Referência: ${E(C.monthLabel(ui.month))}. Troque o mês no Checklist.</div><div class="people-list" id="people-list">${peopleCards()}</div>${note('Um período de pioneiro sem término vale para os meses seguintes. Para uma designação temporária, informe o mês final. Relatórios já salvos preservam o tipo informado naquele mês.')}`;}
function peopleCards(){const list=state.people.filter(p=>(ui.peopleScope==='all'||C.inPeriod(p,ui.month))&&(!ui.peopleQuery||C.norm(p.name).includes(C.norm(ui.peopleQuery)))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));if(!list.length)return `<div class="empty">${icon('users')}<h3>Nenhum cadastro nesta visualização</h3><p>Adicione um publicador ou veja todos os cadastros.</p>${btn('Adicionar publicador','person-new','','primary','plus')}</div>`;return list.map(p=>{const kind=C.roleAt(p,ui.month),r=p.roles.find(r=>r.start<=ui.month&&(!r.end||r.end>=ui.month));return `<article class="person-card"><div class="person-top"><div class="avatar ${kind!=='publisher'?'pioneer':''}">${E(initials(p))}</div><div class="grow"><h3>${E(p.name)}</h3><div class="badges">${badge(C.KINDS[kind],kind==='publisher'?'':'purple')}${Object.hasOwn(p.monthConditions||{},ui.month)?badge('Informado no cartão'):''}${!C.inPeriod(p,ui.month)?badge('Fora do acompanhamento'):''}${r?badge(r.end===r.start?'Somente neste mês':r.end?'Por período':'Fixo'):''}</div></div>${personRemovalButton(p)}</div><div class="person-data"><span>Acompanhado desde ${E(C.monthLabel(p.startMonth))}</span>${p.endMonth?`<span>Até ${E(C.monthLabel(p.endMonth))}</span>`:''}</div>${declaredConditionNotice(p)}<div class="person-actions profile-actions"><button type="button" class="btn ghost" data-action="person-annual" data-id="${E(p.id)}" aria-label="Ver relatório anual de ${E(p.name)}" title="Ver relatório anual de ${E(p.name)}">${icon('report')}Anual</button>${btn('Pioneiro','roles',p.id,'ghost','star')}${btn('Editar','person-edit',p.id,'soft','edit')}</div></article>`;}).join('');}
function reportSelection(){if(personalView()){
if(ui.reportMode==='monthly')return '<div class="field"><label for="report-month">Mês do meu relatório</label><input type="month" id="report-month" value="'+E(ui.month)+'" min="1900-01" max="'+C.currentMonth()+'"></div>';
return '<div class="grid2"><div class="field"><label for="report-year">'+(ui.cycle==='service'?'Ano de início':'Ano')+'</label><input id="report-year" type="number" min="1900" max="2198" step="1" value="'+ui.year+'"></div><div class="field"><label for="report-cycle">Período de 12 meses</label><select id="report-cycle"><option value="civil" '+(ui.cycle==='civil'?'selected':'')+'>Janeiro a dezembro</option><option value="service" '+(ui.cycle==='service'?'selected':'')+'>Setembro a agosto</option></select></div></div>';
}if(ui.reportMode==='monthly')return `<div class="grid2"><div class="field"><label for="report-month">Mês</label><input type="month" id="report-month" value="${ui.month}" min="1900-01" max="2199-12"></div><div class="field"><label for="report-scope">Incluir no relatório</label><select id="report-scope">${[['received','Somente os recebidos'],['all','Todos (inclui pendentes)'],['pending','Somente os pendentes']].map(([id,t])=>`<option value="${id}" ${ui.reportScope===id?'selected':''}>${t}</option>`).join('')}</select></div></div>`;return `<div class="grid3"><div class="field"><label for="report-year">${ui.cycle==='service'?'Ano de início':'Ano'}</label><input id="report-year" type="number" min="1900" max="2198" step="1" value="${ui.year}"></div><div class="field"><label for="report-cycle">Período de 12 meses</label><select id="report-cycle"><option value="civil" ${ui.cycle==='civil'?'selected':''}>Janeiro a dezembro</option><option value="service" ${ui.cycle==='service'?'selected':''}>Setembro a agosto</option></select></div><div class="field"><label for="report-person">Publicador</label><select id="report-person"><option value="all">Todos — consolidado</option>${[...state.people].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(p=>`<option value="${E(p.id)}" ${ui.person===p.id?'selected':''}>${E(p.name)}</option>`).join('')}</select></div></div>`;}
function monthSpec(){const a=C.summary(state,ui.month),rows=C.monthly(state,ui.month,ui.reportScope);return {title:'Relatórios de '+C.monthLabel(ui.month),subtitle:[state.settings.congregation,state.settings.group,ui.reportScope==='received'?'Somente relatórios recebidos':ui.reportScope==='pending'?'Somente relatórios pendentes':'Todos os publicadores acompanhados'].filter(Boolean).join(' · '),summary:`Resumo geral do mês: ${a.received}/${a.total} recebidos | ${a.pending} pendentes | ${a.review} a conferir | ${C.number(a.hours)}h de pioneiros | ${a.studies} estudos informados`,headers:['Publicador','Tipo no mês','Situação','Participou?','Horas','Estudos'],widths:[32,18,18,13,9,10],rows:rows.map(x=>[x.p.name,x.kind==='publisher'?'Publicador':x.kind==='regular'?'P. regular':'P. auxiliar',x.status==='pending'?'Pendente':x.status==='review'?'Recebido: conferir':'Recebido',!x.r?.received?'—':C.participation(x.r)===null?'Não informado':C.participation(x.r)?'Sim':'Não',!x.r?.received||x.kind==='publisher'?'—':C.number(x.r.hours),!x.r?.received?'—':C.number(x.r.studies)]),notes:[`Horas informadas: ${C.number(a.regularHours)} de pioneiros regulares e ${C.number(a.auxiliaryHours)} de pioneiros auxiliares.`, 'Pendência de entrega não significa falta de participação. Campos não informados não equivalem a zero. Participação dos pioneiros com horas positivas é indicada pelas horas.',a.unknownStudies||a.unknownHours?'Atenção: os totais são parciais, pois há dados não informados.':'Totais calculados somente a partir dos relatórios recebidos.'],filename:'relatorios-'+ui.month+'-'+ui.reportScope+'.pdf'};}
function annualNotes(incomplete){return ['Estudos (soma) é a soma dos valores mensais, não a quantidade de pessoas diferentes estudando. O mesmo estudo pode aparecer em vários meses.','Pendentes contam somente meses encerrados dentro do acompanhamento. O mês atual está em andamento; meses futuros não são cobrados.','Sem acompanhamento significa que o cadastro não abrange esse mês, não que o publicador deixou de participar.','Não entregue não significa falta de participação ou inatividade. Sem participação indica somente uma resposta negativa registrada em um relatório recebido.','Nos meses sem relatório recebido, o tipo vem dos períodos cadastrados e não confirma atuação naquele mês.',incomplete?'Há dados incompletos: os totais podem ser parciais. Um asterisco (*) identifica valores faltando.':'Campos sem relatório permanecem sem informação; nunca são convertidos em zero.'];}
function annualSpec(){if(personalView())ui.person=ownPerson().id;const months=C.periodMonths(ui.year,ui.cycle),period=C.monthLabel(months[0])+' a '+C.monthLabel(months[11]),context=[state.settings.congregation,state.settings.group].filter(Boolean).join(' · ');if(ui.person!=='all'){const p=state.people.find(p=>p.id===ui.person);if(!p)return {title:'Publicador não encontrado',rows:[],headers:[]};const a=C.annualSummary(state,p,months);return {title:'Relatório anual · '+p.name,subtitle:period+(context?' · '+context:''),summary:`${a.received} relatórios recebidos | ${a.pending} meses pendentes | ${a.review} a conferir | ${C.number(a.hours)}${a.unknownHours?'*':''}h informadas | ${a.studies}${a.knownStudies<a.received?'*':''} registros de estudos`,headers:['Mês','Tipo','Situação','Participou?','Horas','Estudos'],widths:[22,18,22,14,12,12],rows:a.detail.map(x=>[C.monthLabel(x.month),x.scope?(x.kind==='publisher'?'Publicador':x.kind==='regular'?'P. regular':'P. auxiliar'):'—',x.r?.received&&C.participation(x.r)===false?x.label+' · sem participação':x.label,!x.r?.received?'—':C.participation(x.r)===null?'Não informado':C.participation(x.r)?'Sim':'Não',!x.r?.received||x.kind==='publisher'?'—':C.number(x.r.hours),!x.r?.received?'—':C.number(x.r.studies)]),notes:annualNotes(a.review),filename:'relatorio-anual-'+ui.year+'-'+C.norm(p.name).replace(/[^a-z0-9]+/g,'-').slice(0,70)+'.pdf'};}
const list=state.people.filter(p=>months.some(m=>C.inPeriod(p,m)||C.getReport(state,p.id,m))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(p=>C.annualSummary(state,p,months)),sum=k=>list.reduce((v,x)=>v+x[k],0);return {title:'Relatório anual · consolidado',subtitle:period+(context?' · '+context:''),summary:`${list.length} publicadores | ${sum('received')} relatórios recebidos | ${sum('pending')} meses pendentes | ${C.number(sum('hours'))}h informadas | ${sum('studies')} registros de estudos`,headers:['Publicador','Recebidos','Pendentes','A conferir','Meses com participação','Horas','Estudos (soma)'],widths:[31,10,11,11,15,10,12],rows:list.map(a=>[a.p.name,a.received,a.pending,a.review,a.monthsWithActivity,a.pioneerMonths?C.number(a.hours)+(a.unknownHours?'*':''):'—',a.received?String(a.studies)+(a.knownStudies<a.received?'*':''):'—']),notes:annualNotes(sum('review')),filename:'relatorio-anual-'+ui.year+'-'+ui.cycle+'-consolidado.pdf'};}
const reportSpec=()=>ui.reportMode==='monthly'?monthSpec():annualSpec();
function reportsPage(){const spec=reportSpec();return `<div class="page-head"><div><div class="eyebrow muted">VISÃO GERAL</div><h1 style="margin-top:7px">Relatórios</h1><p>Consulte, gere PDF ou copie o texto para compartilhar.</p></div></div><section class="section-card"><div class="toggle"><button class="${ui.reportMode==='monthly'?'active':''}" data-action="report-mode" data-id="monthly">Mensal</button><button class="${ui.reportMode==='annual'?'active':''}" data-action="report-mode" data-id="annual">Anual</button></div>${reportSelection()}<div class="divider"></div><h2>${E(spec.title)}</h2><p style="margin:6px 0 10px;font-size:12px">${E(spec.subtitle)}</p><div class="note-box">${E(spec.summary||'')}</div><div class="report-tools">${btn('Baixar PDF','pdf','','primary','down')}${btn('Copiar texto','report-copy','','','copy')}${btn('Compartilhar','report-share','','','share')}</div><div class="report-preview">${spec.rows.length?`<table><thead><tr>${spec.headers.map(t=>`<th scope="col">${E(t)}</th>`).join('')}</tr></thead><tbody>${spec.rows.map(row=>`<tr>${row.map(t=>`<td>${E(t)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:`<div class="empty"><h3>Nenhum relatório para este filtro</h3><p>Escolha outro mês ou inclua os pendentes.</p></div>`}</div><div class="table-notes">${(spec.notes||[]).map(t=>`<p style="margin-top:8px">${E(t)}</p>`).join('')}</div></section>`;}
function dataPage(){const count=Object.values(state.reports).reduce((n,m)=>n+Object.keys(m).length,0);return `<div class="page-head"><div><div class="eyebrow muted">SEU CONTROLE</div><h1 style="margin-top:7px">Dados e segurança</h1><p>Acesso privado, salvamento na nuvem e backups.</p></div></div>${note('O primeiro acesso precisa de login e conexão. Os dados autorizados ficam neste aparelho para uso sem internet. Sair apaga as cópias sincronizadas e fica bloqueado enquanto houver pendências. Mantenha backups e PDFs em local privado.','warn')}<section class="section-card install-card"><h2>Instalar no celular</h2><p>Adicione o Em dia à tela inicial e abra como um aplicativo.</p>${installButton()}<p class="help">O login continua privado. O primeiro acesso precisa de conexão. Depois, os dados já carregados podem ser usados sem internet; alterações salvas ficam neste aparelho até sincronizar.</p></section><div class="desktop-columns"><section class="section-card"><h2>Backup dos dados</h2><p>${state.people.length} publicadores · ${count} lançamentos mensais.</p><div class="transfer"><h3>Exportar backup completo</h3><p>Guarde este JSON em um lugar privado. Ele contém os cadastros, relatórios e configurações.</p>${btn('Baixar backup JSON','backup','','primary full','down')}<p style="margin-bottom:0">Último backup gerado: ${state.lastBackupAt?formatDate(state.lastBackupAt):'nenhum neste cadastro'}.</p></div><div class="transfer"><h3>Importar ou trocar de aparelho</h3><p>A importação substitui o cadastro atual após sua confirmação. Não mescla arquivos.</p>${btn('Importar backup','import','','full','upload')}</div>${note('Entre com a mesma conta e conexão para carregar os registros em outro aparelho. Sem internet, as alterações são salvas neste aparelho e aguardam sincronização. Se houver conflito com outro aparelho, confira as pendências antes de refazer a alteração.')}</section><section class="section-card"><h2>Identificação</h2><p>Esses campos são opcionais e aparecem nos relatórios.</p><form id="settings-form" class="stack"><div class="field"><label for="congregation">Congregação</label><input id="congregation" name="congregation" maxlength="120" value="${E(state.settings.congregation)}" placeholder="Nome da congregação"></div><div class="field"><label for="group">Grupo</label><input id="group" name="group" maxlength="120" value="${E(selectedGroup.name)}" readonly aria-readonly="true"></div><div class="field"><label for="reminder-template">Modelo do lembrete</label><textarea id="reminder-template" name="reminder" maxlength="1500">${E(state.settings.reminder)}</textarea><p class="help">Use {nome} e {mes}. O sistema não envia mensagens sozinho.</p></div><button class="btn primary" type="submit">Salvar configurações</button></form></section></div><section class="section-card spaced"><div class="section-title"><h2>Sobre esta versão</h2>${badge('3.1 · celular','success')}</div><p>Aplicativo com foco em celular, autenticação e banco privado no Supabase. O GitHub contém apenas o código público do sistema.</p><div class="row wrap">${btn('Como usar','help','','','info')}${btn('Apagar dados do grupo','reset','','danger','trash')}</div><p class="small muted" style="margin-top:14px;margin-bottom:0">Os arquivos JSON e PDF baixados são cópias privadas sob sua responsabilidade. Fechar preserva os dados salvos. Sair encerra a sessão e apaga as cópias sincronizadas deste aparelho; resolva as pendências antes de sair.</p></section>`;}
function modal(title,body,onSubmit=null,submitLabel='Salvar',subtitle='',extra=''){personalBindingDialog=null;personalBindingEpoch++;
clearPasswordFields();accountDraft=null;accountDialog=null;returnFocus=document.activeElement;syncDialogOpen=title==='Sincronização';dirty=false;modalHandler=onSubmit;const d=$('#modal');d.innerHTML=`<form id="modal-form" class="modal-wrap"><header><div class="grow"><h2 id="modal-title">${E(title)}</h2>${subtitle?`<p>${E(subtitle)}</p>`:''}</div><button type="button" class="icon-btn" data-action="modal-close" aria-label="Fechar">${icon('close')}</button></header><div class="modal-body"><div class="error" id="form-error" hidden role="alert"></div>${body}</div><footer>${extra}${btn(onSubmit?'Cancelar':'Fechar','modal-close')}${onSubmit?`<button type="submit" class="btn primary" id="modal-submit">${E(submitLabel)}</button>`:''}</footer></form>`;if(!d.open)d.showModal();document.body.style.overflow='hidden';}
function closeModal(force=false){if((saving||adminBusy)&&!force)return;if(dirty&&!force&&!confirm('Descartar as alterações ainda não salvas?'))return;const passwordDialog=accountDialog?.kind==='password';personalBindingDialog=null;personalBindingEpoch++;clearPasswordFields();$('#modal').close();if(passwordDialog)$('#modal').innerHTML='';accountDraft=null;accountDialog=null;syncDialogOpen=false;document.body.style.overflow='';dirty=false;modalHandler=null;if(returnFocus?.isConnected)returnFocus.focus();if(syncRefreshPending)Promise.resolve().then(safeSyncRefresh);}
function formError(e){const box=$('#form-error');if(box){box.textContent=readableError(e);box.hidden=false;box.scrollIntoView({block:'nearest'});}else toast(readableError(e),true);}
function personForm(id){const existing=state.people.find(p=>p.id===id),p=existing||{id:C.uid(),name:'',startMonth:ui.month,endMonth:null,notes:'',roles:[]};modal(existing?'Editar publicador':'Novo publicador',`<div class="stack"><div class="field"><label for="person-name">Nome completo</label><input id="person-name" name="name" required maxlength="160" value="${E(p.name)}" autocomplete="off"></div><div class="grid2"><div class="field"><label for="person-start">Acompanhar a partir de</label><input id="person-start" name="start" type="month" value="${p.startMonth}" min="1900-01" max="2199-12" required></div><div class="field"><label for="person-end">Acompanhar até (opcional)</label><input id="person-end" name="end" type="month" value="${p.endMonth||''}" min="1900-01" max="2199-12"><p class="help">Deixe vazio para continuar nos próximos meses.</p></div></div><div class="field"><label for="person-notes">Observação interna (opcional)</label><textarea id="person-notes" name="notes" maxlength="2000">${E(p.notes)}</textarea><p class="help">Não aparece nos relatórios exportados.</p></div></div>${note('O início indica desde quando você acompanha os relatórios neste sistema, não a data de ingresso na congregação. Os registros antigos não são apagados ao encerrar o acompanhamento.')}${existing?'<div class="stack person-access-tools">'+btn('Configurar pioneiro fixo ou temporário','roles',p.id,'soft full','star')+btn('Acesso do publicador','publisher-access',p.id,'soft full','users')+btn('Transferir cartão para outro grupo','publisher-transfer',p.id,'full','share')+btn('Remover publicador da lista','person-remove',p.id,'danger full','trash')+'</div>':note('Depois de salvar, use o botão “Pioneiro” no cadastro para definir os períodos. Para uma única entrega, também é possível escolher o tipo no próprio relatório.')}`,async fd=>{const name=String(fd.get('name')).trim().replace(/\s+/g,' ');if(!name)throw Error('Informe o nome.');if(state.people.some(x=>x.id!==p.id&&C.norm(x.name)===C.norm(name)))throw Error('Já há um cadastro com esse nome. Use um complemento para diferenciar as pessoas.');const value={...C.clone(p),name,startMonth:String(fd.get('start')),endMonth:fd.get('end')?String(fd.get('end')):null,notes:String(fd.get('notes')||'').trim()};await commit(s=>{const i=s.people.findIndex(x=>x.id===p.id);if(i<0)s.people.push(value);else s.people[i]=value;},existing?'Cadastro atualizado.':'Publicador cadastrado.');closeModal(true);});}
function personRemovalButton(p){return '<button type="button" class="btn ghost small person-remove-action" data-action="person-remove" data-id="'+E(p.id)+'" aria-label="Remover publicador: '+E(p.name)+'" title="Remover publicador">'+icon('trash')+'<span>Remover</span></button>';}
function personRemovalContext(id){
  requireManager();requireData();if(blocked)throw Error('Recarregue seus dados antes de alterar o acompanhamento.');
  const person=state.people.find(p=>p.id===id);if(!person)throw Error('Escolha um publicador deste grupo.');
  if(dirty&&!confirm('Descartar as alterações não salvas para abrir as opções de acompanhamento?'))return null;
  return {person:C.clone(person),token:scope(),groupId:selectedGroup.id,revision:cloudRevision,snapshot:JSON.stringify(person)};
}
function verifyPersonRemoval(context){
  requireManager();requireData();if(context.token!==scope()||context.groupId!==selectedGroup.id||context.revision!==cloudRevision||context.snapshot!==JSON.stringify(state.people.find(p=>p.id===context.person.id)))throw Error('O cartão ou o grupo mudou. Feche esta janela e confira os dados atuais antes de continuar.');
  if(blocked)throw Error('Recarregue seus dados antes de alterar o acompanhamento.');
}
function personDeletionReason(id){
  if(Object.values(state.reports).some(month=>Object.hasOwn(month,id)))return 'Este cadastro tem relatório ou rascunho. Encerre o acompanhamento para preservar o histórico.';
  if(Object.values(state.reminders).some(month=>Object.hasOwn(month,id)))return 'Este cadastro tem lembrete registrado. Encerre o acompanhamento para preservar o histórico.';
  if(syncStatus()?.pending)return 'Sincronize as alterações pendentes deste aparelho antes de excluir um cadastro.';
  if(!isOnline())return 'A exclusão de cadastro precisa de conexão. Você pode encerrar o acompanhamento sem internet.';
  if(typeof cloud.deletePublisher!=='function')return 'Recarregue o aplicativo para disponibilizar a exclusão segura de cadastros.';
  return '';
}
function personRemovalOptions(id){
  const context=personRemovalContext(id);if(!context)return;const p=context.person,reason=personDeletionReason(id);
  modal('Remover publicador',note('Para retirar das próximas pendências sem perder relatórios, escolha Encerrar acompanhamento. O cartão continua disponível em Publicadores → Todos os cadastros.')+'<div class="stack spaced">'+btn(p.endMonth?'Alterar encerramento':'Encerrar acompanhamento','person-end',id,'soft full','users')+(p.endMonth?btn('Retomar acompanhamento','person-resume',id,'full','plus'):'')+'</div><div class="divider"></div><h3>Cadastro criado por engano?</h3><p class="help">Excluir cadastro apaga somente um cartão sem histórico. A nuvem também impede a exclusão de cartões com acesso vinculado, diário, cronômetro ou outros dados pessoais.</p><button type="button" class="btn danger full spaced" data-action="person-delete" data-id="'+E(id)+'" '+(reason?'disabled':'')+'>'+icon('trash')+'Excluir cadastro</button>'+(reason?'<p class="help">'+E(reason)+'</p>':''),null,'',p.name);
}
function removalEffectiveText(month){const next=C.addMonth(month,1);return C.validMonth(next)?'Sai das próximas pendências a partir de '+C.monthLabel(next)+'.':'Sai das pendências nos meses seguintes ao encerramento.';}
function personEndForm(id){
  const context=personRemovalContext(id);if(!context)return;const p=context.person,previous=C.addMonth(ui.month,-1),initial=p.endMonth||(C.validMonth(previous)&&previous>=p.startMonth?previous:p.startMonth),firstMonth=ui.month<=p.startMonth;
  modal('Encerrar acompanhamento','<div class="stack"><div class="field"><label for="person-last-month">Último mês acompanhado</label><input id="person-last-month" name="lastMonth" type="month" min="'+p.startMonth+'" max="2199-12" value="'+initial+'" required><p class="help">Este mês ainda faz parte do acompanhamento.</p></div><p id="person-removal-effective" class="note-box" role="status">'+E(removalEffectiveText(initial))+'</p>'+(firstMonth?note('O primeiro mês acompanhado é '+E(C.monthLabel(p.startMonth))+'. O encerramento não pode ser anterior a ele; por isso este cartão permanece no primeiro mês.','warn'):'')+note('Relatórios e rascunhos já registrados continuam no histórico e no checklist dos respectivos meses. As horas, os períodos de pioneiro, as observações e o acesso vinculado são preservados.')+'</div>',async fd=>{
    verifyPersonRemoval(context);const lastMonth=String(fd.get('lastMonth')||'');if(!C.validMonth(lastMonth)||lastMonth<p.startMonth)throw Error('Informe um último mês válido, a partir de '+C.monthLabel(p.startMonth)+'.');
    await commit(next=>{const target=next.people.find(person=>person.id===id);target.endMonth=lastMonth;},'Acompanhamento encerrado. '+removalEffectiveText(lastMonth));
    if(context.token===scope())closeModal(true);
  },'Encerrar acompanhamento',p.name);
}
function personResumeForm(id){
  const context=personRemovalContext(id);if(!context)return;const p=context.person;if(!p.endMonth)throw Error('Este cartão já está com acompanhamento contínuo.');
  modal('Retomar acompanhamento',note('O término em '+E(C.monthLabel(p.endMonth))+' será removido. O acompanhamento volta a ser contínuo desde '+E(C.monthLabel(p.startMonth))+', incluindo os meses entre o encerramento e hoje. Esses meses podem voltar a aparecer como pendentes; relatórios já recebidos permanecem intactos.')+'<label class="checkline spaced"><input type="checkbox" name="agree" required><span>Quero retomar o acompanhamento contínuo deste cartão.</span></label>',async fd=>{
    verifyPersonRemoval(context);if(!fd.has('agree'))throw Error('Confirme que deseja retomar o acompanhamento contínuo.');
    await commit(next=>{next.people.find(person=>person.id===id).endMonth=null;},'Acompanhamento contínuo retomado.');if(context.token===scope())closeModal(true);
  },'Retomar acompanhamento',p.name);
}
function personDeleteForm(id){
  const context=personRemovalContext(id);if(!context)return;const reason=personDeletionReason(id);if(reason)throw Error(reason);const p=context.person;
  modal('Excluir cadastro',note('Esta exclusão é definitiva. Use somente para um cadastro criado por engano, sem relatórios, lembretes, acesso vinculado ou dados pessoais. Para retirar alguém da lista preservando seu cartão, escolha Encerrar acompanhamento.','danger')+'<div class="stack spaced"><div class="field"><label for="person-delete-name">Digite o nome completo para confirmar</label><p class="small muted">'+E(p.name)+'</p><input id="person-delete-name" name="confirmName" autocomplete="off" maxlength="160" required></div><label class="checkline"><input type="checkbox" name="agree" required><span>Conferi o cartão e quero excluir definitivamente este cadastro sem histórico.</span></label></div>',async fd=>{
    verifyPersonRemoval(context);const currentReason=personDeletionReason(id);if(currentReason)throw Error(currentReason);if(!fd.has('agree')||String(fd.get('confirmName')||'').trim()!==p.name)throw Error('Digite o nome completo como aparece acima e confirme a exclusão.');
    const token=context.token;let done=false,deletedRevision=null;adminBusy=true;toggleBusy();
    try{
      const result=await cloud.deletePublisher({groupId:context.groupId,personId:id,expectedRevision:context.revision});if(token!==scope())return;
      if(!result||result.deleted!==true||result.groupId!==context.groupId||result.personId!==id||!Number.isSafeInteger(result.revision)||result.revision!==context.revision+1)throw Error('A nuvem não confirmou a exclusão deste cadastro.');
      done=true;deletedRevision=result.revision;closeModal(true);
    }catch(error){
      if(token!==scope())return;if(closeDenied(error))return;
      if(!['online_required','online_only','pending_changes','sync_busy','publisher_has_history'].includes(error?.code)){blocked=true;cloudMessage='Não foi possível confirmar a exclusão. Recarregue o grupo antes de editar ou tentar novamente.';render();}
      throw Error(error?.code==='publisher_has_history'?'Este cartão tem histórico, acesso vinculado ou outros dados pessoais. Use Encerrar acompanhamento para preservá-los.':readableError(error)||'Não foi possível excluir este cadastro. Encerre o acompanhamento para preservar seus dados.');
    }finally{if(token===scope()){adminBusy=false;toggleBusy();}}
    if(done&&token===scope()){
      ui.tab='people';ui.person='all';await loadCloud({discard:true});if(token!==scope())return;
      if(blocked||!state||cloudRevision<deletedRevision||state.people.some(person=>person.id===id)){blocked=true;cloudMessage='A exclusão foi confirmada. Recarregue o grupo para atualizar a lista antes de editar novamente.';render();toast(cloudMessage,true);}else toast('Cadastro sem histórico excluído.');
    }
  },'Excluir definitivamente',p.name);
}
function clearDeclaredConditions(person,intervals){if(!person.monthConditions)return;for(const month of Object.keys(person.monthConditions)){if(intervals.some(period=>period&&period.start<=month&&(!period.end||period.end>=month)))delete person.monthConditions[month];}if(!Object.keys(person.monthConditions).length)delete person.monthConditions;}
function roleManager(id){const p=state.people.find(p=>p.id===id);if(!p)return;modal('Períodos de pioneiro',`${note('Fixo: indique o início e deixe o término vazio. Temporário: preencha início e término; para apenas um mês, use o mesmo mês nos dois campos.')}<div class="stack">${p.roles.length?p.roles.map((r,i)=>`<div class="role-item"><div class="grow"><strong>${E(C.KINDS[r.kind])}</strong><small>${E(C.monthLabel(r.start))} ${r.end?'até '+E(C.monthLabel(r.end)):'· sem término (fixo)'}</small></div>${btn('Editar','role-edit',id+'|'+i,'ghost small','edit')}</div>`).join(''):'<div class="note-box">Nenhum período configurado. O cadastro usa “Publicador”, salvo quando o relatório daquele mês informa outro tipo.</div>'}${btn('Adicionar período','role-new',id,'primary full','plus')}</div>${note('Esta configuração vale para novos lançamentos. Relatórios já salvos mantêm o tipo original; para corrigi-los, edite o mês correspondente.')}`,null,'',p.name);}
function roleForm(id,index=-1){const p=state.people.find(p=>p.id===id),old=p.roles[index],r=old||{kind:'regular',start:ui.month,end:null};modal(old?'Editar período':'Adicionar período',`<div class="stack"><div class="field"><label for="role-kind">Tipo de pioneiro</label><select id="role-kind" name="kind"><option value="regular" ${r.kind==='regular'?'selected':''}>Pioneiro regular</option><option value="auxiliary" ${r.kind==='auxiliary'?'selected':''}>Pioneiro auxiliar</option></select></div><div class="grid2"><div class="field"><label for="role-start">Mês inicial</label><input id="role-start" type="month" name="start" min="1900-01" max="2199-12" value="${r.start}" required></div><div class="field"><label for="role-end">Mês final (opcional)</label><input id="role-end" type="month" name="end" min="1900-01" max="2199-12" value="${r.end||''}"><p class="help">Vazio = fixo, sem término.</p></div></div><div class="row wrap">${btn('Somente no mês inicial','role-single','','soft small')}${btn('Sem término (fixo)','role-fixed','','ghost small')}</div></div>${note('Períodos não podem se sobrepor. Alterar um período não modifica os relatórios já salvos.')}${old?`<div class="divider"></div>${btn('Remover este período','role-remove',id+'|'+index,'danger full','trash')}`:''}`,async fd=>{const value={kind:String(fd.get('kind')),start:String(fd.get('start')),end:fd.get('end')?String(fd.get('end')):null};await commit(s=>{const target=s.people.find(x=>x.id===id);clearDeclaredConditions(target,[old,value]);if(old)target.roles[index]=value;else target.roles.push(value);target.roles.sort((a,b)=>a.start.localeCompare(b.start));},'Período de pioneiro salvo.');closeModal(true);roleManager(id);},'Salvar período',p.name);}
function reportForm(id){const p=state.people.find(p=>p.id===id),m=ui.month,r=C.report(state,p,m),ex=C.getReport(state,id,m);modal('Relatório do mês',`<div class="stack"><label class="checkline"><input type="checkbox" name="received" ${r.received||!ex?'checked':''}><span><strong>Relatório recebido</strong><br><span class="small muted">Desmarque para manter como pendente/rascunho.</span></span></label><div class="field"><label for="report-kind">Condição neste mês</label><select id="report-kind" name="kind">${Object.entries(C.KINDS).map(([k,v])=>`<option value="${k}" ${k===r.kind?'selected':''}>${E(v)}</option>`).join('')}</select><p class="help">Vale só para ${E(C.monthLabel(m))}. Para pioneiro fixo, configure o cadastro.</p></div><div id="participation-field" class="field" ${r.kind!=='publisher'?'hidden':''}><label>Participou no ministério?</label><div class="choice">${[['yes','Sim'],['no','Não'],['unknown','A informar']].map(([v,t])=>`<label><input name="participated" type="radio" value="${v}" ${(r.participated===true?'yes':r.participated===false?'no':'unknown')===v?'checked':''}>${t}</label>`).join('')}</div></div><div id="hours-field" class="field" ${r.kind==='publisher'?'hidden':''}><label for="report-hours">Horas do mês</label><input id="report-hours" name="hours" inputmode="decimal" type="text" value="${r.hours===null?'':C.number(r.hours)}" placeholder="Ex.: 55 ou 15,5"><p class="help">Sem meta automática. Horas maiores que zero indicam participação. Zero não será convertido em “Não”.</p></div><div class="field"><label for="report-studies">Quantidade de estudos bíblicos</label><div class="inline-number"><input id="report-studies" name="studies" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${r.studies??''}" placeholder="Quantidade">${btn('Nenhum (0)','zero-studies','','soft')}</div><p class="help">Em branco = não informado. Use zero quando não há estudos.</p></div><div class="field"><label for="report-date">Data de recebimento (opcional)</label><input id="report-date" name="date" type="date" value="${r.receivedDate||(!ex?today():'')}"></div><div class="field"><label for="report-notes">Observação interna (opcional)</label><textarea id="report-notes" name="notes" maxlength="2000">${E(r.notes)}</textarea></div></div>${note('Pode salvar mesmo faltando dados. Nesse caso, o relatório recebido ficará na lista “A conferir”.')}`, async (fd,submitter)=>{const kind=String(fd.get('kind')),hours=kind==='publisher'?null:C.num(String(fd.get('hours')||'').trim()),a=String(fd.get('participated'));const value={received:fd.has('received'),kind,participated:kind==='publisher'?(a==='yes'?true:a==='no'?false:null):(hours>0?true:null),hours,studies:C.num(fd.get('studies')),notes:String(fd.get('notes')||'').trim(),receivedDate:fd.get('date')?String(fd.get('date')):null,updatedAt:new Date().toISOString()};await commit(s=>{(s.reports[m]||=(Object.create(null)))[id]=value;},value.received?(C.missing(value).length?'Recebido. Ainda há dados a conferir.':'Relatório recebido e completo.'):'Rascunho salvo como pendente.');closeModal(true);if(submitter?.value==='next'){const next=C.monthly(state,m,'pending').find(x=>x.p.id!==id);if(next)reportForm(next.p.id);else toast('Não há outros relatórios pendentes neste mês.');}},'Salvar relatório',p.name+' · '+C.monthLabel(m),'<button type="submit" name="next" value="next" class="btn soft">Salvar e próximo</button>');}
function reminder(id){const p=state.people.find(p=>p.id===id);modal('Lembrar do relatório',`<div class="field"><label for="message-text">Mensagem pronta para copiar</label><textarea id="message-text" rows="7" style="min-height:180px">${E(C.reminderText(state,p,ui.month))}</textarea></div><div class="row wrap spaced">${btn('Copiar mensagem','copy-message','','primary','copy')}${btn('Compartilhar mensagem','share-message','','','share')}</div>${note('Nada é enviado automaticamente. Depois de enviar por conta própria, você pode registrar a cobrança abaixo.')}${btn('Já enviei · registrar lembrete','reminder-register',id,'soft full','check')}`,null,'',p.name+' · '+C.monthLabel(ui.month));}
function download(data,name,type){const blob=data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
async function copyText(text){const token=scope();try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);if(token!==scope())return;toast('Texto copiado.');return;}throw Error('fallback');}catch(e){if(token!==scope())return;const el=document.createElement('textarea');el.value=text;el.style.cssText='position:fixed;left:-9999px;top:0';const parent=$('#modal').open?$('#modal'):document.body;parent.append(el);el.select();let ok=false;try{ok=document.execCommand('copy');}catch(_){}el.remove();if(token!==scope())return;if(ok){toast('Texto copiado.');return;}modal('Copiar texto',`<p class="small muted">Seu navegador não permitiu copiar automaticamente. Selecione o texto abaixo e copie.</p><div class="field spaced"><textarea id="manual-copy" rows="12">${E(text)}</textarea></div>`);$('#manual-copy').select();}}
async function shareText(text,title='Relatório'){const token=scope();if(navigator.share){try{await navigator.share({title,text});return;}catch(e){if(token!==scope()||e.name==='AbortError')return;}}if(token!==scope())return;await copyText(text);}
function selectedText(){if(ui.reportMode==='monthly')return C.monthlyText(state,ui.month,ui.reportScope);const spec=annualSpec();return [spec.title,spec.subtitle,spec.summary,'',...spec.rows.map(row=>spec.headers.map((h,i)=>h+': '+row[i]).join('\n')+'\n--------------------'),'',(spec.notes||[]).join('\n')].join('\n');}
function pdfDialog(){const spec=reportSpec();if(!spec.rows.length)throw Error('Não há registros para exportar. Escolha outro período ou filtro.');modal('Salvar relatório em PDF',`<div class="note-box"><strong>${E(spec.title)}</strong><br>${E(spec.subtitle)}</div><div class="field spaced"><label for="pdf-orientation">Página A4</label><select id="pdf-orientation" name="orientation"><option value="portrait">Vertical</option><option value="landscape">Horizontal (mais espaço)</option></select></div>${note('O PDF contém apenas o relatório selecionado. Observações internas e o modelo de lembrete não são incluídos.')}`,async fd=>{const result=window.EmDiaPDF.build({...spec,landscape:fd.get('orientation')==='landscape'});download(result.bytes,spec.filename,'application/pdf');closeModal(true);toast('PDF gerado: '+result.pages+' página'+(result.pages>1?'s':'')+'.');},'Baixar PDF');}
async function backup(){recoveryCopy();}
function confirmImport(incoming){const count=Object.values(incoming.reports).reduce((n,r)=>n+Object.keys(r).length,0);modal('Importar backup',`<div class="note-box"><strong>${incoming.people.length} publicadores</strong><br>${count} lançamentos mensais<br>Mês inicial na tela: ${E(C.monthLabel(incoming.activeMonth))}</div>${note('A importação <strong>substitui</strong> os dados atuais do grupo <strong>'+E(selectedGroup.name)+'</strong> na nuvem. Não mescla cadastros. Exporte um backup antes de continuar.','warn')}${btn('Baixar backup atual primeiro','backup','','full','down')}<label class="checkline spaced"><input name="agree" type="checkbox" required><span>Entendi que os dados atuais do grupo <strong>${E(selectedGroup.name)}</strong> serão substituídos.</span></label>`,async fd=>{if(!fd.has('agree'))throw Error('Confirme a substituição.');await commit(s=>{Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,C.clone(incoming));},'Backup importado.');ui.month=state.activeMonth;ui.year=Number(ui.month.slice(0,4));ui.person='all';ui.tab='checklist';ui.query='';ui.filter='all';closeModal(true);render();},'Substituir e importar');}
function resetDialog(){modal('Apagar dados do grupo',note('Esta ação substitui todos os cadastros, relatórios e lembretes do grupo <strong>'+E(selectedGroup.name)+'</strong> por uma base vazia. Não há lixeira. Baixe um backup antes de continuar.','danger')+btn('Baixar backup antes','backup','','full','down')+'<div class="field spaced"><label for="reset-confirm">Digite APAGAR para confirmar a exclusão dos dados de '+E(selectedGroup.name)+'</label><input id="reset-confirm" name="confirm" autocomplete="off" required></div>',async fd=>{if(fd.get('confirm')!=='APAGAR')throw Error('Digite APAGAR exatamente.');const fresh=C.emptyState();await commit(s=>{Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,fresh);},'Dados do grupo esvaziados.');ui.month=state.activeMonth;ui.tab='checklist';ui.query='';ui.peopleQuery='';ui.person='all';closeModal(true);render();},'Apagar dados do grupo');}
async function demo(){if(state.people.length)throw Error('O exemplo fictício só pode ser carregado em um cadastro vazio.');const s=C.emptyState(),m=ui.month;s.activeMonth=m;s.sourceNote='Demonstração fictícia. Nenhum destes nomes representa os seus publicadores.';['Pessoa Exemplo A','Pessoa Exemplo B','Pessoa Exemplo C','Pessoa Exemplo D','Pessoa Exemplo E'].forEach((name,i)=>s.people.push({id:'demo_'+i,name,startMonth:m,endMonth:null,notes:'',roles:i===1?[{kind:'regular',start:m,end:null}]:i===2?[{kind:'auxiliary',start:m,end:m}]:[]}));s.reports[m]={demo_0:{received:true,kind:'publisher',participated:true,hours:null,studies:1,notes:'',receivedDate:null,updatedAt:null},demo_1:{received:true,kind:'regular',participated:true,hours:50,studies:2,notes:'',receivedDate:null,updatedAt:null}};await commit(st=>Object.assign(st,s),'Exemplo fictício carregado.');}
function help(){if(personalView())return modal('Como usar meu cartão',note('Em Meu cartão, escolha o mês e use o aviãozinho Enviar para conferir suas atividades. O primeiro envio conta como recebido após a confirmação na nuvem; alterações posteriores aguardam decisão do superintendente.')+note('Meus relatórios mostra somente seu histórico. Relatório não entregue não significa falta de participação.')+note('Depois do primeiro acesso com conexão, os dados já carregados podem ser usados sem internet. As alterações salvas ficam neste aparelho até sincronizar. Fechar o aplicativo preserva os dados salvos, mas não os formulários ainda não salvos. Use o estado no topo para conferir pendências ou baixar uma cópia privada.')+installButton());modal('Como usar o Em dia',`<div class="stack"><div><h3>1. Acompanhe um mês por vez</h3><p class="small muted spaced">No Checklist, escolha o mês. Toque no círculo para marcar recebido rapidamente ou em “Lançar relatório” para preencher os dados.</p></div><div><h3>2. Recebido não é participação</h3><p class="small muted spaced">O recebimento é independente da resposta “Sim/Não”. Sem dados suficientes, o registro fica em “A conferir”. Em branco significa não informado; zero precisa ser informado explicitamente.</p></div><div><h3>3. Pioneiro fixo ou temporário</h3><p class="small muted spaced">Em Publicadores → Pioneiro, cadastre um período. Sem mês final = fixo. O mesmo mês inicial e final = temporário por um mês. Para alterar só um relatório, escolha a condição no próprio lançamento.</p></div><div><h3>4. Lembretes e relatórios</h3><p class="small muted spaced">Use “Lembrar” para copiar uma mensagem; o envio é manual. Em Relatórios, gere PDF mensal, anual consolidado ou de uma pessoa, em janeiro–dezembro ou setembro–agosto.</p></div><div><h3>5. Preserve seus dados</h3><p class="small muted spaced">Em Dados, exporte backups JSON regularmente. Importar substitui os registros atuais. Use a mesma conta em outro aparelho e recarregue os dados antes de editar. Saia do sistema em aparelhos compartilhados.</p></div></div>${note('A soma anual de estudos reúne os números mensais. Ela não indica quantas pessoas diferentes estudaram durante o ano.')}${note('Não publique backups, relatórios ou arquivos que contenham nomes e registros pessoais.','warn')}${installButton()}`);}
async function changeMonth(m){if(saving||loading||adminBusy)throw Error('Aguarde a operação em andamento.');if(!C.validMonth(m)){toast('Escolha um mês válido.',true);return;}if(personalView()){
ownPerson();if(m>serviceToday().slice(0,7))throw Error('Escolha o mês atual ou um mês anterior.');
if(dirty&&!confirm('Descartar as atividades ainda não enviadas para trocar o mês?'))return;
closeModal(true);clearHours();ui.month=m;render();loadOwnHours();return;
}const token=scope(),previous=ui.month,query=ui.query;ui.month=m;ui.query='';try{await commit(s=>{s.activeMonth=m;},'');}catch(e){if(token===scope()){ui.month=previous;ui.query=query;render();}throw e;}}
async function act(action,id){
if(action==='theme-toggle'){window.EmDiaTheme?.toggle();updateHeader();return;}
if(action==='account-profile')return openAccountProfile();if(action==='account-password')return openAccountPassword();if(action==='account-password-code')return requestAccountPasswordCode();
if(action==='account-photo-remove'){requireAccess();if(saving||adminBusy)throw Error('Aguarde a operação em andamento.');if(!isOnline())throw Error('Conecte-se para alterar sua foto.');if(accountDraft){accountDraft.photoTicket++;accountDraft.preparing=false;accountDraft.avatarData=null;$('#account-photo-preview').innerHTML=accountAvatar(null);dirty=true;$('#account-photo-message').textContent='Foto removida da prévia. Toque em Salvar perfil para confirmar.';}return;}
if(action==='sync-details')return openSyncPanel();if(action==='sync-now')return requestSync({manual:true});if(action==='sync-export')return exportSyncCopy();if(action==='sync-discard')return discardSyncPending();if(action==='sign-out')return signOut();if(action==='cloud-reload')return reloadFromCloud();if(action==='recovery-copy')return recoveryCopy();
if(action==='modal-close'){if(saving||adminBusy)return;closeModal();return;}if(action==='help'){if(saving||adminBusy)throw Error('Aguarde a operação em andamento.');if(dirty&&!confirm('Descartar as alterações ainda não salvas para abrir a ajuda?'))return;return help();}
requireAccess();if(action==='personal-open')return switchPersonalView(true);if(action==='management-open')return switchPersonalView(false);if(ONLINE_ACTIONS.has(action)&&!isOnline())throw Error('Esta opção precisa de conexão. Seus dados salvos neste aparelho continuam protegidos.');if(action==='group-open')return selectGroup(id);if(saving||adminBusy)throw Error('Aguarde a operação em andamento.');
if(action==='show-groups'){requireAdmin();action='tab';id='groups';}
if(action==='tab'){
  const allowed=personalView()?['my-card','reports']:profileData.role==='admin'?['checklist','people','reviews','reports','data','groups','users']:['checklist','people','reviews','reports','data'];
  if(!allowed.includes(id))throw Error('Esta área não está disponível para seu perfil.');
  if(['users','groups'].includes(id))requireAdmin();
  if(!['groups','users'].includes(id)&&!selectedGroup)throw Error('Aguarde o carregamento dos seus dados.');
  if((dirty||failedCandidate)&&!confirm('Descartar as alterações não salvas desta tela? Baixe uma cópia antes, se precisar preservá-las.'))return;
  if(loading&&id==='groups')clearGroup();else if(loading)throw Error('Aguarde o carregamento do grupo.');
  closeModal(true);dirty=false;if(personalView()){ui.person=ownPerson().id;ui.reportScope='all';}ui.tab=id;render();window.scrollTo({top:0,behavior:'instant'});
  if(id==='users')await loadUsers();if(id==='reviews')await loadRevisions();if(personalView()&&id==='my-card'){loadOwnHours();loadOwnTimer();}return;
}
if(loading)throw Error('Aguarde o carregamento do grupo.');
if(personalView()){
  ownPerson();const allowed=['own-condition','own-send','own-send-normal','own-whatsapp','own-whatsapp-copy','annual-open','annual-refresh','annual-goal','annual-retro','annual-back','own-report','own-hours-edit','own-hours-submit','own-hours-refresh','own-timer-start','own-timer-pause','own-timer-resume','own-timer-stop','own-timer-discard','own-timer-review','own-timer-refresh','person-annual','report-mode','pdf','report-copy','report-share','prev-month','next-month'];
  if(!allowed.includes(action))throw Error('Esta ação não está disponível no seu cartão.');if(action==='prev-month'||action==='next-month')return changeMonth(C.addMonth(ui.month,action==='prev-month'?-1:1));
}else requireManager();
if(action==='personal-binding')return openPersonalBinding(id);if(action==='personal-binding-remove')return removePersonalBinding();if(action==='group-new')return newGroupForm();if(action==='users-refresh')return loadUsers();if(action==='user-new')return userForm();if(action==='user-assign')return userForm(id);
requireData();const safe=['person-annual','filter','people-filter','go-month-report','report-mode','pdf','report-copy','report-share','backup','help','revisions-refresh','revision-review','own-hours-refresh','own-timer-start','own-timer-pause','own-timer-resume','own-timer-stop','own-timer-discard','own-timer-review','own-timer-refresh','own-send','own-whatsapp','own-whatsapp-copy','annual-open','annual-refresh','annual-back'];
if(blocked&&!safe.includes(action))throw Error('Recarregue seus dados antes de enviar ou editar novamente.');
switch(action){

case 'prev-month':await changeMonth(C.addMonth(ui.month,-1));break;
case 'next-month':await changeMonth(C.addMonth(ui.month,1));break;
case 'filter':ui.filter=id;render();break;
case 'people-filter':ui.peopleScope=id;render();break;
case 'person-annual':{
const person=state.people.find(p=>p.id===id);if(!person||(personalView()&&person.id!==profileData.publisherId))throw Error('Este publicador não está disponível neste grupo.');
if(dirty&&!confirm('Descartar as alterações não salvas para abrir o relatório anual?'))break;
closeModal(true);ui.tab='reports';ui.reportMode='annual';ui.person=person.id;ui.reportScope=personalView()?'all':ui.reportScope;ui.year=Math.min(2198,Math.max(1900,Number(ui.month.slice(0,4))));ui.cycle='civil';render();window.scrollTo({top:0,behavior:'instant'});break;
}
case 'annual-open':await openOwnAnnual();break;
case 'annual-refresh':if(dirty&&!confirm('Descartar as alterações ainda não salvas para atualizar o progresso anual?'))break;closeModal(true);await loadOwnAnnual(ui.annualYear);break;
case 'annual-goal':annualGoalForm();break;
case 'annual-retro':annualRetroForm(id);break;
case 'annual-back':await act('tab','my-card');break;
case 'own-condition':ownConditionForm();break;
case 'own-send':await ownSendDialog();break;
case 'own-send-normal':ownSendNormal(id);break;
case 'own-whatsapp':ownWhatsAppForm();break;
case 'own-whatsapp-copy':if(!preparedOwnShare||preparedOwnShare.token!==scope()||preparedOwnShare.month!==ui.month)throw Error('Confira novamente o texto deste mês.');await copyText(preparedOwnShare.text);break;
case 'own-timer-start':await changeOwnTimer('start');break;
case 'own-timer-pause':await changeOwnTimer('pause');break;
case 'own-timer-resume':await changeOwnTimer('resume');break;
case 'own-timer-stop':await changeOwnTimer('stop');break;
case 'own-timer-discard':await changeOwnTimer('discard');break;
case 'own-timer-review':ownTimerForm();break;
case 'own-timer-refresh':if(dirty&&!confirm('Descartar as alterações ainda não salvas para atualizar o cronômetro e o diário?'))break;closeModal(true);await Promise.allSettled([loadOwnTimer(),loadOwnHours()]);break;
case 'own-report':ownReportForm();break;
case 'own-hours-edit':ownHoursForm(id);break;
case 'own-hours-submit':ownReportForm({useDiary:true});break;
case 'own-hours-refresh':if(dirty&&!confirm('Descartar as alterações ainda não salvas para recarregar o diário?'))break;closeModal(true);await loadOwnHours();break;
case 'revisions-refresh':await loadRevisions();break;
case 'revision-review':reviewRevisionForm(id);break;
case 'publisher-access':await publisherAccessForm(id);break;
case 'publisher-transfer':await transferPublisherForm(id);break;
case 'person-new':personForm();break;
case 'person-edit':personForm(id);break;
case 'person-remove':personRemovalOptions(id);break;
case 'person-end':personEndForm(id);break;
case 'person-resume':personResumeForm(id);break;
case 'person-delete':personDeleteForm(id);break;
case 'roles':if(dirty&&!confirm('Descartar alterações não salvas para abrir os períodos?'))break;roleManager(id);break;
case 'role-new':roleForm(id);break;
case 'role-edit':{const [pid,i]=id.split('|');roleForm(pid,Number(i));break;}
case 'role-remove':{const [pid,i]=id.split('|');if(confirm('Remover este período de pioneiro? Os relatórios já salvos não serão alterados.')){await commit(s=>{const p=s.people.find(p=>p.id===pid),old=p.roles[Number(i)];clearDeclaredConditions(p,[old]);p.roles.splice(Number(i),1);},'Período removido.');closeModal(true);roleManager(pid);}break;}
case 'role-single':$('#role-end').value=$('#role-start').value;dirty=true;break;
case 'role-fixed':$('#role-end').value='';dirty=true;break;
case 'report-edit':reportForm(id);break;
case 'quick-receive':{const p=state.people.find(p=>p.id===id),r=C.report(state,p,ui.month);r.received=true;r.receivedDate=r.receivedDate||today();r.updatedAt=new Date().toISOString();await commit(s=>{(s.reports[ui.month]||={})[id]=r;},C.missing(r).length?'Recebimento marcado. Complete os dados em “A conferir”.':'Recebimento marcado.');break;}
case 'zero-studies':$('#report-studies').value='0';dirty=true;break;
case 'reminder':reminder(id);break;
case 'copy-message':await copyText($('#message-text').value);break;
case 'share-message':await shareText($('#message-text').value,'Lembrete do relatório');break;
case 'reminder-register':await commit(s=>{const mm=s.reminders[ui.month]||={};mm[id]={at:new Date().toISOString(),count:(mm[id]?.count||0)+1};},'Lembrete registrado como enviado por você.');closeModal(true);break;
case 'copy-pending':await copyText('Relatórios pendentes de '+C.monthLabel(ui.month)+'\n\n'+C.monthly(state,ui.month,'pending').map(x=>'- '+x.p.name).join('\n'));break;
case 'go-month-report':ui.tab='reports';ui.reportMode='monthly';ui.reportScope='received';render();window.scrollTo({top:0,behavior:'instant'});break;
case 'report-mode':if(!['monthly','annual'].includes(id))throw Error('Escolha um formato de relatório válido.');ui.reportMode=id;render();break;
case 'pdf':pdfDialog();break;
case 'report-copy':await copyText(selectedText());break;
case 'report-share':await shareText(selectedText(),reportSpec().title);break;
case 'backup':await backup();break;
case 'import':$('#import-file').click();break;
case 'reset':resetDialog();break;
case 'demo':await demo();break;
case 'help':help();break;
case 'dismiss-note':await commit(s=>{s.sourceNote='';},'');break;
case 'modal-close':closeModal();break;
}}
document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el)return;e.preventDefault();const token=scope();Promise.resolve(act(el.dataset.action,el.dataset.id||'')).catch(err=>{if(token!==scope())return;if($('#modal').open)formError(err);else toast(readableError(err),true);});});
document.addEventListener('submit',async e=>{if(e.target.id==='login-form'){e.preventDefault();await submitLogin(e.target);return;}if(e.target.id==='modal-form'){e.preventDefault();if(!modalHandler||saving||loading||adminBusy)return;const token=scope();try{await modalHandler(new FormData(e.target),e.submitter);}catch(err){if(token===scope())formError(err);}}if(e.target.id==='settings-form'){e.preventDefault();if(saving||loading||adminBusy)return;const token=scope();try{const fd=new FormData(e.target);await commit(s=>{s.settings={congregation:String(fd.get('congregation')).trim(),group:selectedGroup.name,reminder:String(fd.get('reminder')).trim()};},'Configurações salvas.');}catch(err){if(token===scope())toast(err.message,true);}}});
document.addEventListener('input',e=>{if(e.target.closest('#login-form'))captureLoginDraft();if(e.target.closest('#modal-form')||e.target.closest('#settings-form'))dirty=true;if(state&&e.target.id==='check-search'){ui.query=e.target.value;$('#check-list').innerHTML=checkCards();$('#list-count').textContent=C.monthly(state,ui.month,ui.filter,ui.query).length+' publicadores';}if(state&&e.target.id==='people-search'){ui.peopleQuery=e.target.value;$('#people-list').innerHTML=peopleCards();}});
document.addEventListener('change',async e=>{const token=scope();try{const id=e.target.id,v=e.target.value;
if(id==='login-email'||id==='login-remember'||id==='login-stay'){captureLoginDraft();if(id==='login-remember'&&!e.target.checked)accessApi?.forgetRememberedEmail();return;}
if(id==='person-last-month'){requireManager();if(C.validMonth(v))$('#person-removal-effective').textContent=removalEffectiveText(v);dirty=true;return;}
if(id==='personal-binding-group'){await loadPersonalBindingPeople(v);return;}
if(id==='account-photo'){await prepareAccountPhoto(e.target.files?.[0]);return;}
if(personalView()&&['group-selector','user-group-mode','report-kind','report-person','report-scope'].includes(id))throw Error('Este campo não pode ser alterado no seu cartão.');
if(id==='annual-service-year'){const year=Number(v),previous=ui.annualYear;await openOwnAnnual(year);if(ui.annualYear===previous)e.target.value=previous;return;}if(id==='own-share-source'){ownWhatsAppForm(v);e.target.value=ownShareSourceKey;return;}if(id==='group-selector'){try{await selectGroup(v);}finally{const selector=$('#group-selector');if(selector)selector.value=selectedGroup?.id||'';}return;}if(id==='user-group-mode'){const existing=v==='existing';$('#user-existing-wrap').hidden=!existing;$('#user-new-wrap').hidden=existing;$('#user-group').required=existing;$('#user-new-group').required=!existing;dirty=true;}if(id==='active-month'||id==='report-month')await changeMonth(v);if(id==='report-scope'){ui.reportScope=v;render();}if(id==='report-cycle'){if(!['civil','service'].includes(v))throw Error('Escolha um período válido.');ui.cycle=v;render();}if(id==='report-person'){if(v!=='all'&&!state.people.some(p=>p.id===v))throw Error('Escolha um publicador deste grupo.');ui.person=v;render();}if(id==='report-year'){const n=Number(v);if(!Number.isInteger(n)||n<1900||n>2198){e.target.value=ui.year;throw Error('Informe um ano entre 1900 e 2198.');}ui.year=n;render();}if(id==='report-kind'){const pioneer=v!=='publisher';$('#hours-field').hidden=!pioneer;$('#participation-field').hidden=pioneer;dirty=true;}}catch(err){if(token===scope())toast(err.message,true);}});
$('#modal').addEventListener('cancel',e=>{e.preventDefault();closeModal();});
$('#import-file').addEventListener('change',async e=>{if(!isManager()||personalView()||!state||!account||!selectedGroup||saving||adminBusy||blocked)return;const file=e.target.files[0];e.target.value='';if(!file)return;const token=scope(),owner=account.id,groupId=selectedGroup.id;try{if(file.size>12*1024*1024)throw Error('Arquivo muito grande. Limite: 12 MB.');const raw=await file.text();if(token!==scope()||owner!==account?.id||groupId!==selectedGroup?.id||!state||saving||blocked)return;const incoming=C.parseBackup(raw);confirmImport(incoming);}catch(err){if(token===scope())toast(err.message,true);}});
window.addEventListener('beforeunload',e=>{if(saving||adminBusy||failedCandidate||dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('focus',()=>{if(accountApi&&account&&profileData&&!dirty&&!$('#modal').open)loadAccountInfo();if(offline)requestSync();if(personalView()&&state&&!saving&&!adminBusy)loadOwnTimer({quiet:true});autoRefresh();});
document.addEventListener('visibilitychange',()=>{syncTimerTick();if(document.visibilityState==='visible'){if(offline)requestSync();if(personalView()&&state&&!saving&&!adminBusy)loadOwnTimer({quiet:true});autoRefresh();}});
window.addEventListener('online',()=>{syncRetryAt=0;requestSync();if(cloud&&!dirty&&!saving&&!loading&&!adminBusy)loadCloud({quiet:true});});
window.addEventListener('offline',()=>{if(accountDialog?.kind==='profile'){const submit=$('#modal-submit');if(submit)submit.disabled=true;}updateHeader();if(account&&profileData&&!dirty&&!$('#modal').open)render();});
window.EmDiaApp={getSyncStatus:()=>account&&profileData?syncStatus():null,getState:()=>state&&account&&selectedGroup?C.clone(state):null,reportSpec:()=>state&&account&&selectedGroup?reportSpec():null,getUI:()=>({...ui,personalMode:personalView()}),getGroups:()=>account&&profileData?C.clone(groupList):[],getSelectedGroup:()=>selectedGroup?{...selectedGroup}:null,getProfile:()=>profileData?{...profileData}:null,getCloudStatus:()=>({phase:cloudPhase,saving,loading,blocked,revision:cloudRevision,adminBusy})};
window.EmDiaTheme?.subscribe(()=>updateHeader());render();initializeCloud();
})();

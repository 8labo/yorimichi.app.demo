'use strict';
const $=s=>document.querySelector(s),root=$('#root'),dlg=$('dialog'),vault='yorimichi.v5.office';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const yen=n=>'¥'+n.toLocaleString('ja-JP'),sum=a=>a.reduce((x,y)=>x+y,0);
const roles=['代表管理者','運営管理者','当日スタッフ'],titles=['ダッシュボード','イベント管理','予約管理','当日受付','会員管理','企業管理','売上管理','スタンプ管理','お知らせ管理','データ分析','スタッフ管理','システム設定'];
const rights=[titles.map((_,i)=>i),[0,1,2,3,4,6,7,8,9],[3]];
const btn=(a,t,cl='')=>`<button type="button" data-action="${a}" class="${cl}">${esc(t)}</button>`;
const field=(name,title,value='',type='text',attrs='required maxlength="100"')=>`<label>${title}<input name="${name}" value="${esc(value)}" type="${type}" ${attrs}></label>`;
const num=(name,title,v,min=0,max=10000000)=>field(name,title,v,'number','required min='+min+' max='+max);
const options=(list,val)=>list.map(([v,l])=>`<option value="${esc(v)}" ${String(val)===String(v)?'selected':''}>${esc(l)}</option>`).join('');
const select=(name,title,list,v)=>`<label>${title}<select name="${name}">${options(list.map((x,i)=>Array.isArray(x)?x:[x,x]),v)}</select></label>`;
const panel=(t,s)=>`<section class="panel"><h2>${esc(t)}</h2>${s||'該当データはありません'}</section>`;
const row=(l,r='')=>`<div class="item row"><div>${l}</div><div class="actions">${r}</div></div>`;
const stats=arr=>'<div class="stats">'+arr.map(([l,n])=>`<div class="stat">${l}<strong>${esc(n)}</strong></div>`).join('')+'</div>';
const pill=(s,w=false)=>`<span class="pill ${w?'warm':''}">${esc(s)}</span>`;
let db,user,box,key,tab=0,selected=0,revision,stream,task,timer,busy=false;
function msg(t){let out=dlg.open?dlg.querySelector('[role=alert]'):$('output');out.textContent=t;clearTimeout(timer);timer=setTimeout(()=>out.textContent='',4500)}
function modal(title,body,job,submit='保存する'){
 task=job;dlg.innerHTML=`<div class="row"><h2>${esc(title)}</h2>${btn('close','閉じる','mini')}</div><form>${body}<p role="alert"></p>${job?'<button class="primary">'+submit+'</button>':''}</form>`;
 dlg.showModal();dlg.scrollTop=0
}
dlg.onclose=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;task=null};
const enc=new TextEncoder(),dec=new TextDecoder(),rand=n=>crypto.getRandomValues(new Uint8Array(n));
const pack=a=>btoa(Array.from(new Uint8Array(a),x=>String.fromCharCode(x)).join('')),unpack=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function derive(p,salt){
 const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:unpack(salt),iterations:600000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(k,bytes){
 let iv=rand(12);return [pack(iv),pack(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,bytes))]
}
const openBox=(k,[iv,b])=>crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(iv)},k,unpack(b));
async function account(id,pass){
 const salt=pack(rand(16));return {id,salt,wrapped:await seal(await derive(pass,salt),await crypto.subtle.exportKey('raw',key))}
}
const importKey=b=>crypto.subtle.importKey('raw',b,'AES-GCM',true,['encrypt','decrypt']);
const code=n=>'YM'+String(n).padStart(6,'0');
function initial(id){
 return {staff:[{id,role:0}],events:events.map((e,i)=>({...e,rows:Array.from({length:e.n},(_,j)=>({m:code(2+(j+i*4)%19),fee:e.price,state:'予約済み'}))})),
 people:Array.from({length:20},(_,i)=>({id:code(i+1),points:1,blocked:false})),firms:[],notices:[],logs:[],settings:{price:1000,min:5,max:16,benefit:1000}}
}
const active=r=>['予約済み','受付済み'].includes(r.state),count=e=>e.rows.filter(active).length;
const gross=e=>sum(e.rows.filter(active).map(r=>r.fee)),profit=e=>gross(e)-sum(e.expense)-sum(e.rows.filter(active).map(r=>Math.round(r.fee*.036)));
const visible=e=>e.state==='公開'||(e.state==='予約公開'&&new Date(e.release+'+09:00')<=new Date());
function status(e){return !visible(e)?e.state:count(e)>=e.max?'満員':count(e)>=e.min?'開催決定':'あと'+(e.min-count(e))+'人'}
async function save(action){
 db.logs.unshift([new Date().toLocaleString('ja-JP'),user.id,action]);db.logs.length=Math.min(db.logs.length,300);
 box.body=await seal(key,enc.encode(JSON.stringify(db)));
 if(localStorage.getItem(vault)!==revision)throw Error('別の画面で更新されました。再読み込みしてください。');
 const next=JSON.stringify(box);localStorage.setItem(vault,next);revision=next;
 const list=db.events.filter(e=>['公開','予約公開'].includes(e.state)).map(({rows,expense,...e})=>({...e,mine:rows.find(r=>r.m===code(1)&&active(r))?.state,n:rows.filter(active).length}));
 localStorage.setItem(publication,JSON.stringify({list,points:db.people[0].points,notices:db.notices.filter(n=>n.live).map(n=>n.text),benefit:db.settings.benefit}));
}
function login(){
 revision=localStorage.getItem(vault);
 root.innerHTML=`<main class="login panel"><img alt="よりみち同好会" src="../assets/logo.png"><div class="eyebrow">STAFF ONLY</div><h1>${revision?'管理者ログイン':'代表管理者の初期設定'}</h1><p>このブラウザ専用です。ほかの端末には同期されません。実在する個人の情報は入力しないでください。</p><form>${field('id','スタッフID','','text','required pattern="[a-zA-Z0-9_\\-]{3,30}" placeholder="英数字・ハイフン・半角下線で3文字以上" autocomplete="username"')}${field('pass','専用パスワード（12文字以上）','','password','required minlength="12" autocomplete="'+(revision?'current-password':'new-password')+'"')}${revision?'':field('repeat','確認用パスワード','','password','required autocomplete="new-password"') }<p role="alert"></p><button class="primary">${revision?'ログイン':'初期設定を完了'}</button></form><small>この端末に暗号化して保存します。パスワード紛失やブラウザデータ削除後の復旧はできません。</small></main>`
}
async function unlock(f){
 if(!/^[a-zA-Z0-9_-]{3,30}$/.test(f.id))throw Error("IDは英数字、ハイフン、半角下線で3〜30文字です。");
 if(!revision){
  if(f.pass!==f.repeat)throw Error('確認用パスワードが一致しません。');
  key=await importKey(rand(32));box={users:[await account(f.id,f.pass)]};db=initial(f.id);user=db.staff[0];await save('初期設定')
 }else{
  try{
   box=JSON.parse(revision);let a=box.users.find(u=>u.id===f.id);
   key=await importKey(await openBox(await derive(f.pass,a.salt),a.wrapped));db=JSON.parse(dec.decode(await openBox(key,box.body)));
   user=db.staff.find(u=>u.id===f.id);if(!user)throw Error()
  }catch{throw Error('IDまたはパスワードを確認してください。')}
 }
 tab=rights[user.role][0];selected=user.assigned??0;render()
}
const list=()=>db.events.filter(e=>user.role!==2||user.assigned===e.id).sort((a,b)=>(a.iso+a.time).localeCompare(b.iso+b.time));
const eventOptions=()=>list().map(e=>[e.id,e.iso+'　'+e.title]);
const picker=()=>'<select class="pick" aria-label="対象イベント" id="pick">'+options(eventOptions(),selected)+'</select>';
const meter=e=>`<div class="meter"><small>予約 ${count(e)} / ${e.max} 人</small><progress max="${e.max}" value="${count(e)}"></progress></div>`;
const eventName=e=>`<small>${esc(e.iso)}　${esc(e.time)}　／　${cats[e.kind]}</small><b>${esc(e.title)}</b>${esc(e.place)}`;
const entry=(e,tools)=>row(eventName(e),pill(status(e),count(e)<e.min)+meter(e)+tools);
function dash(){
 let all=list().filter(visible),n=sum(all.map(count)),need=all.filter(e=>count(e)<e.min);
 return stats([['公開イベント',all.length+' 件'],['予約総数',n+' 人'],['開催判断待ち',need.length+' 件'],['会員',db.people.length+' 人']])+
 panel('開催判断待ち',need.map(e=>entry(e,btn('edit:'+e.id,'確認'))).join(''))+
 panel('開催予定',all.map(e=>entry(e,btn('desk:'+e.id,'受付へ'))).join(''))
}
function eventsTab(){return panel('日程順　／　全 '+list().length+' 件',list().map(e=>entry(e,btn('edit:'+e.id,'編集')+btn('dup:'+e.id,'複製')+btn('book:'+e.id,'名簿'))).join(''))}
function edit(e,dup){
 const s=db.settings,newItem=!e||dup;
 e=e||{title:'',time:'19:00–20:00',max:s.max,min:s.min,price:s.price,kind:0,c:2,door:true,guests:2,rows:[]};
 const [start,end]=e.time.split('–');
 modal(newItem?'イベントを作成':'イベントを編集',field('title','イベント名',e.title)+
 '<div class="form">'+field('iso','開催日',e.iso,'date')+select('kind','カテゴリー',cats.map((c,i)=>[i,c]),e.kind)+field('start','開始',start,'time')+field('end','終了',end,'time')+'</div>'+
 field('place','会場',e.place)+'<label>紹介文<textarea name="desc" required maxlength="700">'+esc(e.desc)+'</textarea></label>'+field('items','持ち物',e.items||'特になし')+
 '<div class="form">'+num('price','事前料金（円）',e.price)+select('door','当日参加（＋500円）',['可','不可'],e.door?'可':'不可')+num('min','最少催行人数',e.min,1,999)+num('max','定員',e.max,1,999)+num('guests','同伴上限',e.guests,0,99)+select('insurance','保険',['任意加入','取り扱いなし','全員加入・料金込み','全員加入・別途'],e.insurance)+select('level','運動強度',['なし','軽め','中','高'],e.level)+select('c','写真',['体育館','海辺','ヨガ','コーヒー'].map((v,i)=>[i,v]),e.c)+select('state','公開状態',['下書き','予約公開','公開','中止'],newItem?'下書き':e.state)+field('release','公開日時（日本時間）',e.release,'datetime-local','')+'</div><small>公開先はこのブラウザの一般画面です。中止にしても送金・返金は発生しません。</small>',f=>{
 if(!f.title.trim()||!f.place.trim()||f.start>=f.end||+f.min>+f.max||(!newItem&&count(e)>+f.max))throw Error('名称・会場・開始終了時刻・定員を確認してください。');
 if(f.state==='予約公開'&&(!f.release||f.release>=f.iso+'T'+f.start))throw Error('開始より前の公開日時を指定してください。');
 const target=newItem?{id:db.events.length,rows:[],expense:[0,0,0,0]}:e;
 for(const k of ['kind','c','price','guests','min','max'])f[k]=Number(f[k]);
 Object.assign(target,f,{door:f.door==='可',time:f.start+'–'+f.end,day:+f.iso.slice(-2)});
 if(newItem)db.events.push(target);selected=target.id;tab=1;return 'イベント保存　'+target.title})
}
const current=()=>list().find(e=>e.id===selected);
function roster(){
 const e=current();if(!e)return '担当イベントがありません';
 const desk=tab===3,rows=e.rows.filter(r=>!desk||active(r));
 return picker()+panel(e.title,`<div class="row">${pill(status(e))} 受付済み ${rows.filter(r=>r.state==='受付済み').length} / ${count(e)}人<div class="actions">${desk?btn('scan','QR受付','primary'):btn('add','予約を追加','primary')+btn('csv','CSV出力')}</div></div><input class="pick" id="filter" type="search" placeholder="会員番号で絞り込み">`+
 rows.map(r=>row('<b>'+esc(r.m)+'</b>'+pill(r.state)+(desk?'':'　'+yen(r.fee)),desk?(r.state==='予約済み'&&visible(e)?btn('check:'+r.m,'受付する'):''):(r.state==='待機中'?btn('promote:'+r.m,'繰り上げ'):'')+(['予約済み','待機中'].includes(r.state)?btn('cancel:'+r.m,'取り消し','red'):'')+(r.state==='取消済み'&&r.fee&&user.role===0?btn('refund:'+r.m,'返金記録'):'') )).join(''))
}
function people(){return panel('会員一覧','<input class="pick" id="filter" placeholder="会員番号で検索">'+db.people.map(p=>{
 const rows=db.events.flatMap(e=>e.rows.filter(r=>r.m===p.id&&active(r)));
 return row('<b>'+p.id+'</b>参加 '+rows.filter(r=>r.state==='受付済み').length+'回 ・ '+p.points+' スタンプ',pill(p.blocked?'停止中':'有効',p.blocked)+btn('history:'+p.id,'履歴')+(user.role===0?btn('block:'+p.id,p.blocked?'再開':'利用停止'):''))
 }).join(''))}
function sales(){
 const arr=list().filter(e=>e.state!=='下書き');
 return stats([['予約額',yen(sum(arr.map(gross)))],['経費',yen(sum(arr.map(e=>sum(e.expense))))],['概算利益',yen(sum(arr.map(profit)))],['受付人数',sum(arr.map(e=>e.rows.filter(r=>r.state==='受付済み').length))]])+
 panel('イベント別収支','<p class="sub">有効予約額から経費と決済手数料（カード3.6%想定）を差し引いた見込み額です。実際の入金とは連動しません。中止分は取消処理まで残ります。</p>'+btn('salescsv','CSV出力')+arr.map(e=>row(eventName(e),'予約 '+yen(gross(e))+' ／ 経費 '+yen(sum(e.expense))+' ／ 利益 '+yen(profit(e))+btn('cost:'+e.id,'経費入力'))).join(''))
}
function analysis(){
 const arr=list().filter(visible);
 return panel('カテゴリー別の予約率',cats.map((cat,i)=>{
 let a=arr.filter(e=>e.kind===i),n=sum(a.map(count)),m=sum(a.map(e=>e.max));
 return row(cat,`${n} / ${m} 人 <div class="meter"><progress value="${n}" max="${m||1}"></progress></div>${m?Math.round(n/m*100)+'%':'—'}`)}).join(''))+panel('企画別のキャンセル待ち',arr.map(e=>row(esc(e.title),e.rows.filter(r=>r.state==='待機中').length+' 人')).join(''))
}
function content(){
 switch(tab){
 case 0:return dash();case 1:return eventsTab();case 2:case 3:return roster();case 4:return people();
 case 5:return panel('企業別の補助残高',btn('firm','企業を追加','primary')+db.firms.map((f,i)=>row('<b>'+esc(f.name)+'</b>残高 '+yen(f.balance),btn('change:'+i,'購入・利用を記録'))).join(''));
 case 6:return sales();
 case 7:return panel('特典・付与履歴','<p>10個で '+yen(db.settings.benefit)+' 分。受付時に1個付与します。</p>'+db.people.map(p=>row(p.id+'　'+p.points+' 個',btn('points:'+p.id,'調整'))).join(''));
 case 8:return panel('ホームのお知らせ',btn('news','新規作成','primary')+db.notices.map((n,i)=>row(esc(n.text),pill(n.live?'掲載中':'非公開')+btn('toggle:'+i,n.live?'非公開にする':'掲載する'))).join(''));
 case 9:return analysis();
 case 10:return panel('スタッフと権限',btn('staff','スタッフを追加','primary')+db.staff.map((s,i)=>row('<b>'+esc(s.id)+'</b>'+roles[s.role]+(s.role===2?' ／ '+esc(db.events[s.assigned].title):''),i?btn('remove:'+i,'利用解除','red'):'')).join(''));
 case 11:return panel('初期値・特典',btn('settings','設定を編集')+'<p>新規イベント　'+yen(db.settings.price)+' ／ 定員 '+db.settings.max+'人 ／ 最少 '+db.settings.min+'人</p>10個特典 '+yen(db.settings.benefit))+panel('操作履歴（直近300件）',db.logs.map(([d,id,t])=>row(esc(d)+'　'+esc(id),esc(t))).join(''))
 }
}
function render(){
 if(!rights[user.role].includes(tab))throw Error('操作権限がありません');
 root.innerHTML=`<div class="shell"><aside><img src="../assets/logo.png" alt="よりみち同好会"><nav>${rights[user.role].map(i=>`<button data-action="tab:${i}" class="${i===tab?'active':''}"><span>${String(i+1).padStart(2,'0')}</span>${titles[i]}</button>`).join('')}</nav></aside><main><header><div>${pill(roles[user.role])}　${esc(user.id)}</div><div class="actions"><a href="../" target="_blank" rel="noopener">一般画面 ↗</a>${btn('logout','ログアウト')}</div></header><div class="eyebrow">YORIMICHI　／　運営管理</div><div class="row"><h1>${titles[tab]}</h1>${tab<2?btn('new','＋ イベント作成','primary'):''}</div><p class="sub">このブラウザ内のみで保存・集計します。実際の個人情報は入力しないでください。</p>${content()}</main></div>`;
 const nav=$('nav');nav.scrollLeft=$('.active').offsetLeft-30
}
function csv(rows){
 const text=rows.map(line=>line.map(v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}));a.download='yorimichi-'+(tab===6?'sales':'list-'+selected)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function check(id){
 const e=current(),r=e.rows.find(r=>r.m===id&&r.state==='予約済み'),p=db.people.find(p=>p.id===id);
 if(!visible(e)||!r||!p||p.blocked)throw Error('受付済み、対象外、または予約がありません。');
 r.state='受付済み';p.points++;return '受付　'+id+' ／ '+e.title
}
async function scan(){
 modal('QR受付','<video playsinline muted></video>'+field('code','会員番号を入力','YM000001'),f=>check(f.code.trim()),'受付する');
 const v=$('video');
 try{
 if(!window.BarcodeDetector)throw Error();
 const reader=new BarcodeDetector({formats:['qr_code']});
 const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
 if(!v.isConnected||!dlg.open){s.getTracks().forEach(t=>t.stop());return}
 stream=s;v.srcObject=s;await v.play();
 while(v.isConnected&&dlg.open&&stream===s){
 const hit=(await reader.detect(v))[0];
 if(hit&&/^YM\d{6}$/.test(hit.rawValue)){dlg.querySelector('input').value=hit.rawValue;break}
 await new Promise(r=>setTimeout(r,300))
 }
 }catch{if(v.isConnected)v.replaceWith('カメラが利用できない場合は番号で受付できます。')}
}
function ask(t,fn){modal(t,'<p>この操作を記録します。</p>',fn,'確定する')}
async function run(command){
 const [a,id]=command.split(':'),i=+id,e=db.events[i],p=db.people.find(x=>x.id===id),cur=current(),r=cur?.rows.find(x=>x.m===id&&['予約済み','待機中','取消済み'].includes(x.state));
 if(a==='logout')return location.reload();
 if(a==='close')return dlg.close();
 if(a==='tab'){if(!rights[user.role].includes(i))return;tab=i;render();scrollTo(0,0);return}
 if(!rights[user.role].includes(tab))return;
 const allow={new:[0,1],edit:[0,1],dup:[1],desk:[0],book:[1],check:[3],scan:[3],add:[2],cancel:[2],promote:[2],refund:[2],csv:[2],history:[4],block:[4],firm:[5],change:[5],salescsv:[6],cost:[6],points:[7],news:[8],toggle:[8],staff:[10],remove:[10],settings:[11]};
 if(!allow[a]?.includes(tab)||(['refund','block'].includes(a)&&user.role!==0))return;
 switch(a){
 case 'edit':case 'dup':case 'new':return edit(e,a==='dup');
 case 'desk':case 'book':selected=i;tab=a==='desk'?3:2;return render();
 case 'check':return check(id);
 case 'scan':scan();return;
 case 'add':return modal('予約を追加',select('id','会員番号',db.people.filter(p=>!p.blocked&&!cur.rows.some(r=>r.m===p.id&&!['返金記録済み','待機取消'].includes(r.state))).map(p=>[p.id,p.id]))+num('fee','参加費（円）',cur.price),f=>{
 if(!visible(cur)||!f.id)throw Error('公開中のイベントと会員を選択してください。');
 if(db.people.find(p=>p.id===f.id)?.blocked)throw Error('会員の利用が停止されています。');const state=count(cur)>=cur.max?'待機中':'予約済み';cur.rows.push({m:f.id,fee:+f.fee,state});return state+'　'+f.id});
 case 'cancel':return ask('予約を取り消しますか？',()=>{r.state=r.state==='待機中'?'待機取消':r.fee?'取消済み':'返金記録済み';return '取消　'+id});
 case 'refund':return ask('返金済みとして記録しますか？ 送金は行いません。',()=>{r.state='返金記録済み';return '返金記録　'+id});
 case 'promote':if(count(cur)>=cur.max||cur.rows.find(r=>r.state==='待機中')!==r||!visible(cur))throw Error('空席がある場合に先着順で繰り上げられます。');r.state='予約済み';return '繰り上げ　'+id;
 case 'csv':return csv([['イベント','会員','状態','参加費'],...cur.rows.map(r=>[cur.title,r.m,r.state,r.fee])]);
 case 'salescsv':return csv([['開催日','企画','予約額','経費','概算利益'],...list().filter(e=>e.state!=='下書き').map(e=>[e.iso,e.title,gross(e),sum(e.expense),profit(e)])]);
 case 'cost':return modal(e.title,['会場費','人件費','備品・消耗品','その他'].map((l,i)=>num('c'+i,l,e.expense[i])).join(''),f=>{e.expense=e.expense.map((_,i)=>+f['c'+i]);return '経費入力　'+e.title});
 case 'history':return modal(id,list().flatMap(e=>e.rows.filter(r=>r.m===id).map(r=>row(esc(e.title),r.state))).join('')||'履歴なし');
 case 'block':return ask('会員の利用状態を変更しますか？',()=>{p.blocked=!p.blocked;return id+(p.blocked?' 停止':' 再開')});
 case 'firm':return modal('企業を追加',field('name','企業の管理名')+num('balance','初期残高',0),f=>{db.firms.push({name:f.name,balance:+f.balance});return '企業追加　'+f.name});
 case 'change':case 'points':{
 const item=p||db.firms[i],k=p?'points':'balance';
 return modal(p?id:item.name,num('amount','増減（消費はマイナス）',0,-item[k])+field('reason','理由'),f=>{item[k]+=+f.amount;return (p?id:item.name)+' '+f.amount+' '+f.reason})}
 case 'news':return modal('お知らせを作成',field('text','一般画面の掲載文'),f=>{db.notices.unshift({text:f.text,live:false});return 'お知らせ作成'});
 case 'toggle':db.notices[i].live=!db.notices[i].live;return '掲載状態変更　'+db.notices[i].text;
 case 'staff':return modal('スタッフ追加',field('id','スタッフID','','text','required pattern="[a-zA-Z0-9_\\-]{3,30}"')+field('pass','専用パスワード（12文字以上）','','password','required minlength="12" autocomplete="new-password"')+select('role','権限',[[1,roles[1]],[2,roles[2]]],1)+select('assigned','担当イベント（当日スタッフのみ）',eventOptions()),async f=>{
 if(!/^[a-zA-Z0-9_-]{3,30}$/.test(f.id))throw Error('IDの形式を確認してください');
 if(db.staff.some(s=>s.id===f.id))throw Error('既に使われているIDです。');
 box.users.push(await account(f.id,f.pass));db.staff.push({id:f.id,role:+f.role,assigned:+f.assigned});return 'スタッフ追加　'+f.id});
 case 'remove':if(i>0)return ask('利用を解除しますか？',()=>{let [s]=db.staff.splice(i,1);box.users=box.users.filter(x=>x.id!==s.id);return '利用解除　'+s.id});break;
 case 'settings':return modal('初期値・特典',num('price','事前参加費',db.settings.price)+num('max','定員',db.settings.max,1)+num('min','最少催行人数',db.settings.min,1)+select('benefit','10個特典（円）',[500,1000],db.settings.benefit),f=>{if(+f.min>+f.max)throw Error('定員を確認してください');for(let k of Object.keys(f))db.settings[k]=+f[k];return '設定更新'})
 }
}
async function execute(fn){
 if(busy)return;busy=true;
 try{
 const action=await fn();
 if(typeof action==='string'){
 try{await save(action)}catch{alert('保存を完了できませんでした。再読み込みします。');location.reload();return}
 dlg.close();render();msg(action)
 }
 }catch(err){const el=dlg.open?dlg.querySelector('[role=alert]'):$('#root [role=alert]');if(el)el.textContent=err.message;else msg(err.message)}
 finally{busy=false}
}
document.addEventListener('submit',ev=>{ev.preventDefault();const f=Object.fromEntries(new FormData(ev.target));execute(()=>user?task(f):unlock(f))});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-action]');if(b&&user)execute(()=>run(b.dataset.action))});
document.addEventListener('change',ev=>{if(ev.target.id==='pick'){selected=+ev.target.value;render()}});
document.addEventListener('input',ev=>{if(ev.target.id==='filter')document.querySelectorAll('.item').forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(ev.target.value.trim().toLowerCase()))});
window.addEventListener('storage',e=>{if(e.key===vault)location.reload()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
login();

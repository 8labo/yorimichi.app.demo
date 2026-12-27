'use strict';
const icons=[
'M3 10L12 3l9 7v11h-6v-7H9v7H3Z',
'M17 17l5 5M19 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
'M12 21L3 12C-3 4 8 0 12 7C16 0 27 4 21 12Z',
'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18M8 16l3 2 5-4',
'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
'M4 12h16m-6-6 6 6-6 6','M6 6l12 12M6 18L18 6'];
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
let pub=null;
const findEvent=id=>events.find(e=>e.id===id);
let month=events[0]?.iso.slice(0,7)||'2027-04';
let key='yorimichi.v6.guest';
const fresh=()=>({r:{},walk:[],credit:0,likes:[],votes:[],ideas:[],visited:[]});
let data=fresh(),page=0,cat=-1,when='全日程',q='',timer;
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}
 catch{$('#save').textContent=' この環境では画面を閉じるとデータが消えます。'}
}
function toast(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2700)}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=e=>e.n;
const atDoor=e=>Number(data.walk.includes(e.id));
const paid=e=>count(e)-atDoor(e);
const dayOK=e=>e.c!==3 && !data.r[e.id] && paid(e)>=e.min && count(e)<e.max;
const fees=e=>'事前申込 '+(e.price===0?'無料':yen(e.price))+' ／ 当日申込 '+(e.door?yen(e.price+500):'不可');
const paymentLabel=e=>e.price===0&&!e.door?'支払いなし':e.payment_method==='online'?'オンライン決済（準備中）':'現地現金払い';
const stamp=e=>e.iso.replace(/^(\d+)-(\d+)-(\d+)$/,(_,y,m,d)=>y+'年'+Number(m)+'月'+Number(d)+'日')+'（'+'日月火水木金土'[new Date(e.iso+'T12:00').getDay()]+'）';
const date=e=>stamp(e)+' '+e.time;
const yen=n=>'¥'+n.toLocaleString('ja-JP');
const status=e=>count(e)>=e.max?'満員':count(e)<e.min?'あと'+(e.min-count(e))+'人で開催決定':e.max-count(e)<=2?'残り'+(e.max-count(e))+'席':'開催決定';
const photo=e=>'<div class="photo" style="--pos:'+['left top','right top','left bottom','right bottom'][e.c]+'">';
const go=(i,label,cl='link')=>'<button class="'+cl+'" data-go="'+i+'">'+label+'</button>';
const heading=(eyebrow,title)=>'<div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1>';
const detailButton=e=>'<button class="link" data-open="'+e.id+'">詳細を見る →</button>';
function card(e){
 let liked=data.likes.includes(e.id);
 return `<article class="card"><button class="fav ${liked?'selected':''}" aria-label="${esc(e.title)}を保存" aria-pressed="${liked}" data-like="${e.id}">${icon(2)}</button><button class="full" data-open="${e.id}">${photo(e)}<span class="badge">${status(e)}</span></div>
 <span class="body"><span class="link">${date(e)}</span><span style="font-size:18px">${esc(e.title)}</span><span class="small">${esc(e.place)} · ${cats[e.kind]}</span><span class="row price"><span><b style="font-size:14px">${fees(e)}</b><br><small>支払い方法：${paymentLabel(e)}</small><br><small>残り ${e.max-count(e)}席 · 運動強度 ${level(e)}</small></span>${icon(5)}</span></span></button></article>`
}
const grid=arr=>'<div class="grid">'+arr.map(card).join('')+'</div>';
const upcoming=()=>events.filter(e=>data.r[e.id]&&data.r[e.id]!=='参加済み');
const reservations=()=>upcoming().map(e=>`<div class="panel row"><div><b class="link">${data.r[e.id]}　${stamp(e)}</b><h3>${esc(e.title)}</h3><small>${e.time} · ${esc(e.place)}</small></div>${detailButton(e)}</div>`).join('');
function home(){
 return `<div class="hero"><div class="copy"><div class="eyebrow">MATSUYAMA, EHIME</div><h1>よりみちが、<br>日常をおもしろくする。</h1><p>仕事帰りや休日に、松山で楽しむ大人の活動。<br>ひとりでも、初めてでも、好きな回だけ。</p>${go(1,'イベントをさがす　'+icon(5),'primary')}</div>
 ${photo(events[0]||{c:0})}${events.length?detailButton(events[0]).replace('class="link"','class="feature"').replace('詳細を見る',()=>esc(events[0].title)):''}</div></div>
 ${failed?'<p class="note">イベントを読み込めませんでした。時間をおいて再読み込みしてください。</p>':''} ${(pub?.notices||[]).map(s=>'<div class="panel">'+esc(s)+'</div>').join('')}
 <p class="panel"><b>通常イベントの参加料金</b><br>事前申込 1,000円 ／ 当日申込 1,500円<br><small>※料金はイベントにより異なります。</small><br><b>支払い方法</b><br>${pub?.payment_method==='online'?'事前オンライン決済（準備中）':'現地現金払い'}<br><small>イベントごとの支払い方法は詳細をご確認ください。事前申込は前日23:59まで。当日申込は対象イベントに空席がある場合のみ。</small></p><div class="row head"><div><div class="eyebrow">EVENTS</div><h2>今度のよりみち</h2></div>${go(1,'すべて見る →')}</div>
 ${grid(events.slice(0,3))}${more()}<div class="panel band"><div><h3>次は、何をやってみたい？</h3>気になる企画に一票。開催の候補を一緒に選びましょう。</div>${go(5,'企画を見る →','outline')}</div><button class="link" data-action="company">企業の方へ　社内でのご案内・法人利用について →</button>`
}
function search(){
 return heading('EVENTS　/　松山','イベントをさがす')+`<div class="line"><input type="search" aria-label="イベント検索" placeholder="活動名・会場で検索" value="${esc(q)}"><select aria-label="日程を選ぶ">${['全日程','平日夜','土日'].map(w=>'<option '+(when===w?'selected':'')+'>'+w+'</option>').join('')}</select></div><div class="filters">${['すべて',...cats].map((x,i)=>'<button class="'+(cat===i-1?'on':'')+'" data-cat="'+(i-1)+'">'+x+'</button>').join('')}</div>${calendar()}<section id="results"></section>`
}
function results(){
 let arr=events.filter(e=>(!day||e.iso===day)&&(cat<0||e.kind===cat)&&(e.title+e.place+cats[e.kind]).includes(q.trim())&&(when==='全日程'||(when==='土日'?[0,6].includes(new Date(e.iso+'T12:00').getDay()):![0,6].includes(new Date(e.iso+'T12:00').getDay())&&e.time.slice(0,2)>=18)));
 $('#results').innerHTML=arr.length?grid(arr):'<div class="panel">条件に合う活動がありません。 '+go(1,'条件をクリア')+'</div>'
}
const ideas=[['ピックルボール体験',8],['砥部焼の絵付け',10],['夜のストレッチ',6],['休日の写真さんぽ',11]];
function vote(){return '<div class="list">'+heading('WISH LIST','やってみたい')+'気になる企画に投票できます。12人で日程調整へ。投票だけでは予約になりません。'+ideas.map(([name,n],i)=>{
 let on=data.votes.includes(i),total=n+Number(on);
 return `<div class="panel row"><div><h3>${name}</h3><small>${total}人が希望 · ${total>=12?'日程調整へ':'あと'+(12-total)+'人'}</small></div><button data-vote="${i}" aria-pressed="${on}" class="${on?'primary':'soft'}">${on?'✓ 投票済み':'＋ 一票'}</button></div>`
}).join('')+`<form class="panel"><h3>新しい企画を提案</h3><textarea aria-label="企画の提案" maxlength="80" required placeholder="例　水曜日の夜に卓球をしたい"></textarea><button class="primary">この端末に保存</button><p class="small">個人用のメモです。</p>${data.ideas.map(x=>'<p style="overflow-wrap:anywhere">'+esc(x)+'</p>').join('')}</form></div>`}
function my(){return heading('MY PAGE','マイページ')+idPanel()+'<h2>保存したイベント</h2>'+grid(events.filter(e=>data.likes.includes(e.id)))+(data.likes.length?'':'ハートを押すと、ここに保存されます。')+'<div class="panel">'+go(5,'気になる企画')+'　'+act('company','法人利用案内','link')+'</div>'}
function render(){
 $('nav').innerHTML=['ホーム','さがす','会員証','予約','マイページ'].map((s,i)=>go(i,i===2?cardIcon+s:icon(i)+s,page===i?'active':'')).join('');
 main.innerHTML=[home,search,member,bookings,my,vote][page]();
 if(page===1)results();qr();
}

let current=0,day=0;
const act=(action,label,cl='primary')=>'<button class="'+cl+'" data-action="'+action+'">'+label+'</button>';
function pop(title,body,cover=''){
 modal.innerHTML='<button class="close" aria-label="閉じる" data-action="close">'+icon(6)+'</button>'+cover+'<div class="inside"><h2 id="mt">'+title+'</h2>'+body+'</div>';
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function action(a){
 if(a==='close')return modal.close();
 if(a==='join')return join();
 if(a==='reserve')return confirmReservation();
 if(a==='reserve-confirm')return reserve();
 if(a==='cancel-reservation')return confirmCancel();
 if(a==='cancel-confirm')return cancelReservation();
 if(a==='member-register'){modal.close();page=2;render();return;}
 if(a==='back')return detail(current);
 if(a==='company')return pop('企業のご担当者さまへ','社内での周知は無料です。従業員の皆さまが各自で参加費を負担するほか、企業による回数券での全額補助・半額補助を予定しています。');
 return extra(a);
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn)return;
 const d=btn.dataset;
 if('go'in d){if(location.hash)history.replaceState(null,'',location.pathname);modal.close();page=+d.go;day=0;cat=-1;q='';when='全日程';render();scrollTo(0,0)}
 if('cat'in d){page=1;day=0;cat=+d.cat;render();scrollTo(0,0)}
 if('open'in d)detail(+d.open);
 if('action'in d)action(d.action);
 for(let k of ['like','vote'])if(k in d){let arr=data[k+'s'],i=+d[k],j=arr.indexOf(i);if(j<0)arr.push(i);else arr.splice(j,1);save();render();toast(j<0?(k==='like'?'マイページに保存しました':'投票しました'):'解除しました')}
});
main.oninput=ev=>{if(ev.target.type==='search'){q=ev.target.value;results()}};
main.onchange=ev=>{if(ev.target.tagName==='SELECT'){when=ev.target.value;results()}};
main.onsubmit=ev=>{ev.preventDefault();let s=$('textarea').value.trim();if(s){data.ideas.push(s);save();render();toast('端末に保存しました')}};


const cardIcon='<svg viewBox="0 0 24 24"><path d="M2 5h20v14H2zM2 10h20M6 14h4"/></svg>';
const level=e=>esc(e.level);
function bookings(){return heading('MY BOOKINGS','予約')+(!pub?.logged?'<div class="panel">予約の確認には８LABO IDでログインしてください。'+go(2,'会員証へ')+'</div>':events.filter(e=>e.mine||e.mine_cancelled).map(e=>'<div class="panel row"><div><b>'+esc(e.title)+'</b><br>'+date(e)+'<br>'+esc(e.mine||e.mine_cancelled)+(e.mine?' ／ '+yen(Number(e.mine_fee)):'')+'</div>'+detailButton(e)+'</div>').join('')||'<div class="panel">現在、予約はありません。</div>')+go(1,'イベントをさがす →')}
function bookingPanel(e){
 if(e.mine)return '<div class="panel"><b>'+esc(e.mine)+'</b><br>申込金額：'+yen(Number(e.mine_fee))+'<br>'+((e.cancel_open&&['予約済み','待機中'].includes(e.mine)&&(e.mine==='待機中'||e.payment_method!=='online'||Number(e.mine_fee)===0))?act('cancel-reservation',e.mine==='待機中'?'キャンセル待ちを取り消す':'予約をキャンセルする','outline'):'<small>オンラインでの取消対象外、または受付終了です。</small>')+'</div>';
 if(!e.booking_open)return '<p>'+ (e.payment_method==='online'&&e.price>0?'オンライン決済の準備中です。':e.door?'事前申込受付は終了しました。当日参加については運営へご確認ください。':'事前申込受付は終了しました。')+'</p>';
 if(!pub?.logged||!pub.member)return '<p>お申し込みには８LABO IDでのログインとよりみち同好会への登録が必要です。</p>'+act('member-register','会員証・利用登録へ');
 if(pub.blocked)return '<p>現在は利用を停止しています。運営へご確認ください。</p>';
 return act('reserve',count(e)>=e.max||e.waiting>0?'キャンセル待ちに申し込む':'事前申込する');
}
let cancelling=false,cancelEvent=null;
function confirmCancel(){
 const e=findEvent(current);if(!e?.cancel_open||!['予約済み','待機中'].includes(e.mine))return;
 cancelEvent=e.id;
 pop('キャンセルの確認','<b>'+esc(e.title)+'</b><p>'+date(e)+'</p><div class="panel">'+(e.mine==='待機中'?'キャンセル待ちを取り消します。支払いは発生しません。':'現地払い・無料の未決済予約を取り消します。支払い済みの金額がないため、返金・振替権利の発行はありません。')+'</div><p>取消後は予約枠が解除されます。</p>'+act('cancel-confirm','キャンセルを確定する')+act('back','戻る','outline')+'<p id="cancelInfo" role="status"></p>');
}
async function cancelReservation(){
 if(cancelling||cancelEvent===null)return;
 const id=cancelEvent,info=$('#cancelInfo'),button=$('[data-action="cancel-confirm"]');cancelling=true;button.disabled=true;
 try{
  const {data:{session}}=await platformClient.auth.getSession();if(!session||session.user.id!==authOwner)throw Error('login');
  const r=await platformClient.rpc('yorimichi_demo_api',{op:'self_cancel',body:{event:id}});
  if(r.error)throw r.error;
  cancelEvent=null;modal.close();page=3;applyFeed(r.data);toast('キャンセルが完了しました');
 }catch(err){if(info)info.textContent=err.message==='booking closed'?'イベント開始後はキャンセルできません。':'取消を確認できませんでした。再読み込みして予約一覧をご確認ください。';button.disabled=false}
 finally{cancelling=false}
}
let reserving=false,reservationQuote=null;
function confirmReservation(){
 const e=findEvent(current);if(!e?.booking_open||e.mine||!pub?.member||pub.blocked)return;
 reservationQuote={event:e.id,fee:e.price,payment_method:e.payment_method};
 pop('申込内容の確認','<b>'+esc(e.title)+'</b><p>'+date(e)+'<br>'+esc(e.place)+'</p><div class="panel">参加人数：1名（本人）<br>事前申込料金：'+yen(e.price)+'<br>支払い方法：'+(e.price===0?'支払いなし':'現地現金払い')+'</div><p>'+(count(e)>=e.max||e.waiting>0?'キャンセル待ちとなります。':'空席状況によりキャンセル待ちとなる場合があります。')+'</p><p>予約後は予約一覧からキャンセルできます。決済後の自己都合キャンセルは返金なし、振替申請は開始3時間前まで・1回限り、30日以内に次回予約する規定です。現地払いで未決済の場合は振替権利は発行されません。</p>'+act('reserve-confirm','申込を確定する')+act('back','戻る','outline')+'<p id="reserveInfo" role="status"></p>');
}
async function reserve(){
 if(reserving||!reservationQuote)return;
 const info=$('#reserveInfo'),button=$('[data-action="reserve-confirm"]');reserving=true;button.disabled=true;
 try{
  const {data:{session}}=await platformClient.auth.getSession();if(!session||session.user.id!==authOwner)throw Error('login');
  const r=await platformClient.rpc('yorimichi_demo_api',{op:'reserve',body:reservationQuote});
  if(r.error)throw r.error;
  const id=reservationQuote.event;reservationQuote=null;applyFeed(r.data);detail(id);
  toast(findEvent(id)?.mine==='待機中'?'キャンセル待ちに登録しました':'予約が確定しました');
 }catch(err){if(info)info.textContent=err.message==='price changed'?'料金または支払い方法が変更されました。再読み込みしてください。':err.message==='booking closed'?'受付期間が終了しました。':err.message==='contact office'?'取消済みの予約については運営へお問い合わせください。':'申込を確認できませんでした。再読み込みして予約一覧をご確認ください。';button.disabled=false}
 finally{reserving=false}
}
function detail(id){
 const e=findEvent(id);if(!e)return;current=id;
 pop(esc(e.title),'<b class="link">'+date(e)+'</b><br>'+esc(e.place)+'<div class="tags"><span>一人参加歓迎</span><span>初心者歓迎</span><span>運動強度 '+level(e)+'</span></div>'+esc(e.desc)+'<p>持ち物　'+esc(e.items)+'</p><b>'+status(e)+'　残り'+(e.max-count(e))+'席</b><progress max="'+e.max+'" value="'+count(e)+'"></progress>定員 '+e.max+'人 ／ 最少 '+e.min+'人<br>'+'<div class="panel"><b>参加料金</b><br>事前申込：'+(e.price===0?'無料':yen(e.price))+'<br>当日申込：'+(e.door?yen(e.price+500):'不可')+'<hr><b>支払い方法</b><br>'+paymentLabel(e)+(e.payment_method!=='online'&&(e.price>0||e.door)?'<p class="small">事前申込の場合も、イベント当日に受付で現金にてお支払いください。</p>':e.payment_method==='online'&&e.price>0?'<p class="small">オンライン決済は準備中です。</p>':'')+'</div>'+'<br>同伴上限 '+e.guests+'人 ／ 保険 '+esc(e.insurance)+bookingPanel(e)+'<div class="filters">'+act('share','共有','')+act('invite','友達を招待','')+act('ics','予定に追加','')+'</div>',photo(e)+'</div>')
}
const evURL=(e,invite)=>location.href.split(/[?#]/)[0]+'#event-'+e.id+(invite?'-invite':'');
function download(name,type,body){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function schedule(e){
 const times=e.time.split('–').map(t=>e.iso.replaceAll('-','')+'T'+t.replace(':','')+'00');
 download('yorimichi-'+e.id+'.ics','text/calendar;charset=utf-8',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//8LABO//Yorimichi//JA','BEGIN:VEVENT','UID:event-'+e.id+'@yorimichi.invalid','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;TZID=Asia/Tokyo:'+times[0],'DTEND;TZID=Asia/Tokyo:'+times[1],'SUMMARY:'+e.title,'LOCATION:'+e.place,'DESCRIPTION:よりみち同好会','END:VEVENT','END:VCALENDAR',''].join('\r\n'))
}
document.addEventListener('click',ev=>{let b=ev.target.closest('[data-day],[data-month]');if(!b)return;if(b.dataset.month){month=b.dataset.month;day=0}else day=b.dataset.day;render();if(day)$('#results').scrollIntoView()})
function extra(a){
 let e=findEvent(current);
 if(a.startsWith('report')){
 let i=+a.slice(-1);pop('活動のイメージ', '<p>'+['','集合後は二人ずつに分かれ、海沿いをのんびり歩きました。折り返し地点では、同じ景色をそれぞれのスマホで撮影。空を大きく写す人、波打ち際に近づく人。帰り道は写真を見せ合いながら歩きました。','椅子に座ったまま肩を回し、呼吸に合わせて背中を伸ばしました。最後は、仕事の合間にも続けられそうな動きを一つずつ選んでおしまいです。','同じ豆で、お湯を注ぐ速さだけを変えた二杯を用意。香りや後味を言葉にしてから、自分の好みに合わせてもう一杯をいれました。'][i]+'</p>',photo({c:i})+'</div>');return true}
 if(a==='ics'){schedule(e);return true}
 if(a==='invite'||a==='share'){
 const url=evURL(e,a==='invite'),web=/^https?:$/.test(location.protocol);
 pop(a==='invite'?'友達を招待':'イベントを共有','<p>'+esc(e.title)+'<br>'+date(e)+'</p>'+(a==='invite'?'紹介特典は初回参加後に双方へ1個。':'')+(web?'<input id="url" aria-label="共有URL" readonly value="'+esc(url)+'">'+act('copy','URLをコピー')+(navigator.share?act('native','共有メニューを開く','outline'):'')+'<a class="outline" href="https://line.me/R/share?text='+encodeURIComponent(''+e.title+' '+url)+'" target="_blank" rel="noopener">LINEで送る</a>':'<p>ファイル版では外部共有できません。公開用一式をWebサーバーに配置するとイベント別URLが使えます。</p>')+act('back','戻る','outline'));return true}
 if(a==='copy'){let el=$('#url');el.select();navigator.clipboard?.writeText(el.value).then(()=>el.after('コピーしました')).catch(()=>el.after('選択したURLをコピーしてください'));return true}
 if(a==='native'){navigator.share({title:e.title,text:''+e.title,url:$('#url').value}).catch(()=>{});return true}
}
function more(){
return '<h2 class="head">カテゴリーからさがす</h2><div class="filters">'+cats.map((x,i)=>'<button data-cat="'+i+'">'+x+'</button>').join('')+'</div><h2 class="head">活動のイメージ</h2><div class="grid">'+[1,2,3].map(i=>'<article class="card">'+photo({c:i})+'</div><div class="body"><h3>'+['','海沿いを歩く朝','深呼吸から始める週末','一杯ずつ、飲み比べ'][i]+'</h3>'+act('report'+i,'もっと読む →','link')+'</div></article>').join('')+'</div><details class="panel"><summary>初めての方へ</summary>18歳以上（高校生を除く）が対象です。入会金・年会費は無料。撮影や連絡先交換には相手の同意が必要です。営業・勧誘は禁止しています。</details>'
}
const homeURL='https://8labo.github.io/8labo.app.demo/';
let platformClient,authOwner='',failed=false;
function idPanel(){
 if(failed)return '<div class="panel">接続できませんでした。<button class="link" onclick="location.reload()">再読み込み</button></div>';
 if(!pub)return '<p>８LABO IDを確認しています…</p>';
 if(!pub.logged)return `<div class="panel"><h3>８LABO IDで利用できます</h3>８LABO公式アプリでログイン後、こちらに戻ってください。<p><a class="primary" href="${homeURL}#yorimichi">８LABOでログイン</a></p><a class="link" href="${homeURL}register.html">初めての方・本登録はこちら →</a></div>`;
 if(!pub.lab)return `<div class="panel">本人の８LABO IDが紐づいたアカウントでご利用ください。<p><a class="link" href="${homeURL}">公式アプリへ →</a></p></div>`;
 const n=Number(pub.points)||0,id=String(pub.lab).padStart(5,'0');
 let body='';
 if(pub.blocked)body='現在は利用を停止しています。運営にご確認ください。';
 else if(!pub.member){
  body=pub.eligible?`<p>年会費・入会金は無料です。登録すると共通IDとお名前がよりみちの運営管理に紐づきます。ほかのサービスの登録内容は変わりません。</p><label><input type="checkbox" id="confirmJoin"> 18歳以上で高校生ではなく、本人のIDで登録します。</label><p>${act('join','よりみち同好会に登録する')}</p><small id="joinInfo" role="status"></small>`:'18歳以上（高校生を除く）が対象です。生年月日が未登録の場合は８LABOにご確認ください。'
 }else{
  body=`<b>よりみち同好会　登録済み</b><div id="memberQR"></div><div class="row"><h3>よりみちスタンプ</h3><b>${n} 個</b></div><div class="dots">${Array.from({length:10},(_,i)=>'<span class="'+(i<n?'filled':'')+'">'+(i<n?'✓':i+1)+'</span>').join('')}</div>10個で${yen(Number(pub.benefit))}分の特典`
 }
 return `<div class="panel pass"><h2>８LABO ID　${esc(id)}</h2>${body}</div><a class="link" href="${homeURL}mypage.html">８LABO マイページへ →</a>`
}
function qr(){
 if(!$('#memberQR')||!pub?.member||pub.blocked||!window.qrcode)return;
 const img=qrcode(0,'M');img.addData('8LABO:'+String(pub.lab).padStart(5,'0'));img.make();
 const tag=new Image();tag.alt='８LABO IDのQRコード';tag.src=img.createDataURL(7,28);$('#memberQR').appendChild(tag)
}
function member(){return '<div class="list">'+heading('MEMBER PASS','会員証')+idPanel()+'</div>'}
function applyFeed(feed){
 pub=feed;
 events.splice(0,events.length,...feed.list.map(e=>({
 ...e,iso:String(e.iso),time:String(e.time),id:Number(e.id),kind:Number(e.kind),c:Number(e.c),price:Number(e.price),min:Number(e.min),max:Number(e.max),guests:Number(e.guests),n:Number(e.n)
 })).filter(e=>/^\d{4}-\d\d-\d\d$/.test(e.iso)&&/^\d\d:\d\d–\d\d:\d\d$/.test(e.time)&&cats[e.kind]).sort((a,b)=>(a.iso+a.time).localeCompare(b.iso+b.time)));
 month=events[0]?.iso.slice(0,7)||month;
 render();route()
}
async function init(){
 try{
  if(!window.supabase)throw Error();
  platformClient=window.supabase.createClient(platform.supabaseUrl,platform.supabasePublishableKey);
  const {data:{session}}=await platformClient.auth.getSession();authOwner=session?.user.id||'';
  platformClient.auth.onAuthStateChange((ev,s)=>{if((s?.user.id||'')!==authOwner)location.reload()});
  key='yorimichi.v6.'+(authOwner||'guest');
  try{data=JSON.parse(localStorage.getItem(key))||fresh()}catch{}
  const r=await platformClient.rpc('yorimichi_demo_api',{op:'feed'});
  if(r.error)throw r.error;
  applyFeed(r.data)
 }catch{failed=true;render()}
}
async function join(){
 const box=$('#confirmJoin'),info=$('#joinInfo'),button=$('[data-action="join"]');
 if(!box?.checked){if(info)info.textContent='登録条件をご確認ください。';return}
 button.disabled=true;
 try{
  const {data:{session}}=await platformClient.auth.getSession();if(session?.user.id!==authOwner)throw Error();
  const r=await platformClient.rpc('yorimichi_demo_api',{op:'join',body:{confirmed:true}});
  if(r.error)throw r.error;
  applyFeed(r.data);toast('８LABO IDで登録しました')
 }catch{info.textContent='登録できませんでした。本人情報と通信状態をご確認ください。';button.disabled=false}
}
function route(){if(location.hash==='#member'&&page!==2){page=2;render()}const m=location.hash.match(/^#event-([0-9]+)/);if(m)detail(+m[1])}
render();route();init();addEventListener('hashchange',route);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

function calendar(){
 const [y,m]=month.split('-').map(Number);
 function shift(n){let t=new Date(y,m-1+n,1);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')}
 return `<div class="panel month"><div class="row"><button data-month="${shift(-1)}">‹ 前月</button><b>${y}年 ${m}月</b><button data-month="${shift(1)}">翌月 ›</button></div><div class="days">${[...'日月火水木金土'].map(x=>'<small>'+x+'</small>').join('')}${'<i></i>'.repeat(new Date(y,m-1,1).getDay())}${Array.from({length:new Date(y,m,0).getDate()},(_,j)=>{
 const iso=month+'-'+String(j+1).padStart(2,'0');
 return events.some(e=>e.iso===iso&&(cat<0||cat===e.kind))?'<button data-day="'+iso+'" aria-pressed="'+(day===iso)+'">'+(j+1)+'</button>':'<span>'+(j+1)+'</span>'
 }).join('')}</div><button class="link" data-day="">${day?'日付を解除':'全日程'}</button></div>`
}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>toast('オフライン機能を利用できません'));

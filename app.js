'use strict';
// Demo only. The counts below represent other participants, not real registrations.
const cats=['ウェルネス','スポーツ','ラーニング','アウトドア','エクスペアリアンス','フード'];
const events=[
['仕事帰りのバドミントン',0,7,'19:30–21:00','松山市内体育館',1000,10,16,8,'ラケットは貸し出します。ペアを替えながら、短いゲームを楽しみましょう。','室内シューズ・飲み物'],
['瀬戸内を望む、朝さんぽ',1,11,'09:00–10:30','松山市・海沿いの遊歩道',1000,5,10,6,'海を眺めながら約3km。写真を撮ったりベンチで一息ついたり、ゆっくり歩く朝です。','歩きやすい靴・飲み物'],
['週末のリセットヨガ',2,17,'10:00–11:00','松山市内スタジオ',1000,11,12,6,'深呼吸から始める、やさしいマットヨガ。初めての方にも一つずつ動きを紹介します。','タオル・飲み物（マット貸出あり）'],
['はじめてのハンドドリップ',3,18,'14:00–15:30','松山市内の焙煎所',2500,8,8,5,'豆の香りを比べてから、自分で一杯。お湯の注ぎ方による味の違いも楽しめます。','手ぶらで参加できます。材料費込み'],
['座学で学ぶ、運動の始め方',0,21,'19:30–21:00','松山市内体育館',1000,6,16,8,'運動習慣の作り方を学び、自分に合う一週間の計画を作る座学です。','筆記用具'],
['海辺のスマホ写真教室',1,25,'08:30–10:00','松山市・海沿いの遊歩道',1000,7,12,6,'海辺を歩きながら、光と構図を変えてスマホで撮り比べます。','帽子・歩きやすい靴・飲み物']
].map(([title,c,day,time,place,price,n,max,min,desc,items],id)=>({id,title,c,kind:[1,3,0,5,2,4][id],day,time,place,price,n,max,min,desc,items}));
const icons=[
'M3 10L12 3l9 7v11h-6v-7H9v7H3Z',
'M17 17l5 5M19 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
'M12 21L3 12C-3 4 8 0 12 7C16 0 27 4 21 12Z',
'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18M8 16l3 2 5-4',
'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
'M4 12h16m-6-6 6 6-6 6','M6 6l12 12M6 18L18 6'];
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
const key='yorimichi.demo.v4';
const fresh=()=>({r:{},walk:[],credit:0,likes:[],votes:[],ideas:[],visited:[]});
let data=fresh(),page=0,cat=-1,when='全日程',q='',timer;
try{data=JSON.parse(localStorage.getItem(key))||fresh()}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}
 catch{$('#save').textContent=' この環境では画面を閉じるとデータが消えます。'}
}
function toast(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2700)}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=e=>e.n+Number(['予約済み','参加済み'].includes(data.r[e.id]));
const atDoor=e=>Number(data.walk.includes(e.id));
const paid=e=>count(e)-atDoor(e);
const dayOK=e=>e.c!==3 && !data.r[e.id] && paid(e)>=e.min && count(e)<e.max;
const fees=e=>e.c===3?'特別企画・事前のみ '+yen(e.price):'事前 '+yen(e.price)+'　当日 '+yen(e.price+500);
const stamp=e=>'4月'+e.day+'日（'+'日月火水木金土'[new Date(2027,3,e.day).getDay()]+'）';
const date=e=>stamp(e)+' '+e.time;
const yen=n=>'¥'+n.toLocaleString('ja-JP');
const status=e=>data.r[e.id]|| (count(e)>=e.max?'満員・キャンセル待ち':count(e)<e.min?'あと'+(e.min-count(e))+'人で開催決定':e.max-count(e)<=2?'残り'+(e.max-count(e))+'席':'開催決定');
const photo=e=>'<div class="photo" style="--pos:'+['left top','right top','left bottom','right bottom'][e.c]+'">';
const go=(i,label,cl='link')=>'<button class="'+cl+'" data-go="'+i+'">'+label+'</button>';
const heading=(eyebrow,title)=>'<div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1>';
const detailButton=e=>'<button class="link" data-open="'+e.id+'">詳細を見る →</button>';
function card(e){
 let liked=data.likes.includes(e.id);
 return `<article class="card"><button class="fav ${liked?'selected':''}" aria-label="${e.title}を保存" aria-pressed="${liked}" data-like="${e.id}">${icon(2)}</button><button class="full" data-open="${e.id}">${photo(e)}<span class="badge">${status(e)}</span></div>
 <span class="body"><span class="link">${date(e)}</span><span style="font-size:18px">${e.title}</span><span class="small">${e.place} · ${cats[e.kind]}</span><span class="row price"><span><b style="font-size:14px">${fees(e)}</b><br><small>残り ${e.max-count(e)}席 · 運動強度 ${level(e)}</small></span>${icon(5)}</span></span></button></article>`
}
const grid=arr=>'<div class="grid">'+arr.map(card).join('')+'</div>';
const upcoming=()=>events.filter(e=>data.r[e.id]&&data.r[e.id]!=='参加済み');
const reservations=()=>upcoming().map(e=>`<div class="panel row"><div><b class="link">${data.r[e.id]}　${stamp(e)}</b><h3>${e.title}</h3><small>${e.time} · ${e.place}</small></div>${detailButton(e)}</div>`).join('');
function home(){
 return `<div class="hero"><div class="copy"><div class="eyebrow">MATSUYAMA, EHIME　/　DEMO</div><h1>よりみちが、<br>日常をおもしろくする。</h1><p>仕事帰りや休日に、松山で楽しむ大人の活動。<br>ひとりでも、初めてでも、好きな回だけ。</p>${go(1,'イベントをさがす　'+icon(5),'primary')}</div>
 ${photo(events[0])}<button class="feature" data-open="0">4/7　仕事帰りのバドミントン　↗</button></div></div>
 ${upcoming().length?'<h2 class="head">予約・キャンセル待ち</h2>'+reservations():''}
 <p class="panel"><b>通常イベント<br>事前決済 1,000円　／　当日 1,500円</b><br><small>事前決済は前日23:59まで。当日は空席がある場合のみ。料金は企画によって異なります。</small></p><div class="row head"><div><div class="eyebrow">APRIL 2027</div><h2>今度のよりみち</h2></div>${go(1,'すべて見る →')}</div>
 ${grid(events.slice(0,3))}${more()}<div class="panel band"><div><h3>次は、何をやってみたい？</h3>気になる企画に一票。開催の候補を一緒に選びましょう。</div>${go(5,'企画を見る →','outline')}</div><button class="link" data-action="company">企業の方へ　社内でのご案内・法人利用について →</button>`
}
function search(){
 return heading('APRIL 2027　/　松山','イベントをさがす')+`<div class="line"><input type="search" aria-label="イベント検索" placeholder="活動名・会場で検索" value="${esc(q)}"><select aria-label="日程を選ぶ">${['全日程','平日夜','土日'].map(w=>'<option '+(when===w?'selected':'')+'>'+w+'</option>').join('')}</select></div><div class="filters">${['すべて',...cats].map((x,i)=>'<button class="'+(cat===i-1?'on':'')+'" data-cat="'+(i-1)+'">'+x+'</button>').join('')}</div>${calendar()}<section id="results"></section>`
}
function results(){
 let arr=events.filter(e=>(!day||day===e.day)&&(cat<0||e.kind===cat)&&(e.title+e.place+cats[e.kind]).includes(q.trim())&&(when==='全日程'||(when==='土日')===[0,6].includes(new Date(2027,3,e.day).getDay())));
 $('#results').innerHTML=arr.length?grid(arr):'<div class="panel">条件に合う活動がありません。 '+go(1,'条件をクリア')+'</div>'
}
const ideas=[['ピックルボール体験',8],['砥部焼の絵付け',10],['夜のストレッチ',6],['休日の写真さんぽ',11]];
function vote(){return '<div class="list">'+heading('WISH LIST','やってみたい')+'気になる企画に投票できます。12人で日程調整へ。投票だけでは予約になりません。'+ideas.map(([name,n],i)=>{
 let on=data.votes.includes(i),total=n+Number(on);
 return `<div class="panel row"><div><h3>${name}</h3><small>${total}人が希望 · ${total>=12?'日程調整へ':'あと'+(12-total)+'人'}</small></div><button data-vote="${i}" aria-pressed="${on}" class="${on?'primary':'soft'}">${on?'✓ 投票済み':'＋ 一票'}</button></div>`
}).join('')+`<form class="panel"><h3>新しい企画を提案</h3><textarea aria-label="企画の提案" maxlength="80" required placeholder="例　水曜日の夜に卓球をしたい"></textarea><button class="primary">この端末に保存</button><p class="small">試用版のため運営には送信されません。</p>${data.ideas.map(x=>'<p style="overflow-wrap:anywhere">'+esc(x)+'</p>').join('')}</form></div>`}
function historyView(){let arr=events.filter(e=>data.visited.includes(e.id));return '<div class="list">'+heading('MY ACTIVITY','よりみち記録')+'<div class="panel band"><h3>参加 '+arr.length+' 回</h3><h3>体験した分野 '+new Set(arr.map(e=>e.kind)).size+' / 6</h3></div>'+ (arr.map(e=>'<div class="panel">'+date(e)+'<h3>'+e.title+'</h3></div>').join('')||'<p>参加した活動がここに残ります。予約後に詳細画面の「当日受付を試す」で記録を体験できます。</p>')+go(1,'イベントをさがす →')+'</div>'}
function my(){return heading('MY PAGE','マイページ')+'<h2>予約・キャンセル待ち</h2>'+(reservations()||'<div class="panel">予約はありません。 '+go(1,'イベントをさがす →')+'</div>')+'<h2 class="head">保存したイベント</h2>'+(grid(events.filter(e=>data.likes.includes(e.id)))||'')+(data.likes.length?'':'ハートを押すと、ここに保存されます。')+'<div class="panel"><h3>試用版について</h3>このブラウザだけで試せます。会員登録、実際の予約や課金は発生しません。<div class="filters"><button data-action="company">法人利用案内</button><button data-action="staff">運営側の集計例</button><button data-action="reset">試用データの初期化</button></div></div>'}
function render(){
 $('nav').innerHTML=['ホーム','さがす','会員証','予約','マイページ'].map((s,i)=>go(i,i===2?cardIcon+s:icon(i)+s,page===i?'active':'')).join('');
 main.innerHTML=[home,search,member,bookings,my,vote][page]();
 if(page===1)results();
}

let current=0,day=0;
const act=(action,label,cl='primary')=>'<button class="'+cl+'" data-action="'+action+'">'+label+'</button>';
function pop(title,body,cover=''){
 modal.innerHTML='<button class="close" aria-label="閉じる" data-action="close">'+icon(6)+'</button>'+cover+'<div class="inside"><h2 id="mt">'+title+'</h2>'+body+'</div>';
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function action(a){
 if(extra(a))return;
 let e=events[current], wait=e.n>=e.max;
 if(a==='close')return modal.close();
 if(a==='company')return pop('企業のご担当者さまへ','<p><b>社内での周知だけでも歓迎です。</b><br>従業員の皆さまが各自で申し込み、参加費を負担します。企業負担はありません。</p><p>ご希望に応じて法人回数券や継続契約もご相談いただける予定です。</p><small>法人制度は企画段階です。購入・契約はできません。</small>');
 if(a==='staff')return pop('申込・出席の集計例',events.map(x=>'<p><b>'+x.title+'</b><br>申込 '+count(x)+' / '+x.max+' 人　待ち追加 '+Number(data.r[x.id]==='待機中')+' 人<br>事前決済 '+paid(x)+'人 ／ 当日参加 '+atDoor(x)+'人<br>開催判断　'+(paid(x)>=x.min?'開催決定':'あと'+(x.min-paid(x))+'人')+'（事前決済のみ）<br>自分の受付　'+(data.visited.includes(x.id)?'済':'未')+'</p>').join('')+'<small>サンプル人数とこの端末の操作のみを表示しています。</small>');
 if(a==='door' && dayOK(e))return pop('当日参加の確認',e.title+'<p>当日料金　'+yen(e.price+500)+' ／ 1名</p>当日支払いと受付のシミュレーションです。実際の請求はありません。'+act('walk','支払いと受付を試す')+act('back','戻る','outline'));
 if(a==='walk' && dayOK(e)){data.walk.push(current);data.visited.push(current);data.r[current]='参加済み';page=3;save();render();modal.close();toast('当日参加を記録しました');return}
 if(a==='reset')return pop('試用データを消去しますか？','この端末の試用予約・記録・投票・保存内容をすべて消去します。'+act('clear','初期化する','danger'));
 if(a==='confirm')return pop(wait?'キャンセル待ちの確認':'予約内容の確認','<b>'+e.title+'</b><br>'+date(e)+'<br>'+e.place+'<p>事前料金　1名　'+yen(e.price)+'</p>'+(wait?'満員のため待機登録のみです。':count(e)+1<e.min?'予約後も最少人数に達するまで開催は未確定です。':'最少催行人数に達する予定です。')+'<p class="muted">試用版のため支払いは発生しません。通知・返金処理はありません。</p>'+act('book',wait?'待機登録を試す':'事前決済と予約を試す')+act('back','詳細に戻る','outline'));
 if(a==='back')return detail(current);
 if(a==='cancel')return pop('取り消しますか？',e.title+'<br>'+date(e)+act('delete','取り消しを確定','danger')+act('back','戻る','outline'));
 if(a==='book'&&!data.r[current])data.r[current]=wait?'待機中':'予約済み';
 if(a==='delete'){if(data.r[current]==='予約済み' && !data.used?.[current])data.credit++;delete data.r[current];if(data.used)delete data.used[current]}
 if(a==='attend'&&data.r[current]==='予約済み'){data.visited.push(current);data.r[current]='参加済み';page=3}
 if(a==='clear')data=fresh();
 save();modal.close();render();
 if(a==='book')pop(wait?'キャンセル待ちに登録しました':'デモ予約が完了しました',e.title+'<br>'+date(e)+'<p>実際の申込・課金はありません。</p>'+go(3,'予約確認へ','primary'));
 else toast(a==='attend'?'活動記録に追加しました':a==='clear'?'初期化しました':'取り消しました');
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn)return;
 const d=btn.dataset;
 if('go'in d){modal.close();page=+d.go;day=0;cat=-1;q='';when='全日程';render();scrollTo(0,0)}
 if('cat'in d){page=1;day=0;cat=+d.cat;render();scrollTo(0,0)}
 if('open'in d)detail(+d.open);
 if('action'in d)action(d.action);
 for(let k of ['like','vote'])if(k in d){let arr=data[k+'s'],i=+d[k],j=arr.indexOf(i);if(j<0)arr.push(i);else arr.splice(j,1);save();render();toast(j<0?(k==='like'?'マイページに保存しました':'投票しました'):'解除しました')}
});
main.oninput=ev=>{if(ev.target.type==='search'){q=ev.target.value;results()}};
main.onchange=ev=>{if(ev.target.tagName==='SELECT'){when=ev.target.value;results()}};
main.onsubmit=ev=>{ev.preventDefault();let s=$('textarea').value.trim();if(s){data.ideas.push(s);save();render();toast('端末に保存しました')}};


const cardIcon='<svg viewBox="0 0 24 24"><path d="M2 5h20v14H2zM2 10h20M6 14h4"/></svg>';
const level=e=>['中','軽め','軽め','なし','なし','軽め'][e.id];
function more(){
 return '<h2 class="head">カテゴリーからさがす</h2><div class="filters">'+cats.map((x,i)=>'<button data-cat="'+i+'">'+x+'</button>').join('')+'</div><h2 class="head">活動レポート <small>／ 見本</small></h2><div class="grid">'+[1,2,3].map(i=>'<article class="card">'+photo(events[i])+'</div><div class="body"><small>架空の開催例　／　'+cats[events[i].kind]+'</small><h3>'+['','海沿いを歩く朝','深呼吸から始める週末','一杯ずつ、飲み比べ'][i]+'</h3>'+act('report'+i,'レポートを読む →','link')+'</div></article>').join('')+'</div><details class="panel"><summary>初めての方へ</summary>18歳以上（高校生を除く）が対象です。入会金・年会費は無料。単独申込には会員登録が必要です。募集開始までは架空の会員で操作を試せます。撮影や連絡先交換には相手の同意が必要です。営業・勧誘は禁止しています。</details>'
}
function calendar(){
 return '<div class="panel month"><div class="row"><b>2027年 4月</b><button class="link" data-day="0">'+(day?'4月'+day+'日 × 解除':'色のついた日を選択')+'</button></div><div class="days">'+[...'日月火水木金土'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(4)+Array.from({length:30},(_,j)=>{let d=j+1;return events.some(e=>e.day===d&&(cat<0||cat===e.kind))?'<button data-day="'+d+'" aria-pressed="'+(day===d)+'">'+d+'</button>':'<span>'+d+'</span>'}).join('')+'</div></div>'
}
function member(){
 let n=1+data.visited.length;
 return '<div class="list">'+heading('MEMBER PASS','会員証')+'<div class="panel pass"><b>よりみち同好会　／　体験用</b><img alt="体験用会員番号のQRコード" src="./assets/member.png">YM000001</div><div class="panel"><div class="row"><h3>よりみちスタンプ</h3><b>'+n+' / 10</b></div><div class="dots">'+Array.from({length:10},(_,i)=>'<span class="'+(i<n?'filled':'')+'">'+(i<n?'✓':i+1)+'</span>').join('')+'</div>事前登録特典 1個 ＋ 受付済み '+(n-1)+'回<br>10個で通常500円分、キャンペーン中は1,000円分。</div>振替チケット　'+data.credit+'枚（試用）</div>'
}
function bookings(){return heading('MY BOOKINGS','予約・キャンセル待ち')+(reservations()||'<p>現在の予約はありません。</p>')+historyView()}
function detail(id){
 current=id;let e=events[id],r=data.r[id],wait=e.n>=e.max;
 let cta=r==='参加済み'?'受付済み':r?(r==='予約済み'?(paid(e)>=e.min?act('attend','当日受付を試す'):'開催決定待ち'):'')+act('cancel',r==='予約済み'?'振替・取り消し':'キャンセル待ちを取り消す','outline'):act('confirm',wait?'無料でキャンセル待ちへ':'予約内容を確認');
 pop(e.title,'<b class="link">'+date(e)+'</b><br>'+e.place+'<div class="tags"><span>一人参加歓迎</span><span>初心者歓迎</span><span>運動強度 '+level(e)+'</span></div>'+e.desc+'<p>持ち物　'+e.items+'</p><b>'+status(e)+'　残り'+(e.max-count(e))+'席</b><progress max="'+e.max+'" value="'+count(e)+'"></progress>定員 '+e.max+'人 ／ 最少 '+e.min+'人<br>'+fees(e)+'<p>試用版・実際の予約や請求はありません。</p>'+cta+(dayOK(e)?act('door','当日参加を試す','outline'):'')+'<div class="filters">'+act('share','共有','')+act('invite','友達を招待','')+act('ics','予定に追加','')+'</div>',photo(e)+'</div>')
}
const evURL=(e,invite)=>location.href.split(/[?#]/)[0]+'#event-'+e.id+(invite?'-from-demo':'');
function download(name,type,body){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function schedule(e){
 const times=e.time.split('–').map(t=>'202704'+String(e.day).padStart(2,'0')+'T'+t.replace(':','')+'00');
 download('yorimichi-'+e.day+'.ics','text/calendar;charset=utf-8',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//8LABO//Yorimichi Demo//JA','BEGIN:VEVENT','UID:demo-202704'+e.day+'@yorimichi.invalid','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;TZID=Asia/Tokyo:'+times[0],'DTEND;TZID=Asia/Tokyo:'+times[1],'SUMMARY:【体験版】'+e.title,'LOCATION:'+e.place,'DESCRIPTION:架空の日程です。予約は発生しません。','END:VEVENT','END:VCALENDAR',''].join('\r\n'))
}
function extra(a){
 let e=events[current];
 if(a.startsWith('report')){
 let i=+a.slice(-1);pop('活動レポートの見本', '<b>架空の開催例です</b><p>'+['','集合後は二人ずつに分かれ、海沿いをのんびり歩きました。折り返し地点では、同じ景色をそれぞれのスマホで撮影。空を大きく写す人、波打ち際に近づく人。帰り道は写真を見せ合いながら歩きました。','椅子に座ったまま肩を回し、呼吸に合わせて背中を伸ばしました。最後は、仕事の合間にも続けられそうな動きを一つずつ選んでおしまいです。','同じ豆で、お湯を注ぐ速さだけを変えた二杯を用意。香りや後味を言葉にしてから、自分の好みに合わせてもう一杯をいれました。'][i]+'</p>'+detailButton(events[i]),photo(events[i])+'</div>');return true}
 if(a==='ics'){schedule(e);return true}
 if(a==='invite'||a==='share'){
 const url=evURL(e,a==='invite'),web=/^https?:$/.test(location.protocol);
 pop(a==='invite'?'友達を招待':'イベントを共有','<p>'+e.title+'<br>'+date(e)+'</p>'+(a==='invite'?'紹介特典は初回参加後に双方へ1個。試用版では紹介記録・付与は行いません。':'')+(web?'<input id="url" aria-label="共有URL" readonly value="'+esc(url)+'">'+act('copy','URLをコピー')+(navigator.share?act('native','共有メニューを開く','outline'):'')+'<a class="outline" href="https://line.me/R/share?text='+encodeURIComponent('【体験版】'+e.title+' '+url)+'" target="_blank" rel="noopener">LINEで送る</a>':'<p>ファイル版では外部共有できません。公開用一式をWebサーバーに配置するとイベント別URLが使えます。</p>')+act('back','戻る','outline'));return true}
 if(a==='copy'){let el=$('#url');el.select();navigator.clipboard?.writeText(el.value).then(()=>el.after('コピーしました')).catch(()=>el.after('選択したURLをコピーしてください'));return true}
 if(a==='native'){navigator.share({title:e.title,text:'【体験版】'+e.title,url:$('#url').value}).catch(()=>{});return true}
 if(a==='confirm'){
 let wait=e.n>=e.max;
 pop(wait?'キャンセル待ち':'申込内容を確認',e.title+'<br>'+date(e)+'<p>大人 1名　'+yen(e.price)+'</p>'+(wait?'登録無料。繰り上がり後に登録時の参加費を決済。':'自己都合の返金は原則なし。開始3時間前まで振替1回、元の開催日から30日間有効。主催者中止は返金か振替。')+act('book',wait?'待ち登録を試す':'事前決済を試す')+(!wait&&e.price===1000&&data.credit?act('use','振替で予約する','outline'):'')+act('back','戻る','outline'));return true}
 if(a==='cancel'&&data.r[current]==='予約済み'){
 pop('予約の取り消し',data.used?.[current]?'振替済みのため再発行はありません。':'試用では期限内として振替券を1枚発行します。標準料金の企画で試せます。', '');$('#mt').parentNode.insertAdjacentHTML('beforeend',act('delete','取り消しを確定','danger')+act('back','戻る','outline'));return true}
 if(a==='use'&&data.credit){data.credit--;data.used??={};data.used[current]=true;action('book');return true}
}
document.addEventListener('click',ev=>{let b=ev.target.closest('[data-day]');if(b){day=+b.dataset.day;render();if(day)$('#results').scrollIntoView()}})
function route(){const m=location.hash.match(/^#event-([0-5])(-from-demo)?$/);if(m){detail(+m[1]);if(m[2])$('#mt').insertAdjacentHTML('afterend','<b>友達からの招待（体験用）</b>')}}
render();route();window.addEventListener('hashchange',route);
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>toast('オフライン機能を利用できません'));

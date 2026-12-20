'use strict';
(() => {
const root=document.getElementById('app'), alertBox=document.getElementById('alert'), balance=document.getElementById('balance'), subtitle=document.getElementById('subtitle'), nav=document.getElementById('main-nav'), official=document.getElementById('official-home'),stampEffect=document.getElementById('stamp-effect');
const avatars={bear:'くま',rabbit:'うさぎ',cat:'ねこ',dog:'いぬ',ghost:'おばけ',chick:'ひよこ',crown:'クラウン',sparkle:'四芒星'};
const symbols={alien:'👽',paw:'🐾',headphones:'🎧',moon:'☾',sparkle:'✦',check:'✓',heart:'♥',crown:'♛'};
const styles={paw:'肉球',check:'チェック',sparkle:'四芒星',heart:'ハート',crown:'クラウン'};
const milestones=[7,30,50,100];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?esc(u.href):''}catch{return ''}};
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#a18ac6';
let client,state,catalog=[],prompts=[],selected=null,screen='loading',busy=false,step=0,query='',answerRecord=null,answerText='',isAdding=false,shopCategory='stamp',shopItem=null,shopOwned=false,fanFilter='all',fanProfile=null,profileReturn='dashboard',renderedScreen=null,wardrobeCategory='avatar',wardrobeMessage='', publicFans=[], fanOffset=0, fanHasMore=false, viewedProfile=null, answerReturn='dashboard', albumLimit=10, photoEpoch=0, photoURLs=[], shareRec=null, shareFrom='dashboard', shareAnswer=false, shareBlob=null, shareURL=null, shareEpoch=0;
const form={display_name:'',avatar:'bear',stamp_style:'sparkle',idol_id:null};
let manualReturn='setup',manualForm={name:'',group:'',color:'#a18ac6',x:''},linkChoice=null,linkReturn='dashboard';
const labels=['ニックネーム','アイコン','スタンプ','推し'];
function error(message){alertBox.textContent=message||'';alertBox.hidden=!message;}
function accent(color){const base=color?hex(color):'#78727e';const rgb=base.match(/\w\w/g).map(v=>parseInt(v,16)/255);const [r,g,b]=rgb;const max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;let hue=0;if(d)hue=60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4);const tint=color?'color-mix(in srgb,'+base+' 12%,white)':'#f2eff5';let dark=base;const luminance=(.2126*r+.7152*g+.0722*b);if(luminance>.55)dark='color-mix(in srgb,'+base+' 64%,#30283c)';document.documentElement.style.setProperty('--accent',dark);document.documentElement.style.setProperty('--tint',tint);document.documentElement.style.setProperty('--stamp-hue',color&&d>.07?(hue-269)+'deg':'0deg');}
function media(kind,key){if(kind==='stamp')return 'media/stamps/'+key+'.png?v=4';if(kind==='avatar')return 'media/avatars/'+key+'.png?v=4';return window.ICHE_ALL_ITEMS.find(x=>x.type===kind&&x.key===key)?.src}
function art(kind,key){const src=media(kind,key);return '<span class="art '+(kind==='stamp'?'sticker-wrap':'')+'">'+(src?'<img class="'+(kind==='stamp'?'stamp-art':'art')+'" alt="" src="'+src+'">':esc(symbols[key]||'●'))+'</span>'}
function stampImg(key){return '<img class="stamp-art" alt="" src="'+media('stamp',key)+'">'}
function personArt(avatar,frame){const item=window.ICHE_ALL_ITEMS.find(x=>x.type==='frame'&&x.key===frame);return '<span class="profile-art">'+art('avatar',avatar)+(item?(item.staticSrc?'<picture><source media="(prefers-reduced-motion: reduce)" srcset="'+item.staticSrc+'"><img class="frame-overlay" alt="" src="'+item.src+'"></picture>':'<img class="frame-overlay" alt="" src="'+item.src+'">'):'')+'</span>'}
function profileArt(){return personArt(state.avatar,state.equipped?.frame)}
function shopView(){
 accent(current()?.color_hex);subtitle.textContent='ポイントショップ';
 const categories={stamp:'スタンプ',avatar:'アイコン',frame:'アイコン枠',cheki:'チェキ枠',theme:'テーマ'};
 const list=window.ICHE_SHOP.filter(x=>x.type===shopCategory&&(!shopOwned||state.owned?.includes(x.id)));
 const isEquipped=x=>x.type==='stamp'?state.stamp_style===x.key:x.type==='avatar'?state.avatar===x.key:state.equipped?.[x.type]===x.key;
 const card=x=>'<button class="shop-item" data-action="shop-detail" data-value="'+x.id+'"><span class="shop-thumb '+x.type+'"><img src="'+x.src+'" alt="" loading="lazy"></span><b>'+esc(x.name)+'</b><small class="'+(isEquipped(x)?'equipped':'')+'">'+(isEquipped(x)?'装着中':state.owned?.includes(x.id)?'所持済み':x.price+' pt')+'</small></button>';
 let html='<div class="shop-header"><button class="secondary shop-back" data-action="shop-close">100日チャレンジに戻る</button><h2>iCHÉ. STORE</h2><span></span></div><div class="shop-wallet"><p>保有ポイント</p><strong>'+state.points.toLocaleString('ja-JP')+' <small>pt</small></strong></div><div class="shop-tabs">'+Object.entries(categories).map(([k,v])=>'<button data-action="shop-cat" data-value="'+k+'" class="'+(shopCategory===k?'active':'')+'">'+v+'</button>').join('')+'</div><div class="shop-filter"><span>'+categories[shopCategory]+'</span><button data-action="shop-owned" aria-pressed="'+shopOwned+'">'+(shopOwned?'すべて表示':'所持済みのみ')+'</button></div><div class="shop-grid">'+(list.length?list.map(card).join(''):'<p class="muted">所持しているアイテムはありません。</p>')+'</div>';
 if(shopOwned){const free=shopCategory==='stamp'?styles:shopCategory==='avatar'?avatars:null;html+='<div class="card shop-free"><h3>初期設定に戻す・変更する</h3>'+(free?'<div class="choices">'+Object.entries(free).map(([k,n])=>'<button class="choice" data-action="equip-free" data-value="'+k+'">'+art(shopCategory,k)+n+'</button>').join('')+'</div>':'<button class="secondary" data-action="equip-none">装着を外す</button>')+'</div>'}
 if(shopItem){const x=window.ICHE_SHOP.find(x=>x.id===shopItem);if(x){const own=state.owned?.includes(x.id);html+='<div class="shop-modal" role="dialog" aria-modal="true"><div class="card shop-dialog"><span class="shop-thumb '+x.type+'"><img src="'+x.src+'" alt=""></span><h3>'+esc(x.name)+'</h3><p>'+x.price+' pt</p>'+(own?'<button class="primary" data-action="shop-equip" '+(isEquipped(x)?'disabled':'')+'>'+(isEquipped(x)?'装着中':'装着する')+'</button>':'<button class="primary" data-action="shop-buy" '+(state.points<x.price?'disabled':'')+'>'+(state.points<x.price?'ポイント不足':'交換する')+'</button>')+'<button class="secondary" data-action="shop-dismiss">閉じる</button></div></div>'}}
 root.innerHTML=html;
}
function portrait(o){const url=safeUrl(o.avatar_url||o.photo_url);return url?'<img class="portrait" alt="" src="'+url+'" loading="lazy">':'<span class="portrait" aria-hidden="true">✦</span>'}
function badgeFor(days){
 const n=[100,50,30,7].find(v=>days>=v);
 if(!n)return '<span class="no-badge" aria-label="達成バッジなし">—</span>';
 const path='media/badges/DAY_'+String(n).padStart(3,'0');
 if(n===100)return '<picture class="milestone-badge"><source media="(prefers-reduced-motion: reduce)" srcset="'+path+'.png"><img src="'+path+'.webp" alt="100日達成バッジ"></picture>';
 return '<img class="milestone-badge" src="'+path+'.png" alt="'+n+'日達成バッジ">';
}
function subHeader(title,action){const label=action==='dashboard-back'?'100日チャレンジに戻る':action==='idol-open'?'推しプロフィールに戻る':profileReturn==='fans'?'ファン一覧に戻る':profileReturn==='mypage'?'マイページに戻る':'100日チャレンジに戻る';return '<div class="sub-header"><button class="secondary" data-action="'+action+'">'+label+'</button><h2>'+title+'</h2></div>'}
function idolView(){
 const o=current();if(!o){screen='dashboard';render();return}accent(o.color_hex);subtitle.textContent='推しのプロフィール';
 root.innerHTML=subHeader('アイドルプロフィール','dashboard-back')+'<div class="card idol-profile"><div class="idol-profile-photo">'+portrait(o)+'</div><h2>'+esc(o.name)+'</h2><p class="idol-color"><i style="background:'+hex(o.color_hex)+'"></i> 担当カラー</p><div class="idol-profile-stats"><div><small>累計応援日数</small><strong>'+o.total_days+'日</strong></div><div><small>連続日数</small><strong>'+o.streak+'日</strong></div>'+badgeFor(o.total_days)+'</div><button class="primary" data-action="fans-open">応援中のファンを見る</button><button class="secondary" data-action="dashboard-back">100日チャレンジに戻る</button></div>';
}
async function loadFans(reset=true){if(reset){publicFans=[];fanOffset=0}const rows=await rpc('fans',{p_idol_id:officialId(current()),p_offset:fanOffset});publicFans.push(...rows);fanOffset+=rows.length;fanHasMore=rows.length===50}
function fansView(){
 const o=current();if(!o){screen='dashboard';render();return}accent(o.color_hex);subtitle.textContent='応援中のファン';
 const valid=x=>fanFilter==='all'||x.total_days>=Number(fanFilter);
 const row=x=>'<button class="fan-row" data-action="fan-profile" data-value="'+esc(x.public_id)+'">'+personArt(x.avatar,window.ICHE_BACKEND.mapItem('frame',x.frame))+'<span class="fan-name">'+esc(x.display_name)+(x.public_id===state.public_id?'<small>あなた</small>':'')+'</span><span class="fan-days">累計 <b>'+x.total_days+'日</b><br>連続 <b>'+x.streak+'日</b></span>'+badgeFor(x.total_days)+'</button>';
 root.innerHTML=subHeader('応援中のファン','idol-open')+'<div class="fan-heading">'+portrait(o)+'<div><h2>'+esc(o.name)+'</h2><p>100日推しチャレンジ</p></div></div><div class="fan-filters">'+[['all','すべて'],['7','7日〜'],['30','30日〜'],['50','50日〜'],['100','100日〜']].map(([v,l])=>'<button class="'+(fanFilter===v?'active':'')+'" data-action="fan-filter" data-value="'+v+'">'+l+'</button>').join('')+'</div><section class="fan-section"><p class="muted">公開設定にしたファンだけを表示しています。</p>'+(publicFans.filter(valid).map(row).join('')||'<div class="card fan-empty">表示できるファンはいません。</div>')+(fanHasMore?'<button class="secondary" data-action="fans-more">さらに表示</button>':'')+'<button class="secondary" data-action="my-profile">公開設定を確認</button></section>';
}
const wardrobeCategories={avatar:'アイコン',stamp:'スタンプ',frame:'アイコン枠',cheki:'チェキ枠',theme:'UIテーマ'};
function wardrobeCurrent(type){return type==='avatar'?state.avatar:type==='stamp'?state.stamp_style:state.equipped?.[type]||'none'}
function wardrobeName(type,key){return (type==='avatar'?avatars[key]:type==='stamp'?styles[key]:null)||window.ICHE_ALL_ITEMS.find(x=>x.type===type&&x.key===key)?.name||(type==='theme'?'標準テーマ':'なし')}
function wardrobeView(){
 accent(current()?.color_hex);subtitle.textContent='マイページ';
 const type=wardrobeCategory, currentKey=wardrobeCurrent(type);
 const free=type==='avatar'?avatars:type==='stamp'?styles:null;
 const owned=window.ICHE_ALL_ITEMS.filter(x=>x.type===type&&state.owned?.includes(x.id));
 const count=Object.keys(free||{}).length+owned.length;
 const activeCard=(x,action)=>{const active=x.key===currentKey;
 return '<button class="ward-item '+(active?'selected':'')+'" data-action="'+action+'" data-value="'+esc(x.id||x.key)+'" aria-pressed="'+active+'"><span class="ward-thumb '+type+'">'+(x.key==='none'?'<span class="ward-default '+type+'">'+(type==='theme'?'標準':'なし')+'</span>':type==='avatar'||type==='stamp'?art(type,x.key):'<img src="'+x.src+'" alt="" loading="lazy">')+'</span><span class="ward-name">'+esc(x.name)+'</span>'+(active?'<small class="ward-equipped">✓ 使用中</small>':'<small class="ward-use">選択する</small>')+'</button>'};
 const freeItems=free?Object.entries(free).map(([key,name])=>({key,name})): [{key:'none',name:type==='theme'?'標準テーマ':'枠なし'}];
 const avatarLabel=wardrobeName('avatar',state.avatar), stampLabel=wardrobeName('stamp',state.stamp_style);
 let html='<section class="card ward-profile"><div class="ward-profile-row">'+profileArt()+'<div class="ward-user"><h2>'+esc(state.display_name)+'</h2><small>マイページ</small></div><div class="ward-balance"><b>'+state.points.toLocaleString('ja-JP')+'</b><small> pt</small></div></div><button class="secondary ward-public" data-action="ward-public">公開プロフィール・公開設定</button><button class="secondary ward-public" data-action="album-open">思い出アルバム</button><button class="secondary ward-public" data-action="account-open">'+(guestMode?'Google連携・引き継ぎ':'Googleアカウント設定')+'</button></section>';
 const unlisted=state.oshis.filter(o=>o.manual_unlinked);if(unlisted.length)html+='<section class="card manual-mypage"><h3>未掲載の推し</h3>'+unlisted.map(o=>'<div class="manual-link-row"><div><b>'+esc(o.name)+'</b><p class="muted">'+o.total_days+'日 · 自分だけの記録</p></div><button class="secondary" data-action="link-open" data-value="'+esc(o.idol_id)+'">正式プロフィールに紐づける</button></div>').join('')+'</section>';
 html+='<section class="card ward-section"><div class="ward-heading"><h2>着せ替え</h2><span class="ward-saved" role="status">'+esc(wardrobeMessage||'自動保存')+'</span></div><div class="ward-preview"><div class="ward-preview-cell">'+profileArt()+'<small>アイコン</small><b>'+esc(avatarLabel)+'</b></div><div class="ward-preview-cell">'+art('stamp',state.stamp_style)+'<small>スタンプ</small><b>'+esc(stampLabel)+'</b></div></div><div class="ward-summary"><span>アイコン枠 <b>'+esc(wardrobeName('frame',wardrobeCurrent('frame')))+'</b></span><span>チェキ枠 <b>'+esc(wardrobeName('cheki',wardrobeCurrent('cheki')))+'</b></span><span>テーマ <b>'+esc(wardrobeName('theme',wardrobeCurrent('theme')))+'</b></span></div><div class="ward-tabs" role="group" aria-label="アイテムの種類">'+Object.entries(wardrobeCategories).map(([k,v])=>'<button data-action="ward-cat" data-value="'+k+'" aria-pressed="'+(k===type)+'" class="'+(k===type?'active':'')+'">'+v+'</button>').join('')+'</div><div class="ward-list-heading"><h3>'+wardrobeCategories[type]+'</h3><small>'+count+' 個所持</small></div><p class="ward-help">使いたいアイテムをタップすると切り替わります。</p><h4>'+ (free?'初期アイテム':'標準設定')+'</h4><div class="ward-grid">'+freeItems.map(x=>activeCard(x,'ward-free')).join('')+'</div><h4>獲得・交換済みアイテム <small>'+owned.length+'個</small></h4>'+(owned.length?'<div class="ward-grid">'+owned.map(x=>activeCard(x,'ward-equip')).join('')+'</div>':'<div class="ward-empty">交換したアイテムがここに並びます。</div>')+'<button class="secondary ward-shop" data-action="ward-shop">ポイントショップで探す</button></section>';
 root.innerHTML=html;
}
function fanProfileView(){
 const isSelf=!fanProfile||fanProfile==='self';const sample=viewedProfile;const o=current();
 const person=isSelf?{name:state.display_name,avatar:state.avatar}:{name:sample?.display_name,avatar:sample?.avatar,frame:sample?.frame};
 if(!person.name){root.innerHTML=subHeader('ファンプロフィール','profile-back')+'<div class="card fan-empty">このプロフィールは現在非公開です。</div>';return}
 const idols=isSelf?(state.is_public?state.oshis.filter(v=>v.is_public&&!v.manual_unlinked):[]):(sample?.oshis||[]);
 const cards=idols.map(v=>'<div class="fan-oshi-card">'+portrait(v)+'<b>'+esc(v.name)+'</b><small>累計 '+v.total_days+'日</small><small>連続 '+v.streak+'日</small>'+badgeFor(v.total_days)+'</div>').join('');
 accent(o?.color_hex);subtitle.textContent='公開ファンプロフィール';
 let html=subHeader('ファンプロフィール','profile-back')+'<div class="card fan-profile"><div class="fan-person">'+(isSelf?profileArt():personArt(person.avatar,window.ICHE_BACKEND.mapItem('frame',person.frame)))+'<div><h2>'+esc(person.name)+'</h2><p class="muted">'+(isSelf?(state.suspended?'利用停止中':state.admin_hidden?'運営により公開停止中':state.is_public?'公開プロフィールのプレビュー':'現在は非公開'):'公開プロフィール')+'</p></div></div><h3>公開中の推し</h3>'+(cards?'<div class="fan-gallery">'+cards+'</div>':'<p class="muted">公開設定を有効にした推しだけがここに表示されます。</p>')+'</div>';
 if(isSelf&&guestMode)html+='<div class="card privacy-settings"><h3>公開設定</h3><p class="muted">プロフィールを公開するにはGoogle連携が必要です。</p><button class="primary" data-action="account-open">Google連携へ</button></div>';
 if(isSelf&&!guestMode)html+='<div class="card privacy-settings"><h3>公開設定</h3>'+(state.suspended?'<p class="notice" role="status">利用停止中のため、公開設定は変更できません。記録は保持されます。</p>':state.admin_hidden?'<p class="notice" role="status">運営によってプロフィールの公開を一時停止しています。自分の記録・ポイントは引き続き利用できます。</p>':'')+'<p class="muted">名前・アイコン・累計日数・連続日数・達成バッジのみ公開対象。回答や写真は表示されません。プロフィールと推しごとの公開設定はいつでも変更できます。</p><button class="privacy-switch" data-action="public-global" aria-pressed="'+!!state.is_public+'"><span>プロフィールを公開</span><b>'+ (state.is_public?'ON':'OFF')+'</b></button>'+state.oshis.filter(v=>!v.manual_unlinked).map(v=>'<button class="privacy-switch" data-action="public-oshi" data-value="'+esc(v.idol_id)+'" aria-pressed="'+!!v.is_public+'"><span>'+esc(v.name)+' の応援記録</span><b>'+ (v.is_public?'ON':'OFF')+'</b></button>').join('')+'</div>';
 root.innerHTML=html;
}
function current(){return state?.oshis?.find(o=>o.idol_id===selected)}
function sync(s){state=s;if(s?.registered){selected=s.oshis.some(o=>o.idol_id===selected)?selected:s.oshis[0]?.idol_id;balance.hidden=false;balance.textContent=s.points.toLocaleString('ja-JP')+' pt'}else{balance.hidden=true;selected=null}}
async function rpc(name,args={}){return window.ICHE_BACKEND.rpc(client,name,args)}
function showProblem(e){console.warn('challenge operation failed',e?.code||e?.name||'error');const msg=String(e?.message||'');error(/session_changed|ログインし直してください/i.test(msg)?'ログイン状態が変わりました。ページを再読み込みしてください。':/account_suspended/i.test(msg)?'利用停止中です。記録の確認はできますが、新しい操作はできません。':/image_size_invalid/i.test(msg)?'画像は15MB以下の写真を選んでください。':/image_decode_failed|image_format_invalid|image_encode_failed/i.test(msg)?'画像を読み込めませんでした。JPEG・PNGなどの写真を選び直してください。':/manual_identity_mismatch/i.test(msg)?'登録した推しの名前・グループ・Xが一致しません。':/official_already_registered|manual_already_registered/i.test(msg)?'その推しはすでに登録されています。':/manual_already_linked/i.test(msg)?'この推しはすでに紐づけ済みです。':/invalid_manual_oshi/i.test(msg)?'推しの入力内容を確認してください。':/manual_not_public/i.test(msg)?'未掲載の推しは公開できません。':/username_taken|name_taken|duplicate/i.test(msg)?'このユーザーネームはすでに使われています。別の名前にしてください。':/invalid_name|invalid_display_name/i.test(msg)?'ユーザーネームを1〜24文字で入力してください。':/anonymous|captcha/i.test(msg)?'匿名ログインの準備が整っていません。公開までお待ちください。':/unavailable|not_published/i.test(msg)?'この推しは現在選択できません。':/limit|maximum/i.test(msg)?'推しは3人まで登録できます。':'通信または操作に失敗しました。時間をおいてもう一度お試しください。')}
async function run(fn){if(busy)return;busy=true;error('');root.setAttribute('aria-busy','true');root.querySelectorAll('button').forEach(x=>x.disabled=true);try{await fn()}catch(e){if(/username_taken/.test(String(e?.message))&&screen==='setup')step=0;showProblem(e)}finally{busy=false;root.removeAttribute('aria-busy');render()}}
async function loadCatalog(){const {data,error}=await client.from('iche_idols').select('id,name,color_hex,photo_url,avatar_url,idol_x,iche_groups!inner(name,published)').eq('published',true).eq('iche_groups.published',true).order('name').limit(1000);if(error)throw error;catalog=data||[]}
function actions(primary,back=true,disabled=false){return '<button class="primary" data-action="next" '+(disabled?'disabled':'')+'>'+primary+'</button>'+(back?'<button class="secondary" data-action="prev">戻る</button>':'')}
function officialId(o){return o.manual_unlinked?null:o.official_id||o.idol_id}
function groupName(o){return o?.iche_groups?.name||''}
function normName(v){return String(v??'').normalize('NFKC').trim().toLowerCase()}
function xHandle(v){return String(v??'').trim().replace(/^(https?:\/\/)?(www\.)?(x\.com|twitter\.com)\//i,'').split('?')[0].split('/')[0].replace(/^@/,'').toLowerCase()}
function matchingCatalog(){const registered=new Set(state?.oshis?.map(officialId)||[]);return catalog.filter(o=>!registered.has(o.id)&&(normName(o.name).includes(normName(query))||normName(groupName(o)).includes(normName(query))))}
function idolPicker(){return '<input class="field" id="search" placeholder="アイドル名・グループ名で検索" aria-label="推しの名前で検索" value="'+esc(query)+'"><div class="idol-list" id="idol-list">'+idolChoices(matchingCatalog())+'</div><div class="manual-entry"><p>推しがまだアイチェに掲載されていない？</p><button class="secondary" data-action="manual-open">＋ 推しを自分で登録する</button></div>'}
function idolChoices(list){return list.length?list.map(o=>'<button class="choice '+(form.idol_id===o.id?'selected':'')+'" data-action="idol" data-value="'+esc(o.id)+'" aria-pressed="'+(form.idol_id===o.id)+'">'+portrait(o)+'<span>'+esc(o.name)+(groupName(o)?'<small class="manual-group-name">'+esc(groupName(o))+'</small>':'')+'</span></button>').join(''):'<p class="muted">該当するアイドルが見つかりません。</p>'}
function manualView(){accent(null);subtitle.textContent='未掲載の推しを登録';root.innerHTML='<div class="card"><h2 class="step-title">推しを自分で登録する</h2><p class="muted">未掲載でもチャレンジを始められます。正式掲載後に記録を引き継げます。</p><div class="manual-fields"><label>アイドル名（必須）<input class="field" id="manual-name" maxlength="60" value="'+esc(manualForm.name)+'" placeholder="推しの名前"></label><label>グループ名（任意）<input class="field" id="manual-group" maxlength="80" value="'+esc(manualForm.group)+'" placeholder="グループ名"></label><label>担当カラー<input class="field manual-color" type="color" id="manual-color" value="'+hex(manualForm.color)+'"></label><label>Xアカウント（任意）<input class="field" id="manual-x" maxlength="150" value="'+esc(manualForm.x)+'" placeholder="@username またはプロフィールURL" autocapitalize="none"></label></div><p class="notice">未掲載の推しは自分だけの記録です。正式プロフィールに紐づけるまで、ファン一覧には表示されません。</p>'+stampRule()+'<button class="primary" data-action="manual-confirm">'+(manualReturn==='setup'?'チャレンジを始める':'追加する')+'</button><button class="secondary" data-action="manual-back">戻る</button></div>'}
function linkCandidates(o){const other=new Set(state.oshis.filter(x=>x.idol_id!==o.idol_id).map(officialId));return catalog.filter(x=>!other.has(x.id)&&((o.manual_x&&xHandle(x.idol_x)===o.manual_x)||(normName(x.name)===normName(o.name)&&(!o.manual_group||normName(groupName(x))===normName(o.manual_group))&&(!o.manual_x||!xHandle(x.idol_x)))))}
function linkView(){const o=current();if(!o?.manual_unlinked){screen=linkReturn;render();return}accent(o.color_hex);subtitle.textContent='正式プロフィールに紐づけ';const matches=linkCandidates(o);root.innerHTML='<div class="card"><h2 class="step-title">正式プロフィールに紐づける</h2><div class="hero">'+portrait(o)+'<div><h3>'+esc(o.name)+'</h3><p class="muted">'+esc(o.manual_group||'未掲載の推し')+' · '+o.total_days+'日</p></div></div><p class="muted">同じ名前・グループまたはXアカウントの掲載済みアイドルから選んでください。記録・ポイント・写真は引き継ぎます。</p><div class="idol-list">'+(matches.length?matches.map(x=>'<button class="choice '+(linkChoice===x.id?'selected':'')+'" data-action="link-select" data-value="'+esc(x.id)+'" aria-pressed="'+(linkChoice===x.id)+'">'+portrait(x)+'<span>'+esc(x.name)+'<small class="manual-group-name">'+esc(groupName(x))+'</small>'+(x.idol_x?'<small class="manual-group-name">@'+esc(xHandle(x.idol_x))+'</small>':'')+'</span></button>').join(''):'<p class="notice">一致する掲載済みアイドルが見つかりません。掲載後にもう一度お試しください。</p>')+'</div><button class="primary" data-action="link-confirm" '+(!linkChoice?'disabled':'')+'>この推しに紐づける</button><button class="secondary" data-action="link-back">戻る</button></div>'}

function nameStatus(){
 const raw=form.display_name;const code=window.ICHE_NAME_RULES.check(raw);
 return {code,text:!raw.trim()?'1〜24文字で入力してください。':code==='name_taken'?'この名前はすでに使用されています。':code==='available'?'入力形式はOKです。登録時に重複を確認します。':'使用できない文字が含まれているか、24文字を超えています。'};
}
function nameFeedback(){const n=nameStatus();return '<p id="name-feedback" class="name-feedback '+n.code+'" role="status">'+esc(n.text)+'</p>'}
function stampRule(){return '<aside class="stamp-rule"><span class="rule-icon" aria-hidden="true">!</span><div><strong>スタンプは1日1人まで</strong><p>推しを最大3人登録できますが、スタンプは1日につき1人だけに押せます。</p></div></aside>'}

let guestMode=false;
let accountUser=null,accountMode='link',accountStage='email',accountEmail='',accountOwner=null,accountNotice='',withdrawConfirm=false;
function clearAccountForm(){accountStage='email';accountEmail='';accountOwner=null;accountNotice='';withdrawConfirm=false}

function accountView(){accent(current()?.color_hex);subtitle.textContent='アカウント設定';if(withdrawConfirm){root.innerHTML='<section class="card account-card"><h2>本当に退会しますか？</h2><p>100日推しチャレンジのスタンプ・日数・ポイント・アイテム・回答・写真・プロフィールを削除します。元に戻すことはできません。</p><p class="muted">Googleアカウント自体、端末の図鑑やDear.、SNS等に共有済みの画像、基盤のログは削除されません。</p><label for="withdraw-confirmation">確認のため「退会」と入力してください。</label><input class="field" id="withdraw-confirmation" autocomplete="off" maxlength="2" placeholder="退会"><button class="secondary" style="color:#a52c40;border-color:#c98994" data-action="withdraw-confirm">記録を削除して退会する</button><button class="primary" data-action="withdraw-cancel">退会せず戻る</button></section>';return}root.innerHTML='<section class="card account-card"><h2>Google アカウント</h2>'+(guestMode?'<p class="account-ready">ゲスト利用中</p><p>Googleを連携すると、今までのスタンプ・ポイント・アイテム・思い出を引き継げます。公開プロフィールも使えるようになります。</p><p class="muted">ブラウザーのデータを消す前に連携してね。すでに別のアイチェアカウントに連携したGoogleアカウントは統合できません。</p><button class="social-button social-google" data-action="google-link"><span class="social-mark" aria-hidden="true">G</span><span>Googleを連携する</span></button>':'<p class="account-ready">✓ Googleでログイン中</p><p>同じGoogleアカウントで再ログインすると記録とアイテムを引き継げます。</p><button class="secondary" data-action="account-signout">ログアウト</button>')+'<button class="secondary" data-action="account-back">マイページに戻る</button><button class="secondary" style="color:#a52c40" data-action="withdraw-open">退会・記録を削除</button></section>';}
function loginView(){accent(null);subtitle.textContent='推しとすごす、100日の記録。';root.innerHTML='<section class="card account-card"><h2>100日チャレンジを始める</h2><p>まずは気軽に推しとの毎日を記録しよう。</p><button class="primary" data-action="guest-start">ログインせずに始める</button><p class="muted">ゲストでもスタンプ・ポイント・ショップを使えます。後からGoogle連携できます。</p><button class="social-button social-google" data-action="google-login"><span class="social-mark" aria-hidden="true">G</span><span>Googleでログイン</span></button><p class="muted">登録済みの方は同じGoogleアカウントでログインしてください。</p><p class="muted"><a href="https://iche-jp.pages.dev/?policy=terms">利用規約</a> ／ <a href="https://iche-jp.pages.dev/?policy=privacy">プライバシーポリシー</a></p></section>';}
function accountInputEmail(){const field=document.getElementById('account-email');const value=field?.value.trim()||'';if(!field?.checkValidity()||!value||value.length>254){error('正しいメールアドレスを入力してください。');return null}return value}
function accountProblem(e){const code=e?.code||'',msg=String(e?.message||'');error(/withdraw_admin_protected/.test(msg)?'管理者アカウントはこの画面から退会できません。':/withdraw_other_data/.test(msg)?'別のアイチェ機能のデータがあるため、公式X（@iche_official）へお問い合わせください。':/withdraw_auth|withdraw_missing/.test(msg)?'アカウントの状態を確認できません。ページを開き直してください。':/withdraw_photo_pending|withdraw_failed|withdraw_not_prepared/.test(msg)||e?.name==='AbortError'&&withdrawConfirm?'退会の完了を確認できませんでした。ページを開き直し、記録が残っていればもう一度退会してください。':/social_email_conflict|email_exists|user_already_exists|identity_already_exists|already (?:been registered|registered|exists)/i.test(msg+' '+code)?'このGoogleアカウントはすでに別のアイチェアカウントに登録されています。別のGoogleアカウントを選んでください。':/social_provider_failed/.test(msg)?'Google認証を完了できませんでした。Safariで開き直してお試しください。':/session_changed/.test(msg)?'ログイン状態が変わりました。ページを開き直してください。':/anonymous_provider_disabled/.test(code+' '+msg)?'ゲスト利用は準備中です。Googleログインは利用できます。':/social_cancelled/.test(msg)?'認証を中断しました。もう一度お試しください。':/social_missing_flow/.test(msg)?'連携を開始したブラウザーでやり直してください。':/social_identity_mismatch|identity_already_exists/.test(msg+' '+code)?'アカウントの連携を確認できませんでした。別のユーザーに連携済みの場合は統合できません。':/social_unavailable/.test(msg)?'現在準備中です。':/recovery_account_changed/.test(msg)?'現在のアカウントが変わっています。画面を閉じて確認してください。':/recovery_no_profile/.test(msg)?'引き継げる100日チャレンジの記録を確認できませんでした。':/recovery_not_confirmed/.test(msg)?'メールの確認が完了していません。入力内容を確認してください。':/recovery_captcha|captcha/i.test(msg)?'認証チェックを完了してから送信してください。':/recovery_already_linked/.test(msg)?'すでに引き継ぎ設定がされています。画面を開き直してください。':/rate_limit/.test(code)||e?.status===429?'時間をおいてからもう一度送信してください。':/otp_expired|invalid_otp|validation_failed/.test(code)?'認証コードが無効か期限切れです。再送してお試しください。':'操作を完了できませんでした。認証情報・通信状態を確認してください。')}
async function accountRun(fn){if(busy)return;busy=true;error('');root.setAttribute('aria-busy','true');root.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){accountProblem(e)}finally{busy=false;root.removeAttribute('aria-busy');render()}}

function setupView(){accent(null);subtitle.textContent='推しとすごす、100日の記録。';let html='<div class="steps">'+labels.map((l,i)=>'<span class="'+(i===step?'active':'')+'"><b>'+ (i<step?'✓':i+1)+'</b>'+l+'</span>').join('')+'</div><div class="card">';
if(step===0)html+='<h2 class="step-title">ニックネームを設定</h2><p class="muted center">他の人と被らないユーザーネームを設定してね。</p><input id="nickname" class="field" aria-label="ニックネーム" maxlength="24" value="'+esc(form.display_name)+'" placeholder="ニックネーム" aria-describedby="name-feedback">'+nameFeedback()+'<p class="privacy">'+(guestMode?'ゲストの記録はこのブラウザーから利用できます。Google連携で引き継げます。':'記録はGoogleアカウントで引き継げます。')+'プロフィールは初期状態では非公開です。</p>'+actions('つぎへ',false,nameStatus().code!=='available');
if(step===1)html+='<h2 class="step-title">アイコンを選ぶ</h2><div class="choices">'+Object.entries(avatars).map(([k,n])=>'<button class="choice '+(form.avatar===k?'selected':'')+'" data-action="avatar" data-value="'+k+'" aria-pressed="'+(form.avatar===k)+'">'+art('avatar',k)+n+'</button>').join('')+'</div>'+actions('つぎへ');
if(step===2)html+='<h2 class="step-title">スタンプを選ぶ</h2><p class="muted center">カレンダーに貼るスタンプ。</p><div class="choices stamp-choices">'+Object.entries(styles).map(([k,n])=>'<button class="choice '+(form.stamp_style===k?'selected':'')+'" data-action="style" data-value="'+k+'" aria-pressed="'+(form.stamp_style===k)+'">'+art('stamp',k)+n+'</button>').join('')+'</div>'+actions('つぎへ');
if(step===3)html+='<h2 class="step-title">推しを選ぶ</h2><p class="muted center">あとから3人まで追加できます。</p>'+stampRule()+idolPicker()+actions('チャレンジを始める',true,!form.idol_id);
root.innerHTML=html+'</div>'+(step===0?'<button class="secondary" data-action="setup-signout">'+(guestMode?'Googleログインを選び直す':'別のGoogleアカウントでログイン')+'</button>':'')}
function addView(){accent(null);subtitle.textContent='推しを追加する';root.innerHTML='<div class="card"><h2 class="step-title">推しを追加する</h2>'+stampRule()+idolPicker()+'<button class="primary" data-action="add-confirm" '+(!form.idol_id?'disabled':'')+'>追加する</button><button class="secondary" data-action="cancel">100日チャレンジに戻る</button></div>'}
function calendar(o){const total=o.total_days||0;const stamps=new Map(state.stamps.filter(s=>s.idol_id===o.idol_id).map(s=>[s.day,s]));return '<div class="calendar" aria-label="100日のスタンプ記録">'+Array.from({length:100},(_,i)=>{const n=i+1,s=stamps.get(n);return '<div class="cell '+(s?'done ':'')+(milestones.includes(n)?'mile ':'')+(n===total+1?'next':'')+'" aria-label="'+n+'日目'+(s?' 記録済み':'')+'">'+(s?stampImg(s.style):'')+'<span>'+n+'</span></div>'}).join('')+'</div>'}
function guideView(){
 const first=screen==='tutorial';
 accent(current()?.color_hex);
 subtitle.textContent=first?'はじめての100日チャレンジ':'困ったときはここをチェック';
 const basics=[
  ['stamp','毎日スタンプを押す','推しを選んで、毎日1回スタンプ。推しは最大3人、スタンプはそのうち1人だけ。'],
  ['memory','今日のお題を楽しむ','回答やお気に入りのチェキを残そう。どちらも任意で、自分だけの思い出に。'],
  ['reward','ポイントで着せ替え','スタンプや連続記録でポイントを集めて好きなアイテムに交換。マイページから着せ替えよう。']
 ];
 const illustrations={stamp:stampImg(state.stamp_style),memory:'<span aria-hidden="true">♡</span>',reward:'<span aria-hidden="true">✦</span>'};
 const cards=basics.map(([key,title,description])=>'<li class="guide-item"><div class="guide-icon '+key+'" aria-hidden="true">'+illustrations[key]+'</div><div><h3>'+title+'</h3><p>'+description+'</p></div></li>').join('');
 const faqs=[
  ['何時にスタンプがリセットされる？','毎日、日本時間の0時に次のスタンプが押せるようになります。押せなかった日は連続日数が途切れますが、累計日数とこれまでの記録は残ります。'],
  ['推しを追加したい・まだ掲載されていない','チャレンジ上部の「＋」から最大3人まで登録できます。未掲載の推しは「推しを自分で登録する」から登録し、正式掲載後に同じアイドルへ紐づけられます。'],
  ['ポイントや交換したアイテムはどこ？','ポイントショップで交換し、マイページの着せ替えから装着・変更できます。7日・30日・50日・100日の節目では特別なお題や達成バッジも楽しめます。'],
  ['Xに共有したい','スタンプ完了画面や当日のチャレンジ画面から共有画像を作れます。回答を載せるかは自分で選べます。思い出写真は共有画像に含まれません。'],
  ['思い出をもう一度見たい','「思い出アルバムを見る」から過去のお題・回答・写真を見たり編集したりできます。'],
  ['公開プロフィール・ファン一覧は？','Google連携後、マイページの公開設定からプロフィールと推しごとの公開を有効にできます。ユーザー名、アイコン、日数、バッジなどが公開されます。回答や写真は非公開です。未掲載の推しは正式掲載に紐づけるまで非公開です。'],
  ['機種変更やブラウザのデータ削除が心配','ゲストのままでも遊べますが、記録を引き継ぐためにマイページのアカウント設定からGoogle連携しておきましょう。']
 ];
 root.innerHTML='<section class="card guide-card"><h2>'+(first?'準備完了！':'100日チャレンジの使い方')+'</h2>'+(first?'<p class="guide-intro">推しとの100日を楽しもう。</p>':'')+'<ul class="guide-list">'+cards+'</ul>'+(first?'<p class="guide-tip">困ったときはチャレンジ画面の「？」からいつでも見られます。</p>':'<div class="guide-faq"><h3>よくある質問</h3>'+faqs.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')+'</div>')+'<button class="primary" data-action="guide-close">'+(first?'チャレンジを始める':'100日チャレンジに戻る')+'</button></section>';
}
function dashboard(){const o=current();if(!o){root.innerHTML='<div class="card">推しの記録がありません。</div>';return}accent(o.color_hex);subtitle.textContent='推しとすごす、100日の記録。';const todayStamp=state.stamps.find(s=>s.date===state.today);const done=state.stamped_today;const canStamp=!done&&o.available;let html='<div class="dashboard-tools"><button class="profile-mini" data-action="my-profile">'+profileArt()+'<span>'+esc(state.display_name)+'<small>プロフィール</small></span></button><button data-action="shop-open" class="shop-entry">ポイントショップ <small>iCHÉ. STORE</small></button><button class="challenge-help-button" data-action="help-open" aria-label="100日チャレンジの使い方" title="使い方"><span aria-hidden="true">?</span><small>使い方</small></button></div><div class="tabbar">'+state.oshis.map(x=>'<button class="tab '+(selected===x.idol_id?'selected':'')+'" data-action="tab" data-value="'+esc(x.idol_id)+'" aria-pressed="'+(selected===x.idol_id)+'"><span class="name">'+esc(x.name||'非公開の推し')+'</span><small>DAY '+String(x.total_days).padStart(2,'0')+'</small></button>').join('')+(state.oshis.length<3?'<button class="tab add" data-action="add"><b>＋</b><small>推しを追加 ('+state.oshis.length+'/3)</small></button>':'')+'</div><div class="card">'+(o.manual_unlinked?'<div class="hero">'+portrait(o)+'<div><h2>'+esc(o.name)+'との100日</h2><div class="day">DAY '+String(o.total_days).padStart(2,'0')+' <small>/ 100</small></div><small class="manual-group-name">'+esc(o.manual_group||'未掲載の推し')+'</small></div></div><p class="notice">未掲載・自分だけの記録</p><button class="secondary" data-action="link-open" data-value="'+esc(o.idol_id)+'">正式プロフィールに紐づける</button>':'<button class="hero idol-link" data-action="idol-open" aria-label="推しのプロフィールを見る">'+portrait(o)+'<div><h2>'+esc(o.name||'非公開の推し')+'との100日</h2><div class="day">DAY '+String(o.total_days).padStart(2,'0')+' <small>/ 100</small></div></div><span class="idol-link-label">プロフィールを見る</span></button><button class="fan-shortcut" data-action="fans-open">応援中のファン一覧を見る</button>');
const label=done?'本日のスタンプは完了しました':!o.available?'現在スタンプできません':'今日のスタンプを押す';
html+='<button class="primary" data-action="stamp" '+(!canStamp?'disabled':'')+'>'+label+'</button>';
if(done&&todayStamp?.idol_id===selected){html+='<button class="secondary" data-action="share-today">今日の記録をXでシェア</button>';if(todayStamp.day<=100)html+='<button class="secondary" data-action="open-answer">今日のお題を見る</button>';}
html+=calendar(o)+'<button class="secondary album-entry" data-action="album-open">思い出アルバムを見る</button><p class="notice">日付が変わるとスタンプが更新されます。'+(o.total_days>=100?' 100日達成おめでとう！':'')+'</p></div><div class="stats"><div class="stat">この推しの連続日数<strong>'+o.streak+'日</strong></div><div class="stat">全体の連続日数<strong>'+state.streak+'日</strong></div></div>';if(state.equipped?.cheki){const url=safeUrl(o.photo_url||o.avatar_url);if(url)html+='<div class="card cheki-preview"><h3>装着中のチェキフレーム</h3><div class="cheki-art"><img class="cheki-photo" alt="" src="'+url+'"><img class="cheki-overlay" alt="" src="'+media('cheki',state.equipped.cheki)+'"></div></div>'}
root.innerHTML=html}
function answerView(){subtitle.textContent=answerReturn==='album'?'思い出を編集':'今日のお題';const rec=answerRecord,o=state.oshis.find(x=>x.idol_id===rec.idol_id);accent(o?.color_hex);const prompt=prompts.find(p=>p.day===rec.day);const next=milestones.find(n=>n>rec.day);root.innerHTML='<div class="card"><div class="celebration answer-sticker">'+art('stamp',rec.style)+'</div><h2 class="done-title">DAY '+String(rec.day).padStart(2,'0')+(answerReturn==='album'?' の思い出':' スタンプ完了！')+'</h2><div class="reward">＋'+rec.points+' pt 獲得</div>'+(answerReturn!=='album'?'<button class="secondary" data-action="share-open">今日の記録をXでシェア</button>':'')+(prompt?'<p class="muted center">'+(prompt.milestone?'特別なお題':'今日のお題')+'</p><h3 class="prompt">'+esc(prompt.prompt)+'</h3>'+(prompt.hint?'<p class="muted">'+esc(prompt.hint)+'</p>':'')+'<textarea class="field answer" id="answer" aria-label="お題への回答" maxlength="2000" placeholder="回答を書く（任意）">'+esc(answerText)+'</textarea><p class="privacy">回答と写真は自分だけが見られます。</p>'+memoryEditor(rec):'<p class="center">今日も応援おつかれさま！</p>')+(next?'<p class="notice">次の目標：DAY '+next+'</p>':'')+'<button class="primary" data-action="finish">保存して'+(answerReturn==='album'?'アルバム':'チャレンジ')+'に戻る</button><button class="secondary" data-action="share-open">'+(answerReturn==='album'?'Xシェア用の画像を作る':'保存してXでシェア')+'</button></div>'}
function memoryImage(path){return '<button class="memory-photo" data-action="photo-zoom" aria-label="写真を拡大"><img data-memory-path="'+esc(path)+'" alt="思い出の写真" hidden><span class="memory-loading">画像を読み込み中…</span></button>'}
function memoryEditor(rec){return '<section class="memory-editor"><h3>思い出の写真</h3>'+(rec.memory_path?memoryImage(rec.memory_path):'<p class="muted">お気に入りのチェキや写真を1枚残せます。</p>')+'<label class="secondary memory-upload">'+(rec.memory_path?'写真を変更':'写真を選ぶ')+'<input type="file" id="memory-file" accept="image/*"></label>'+(rec.memory_path?'<button class="secondary memory-remove" data-action="memory-remove">写真を削除</button>':'')+'</section>'}
function albumView(){
 const o=current();if(!o){screen='dashboard';render();return}
 accent(o.color_hex);subtitle.textContent='思い出アルバム';
 const records=state.stamps.filter(r=>r.idol_id===selected&&r.day<=100).sort((a,b)=>b.day-a.day);
 const tabs=state.oshis.map(v=>'<button class="tab '+(v.idol_id===selected?'selected':'')+'" data-action="album-tab" data-value="'+esc(v.idol_id)+'">'+esc(v.name||'非公開の推し')+'</button>').join('');
 const cards=records.slice(0,albumLimit).map(r=>{const p=prompts.find(x=>x.day===r.day);return '<article class="card memory-card"><div class="memory-card-head">'+stampImg(r.style)+'<div><strong>DAY '+String(r.day).padStart(2,'0')+'</strong><small>'+esc(r.date)+'</small></div>'+(milestones.includes(r.day)?badgeFor(r.day):'')+'</div><h3>'+esc(p?.prompt||'今日の記録')+'</h3><p class="memory-answer">'+esc(r.answer||'回答なし')+'</p>'+(r.memory_path?memoryImage(r.memory_path):'')+'<div class="memory-actions"><button class="secondary" data-action="album-edit" data-value="'+r.day+'">編集</button><button class="secondary" data-action="album-share" data-value="'+r.day+'">共有画像</button></div></article>'}).join('');
 root.innerHTML=subHeader('思い出アルバム','dashboard-back')+'<div class="tabbar">'+tabs+'</div><p class="notice">回答や写真は自分だけが見られます。</p>'+(cards||'<div class="card fan-empty">最初のスタンプから、思い出を残していこう。</div>')+(records.length>albumLimit?'<button class="secondary" data-action="album-more">もっと見る</button>':'');
}
function releasePhotos(){photoEpoch++;for(const u of photoURLs)URL.revokeObjectURL(u);photoURLs=[]}
function hydratePhotos(){const epoch=photoEpoch;for(const img of root.querySelectorAll('[data-memory-path]')){const path=img.dataset.memoryPath;window.ICHE_MEMORY.download(client,path).then(blob=>{if(epoch!==photoEpoch||!img.isConnected)return;const u=URL.createObjectURL(blob);photoURLs.push(u);img.src=u;img.hidden=false;const label=img.closest('button')?.querySelector('.memory-loading');if(label)label.hidden=true}).catch(()=>{if(epoch===photoEpoch&&img.isConnected){const label=img.closest('button')?.querySelector('.memory-loading');if(label)label.textContent='画像を読み込めませんでした。'}})}}
function releaseShare(){shareEpoch++;if(shareURL)URL.revokeObjectURL(shareURL);shareURL=null;shareBlob=null}
function shareCaption(){
 const o=state.oshis.find(x=>x.idol_id===shareRec?.idol_id);
 return (o?.name||'推し')+'との100日推しチャレンジ DAY '+shareRec.day+'\n#アイチェ #100日推しチャレンジ\nhttps://iche-jp.pages.dev/challenge/';
}
function shareFile(){return new File([shareBlob],'iche-day-'+shareRec.day+'.png',{type:'image/png'})}
function nativeFileShare(file){try{return typeof navigator.share==='function'&&navigator.canShare?.({files:[file]})===true}catch{return false}}
function shareView(){
 subtitle.textContent='画像付きでシェア';
 const ready=!!(shareURL&&shareBlob),native=ready&&typeof File==='function'&&nativeFileShare(shareFile());
 root.innerHTML='<div class="sub-header"><button class="secondary" data-action="share-back">戻る</button><h2>Xシェア</h2></div><div class="card share-card"><h3>DAY '+esc(shareRec?.day)+' の記録</h3><label class="share-toggle"><input type="checkbox" id="share-answer" '+(shareAnswer?'checked':'')+'>回答も画像に載せる</label><p class="notice">思い出の写真は画像に含まれません。回答は任意で共有できます。</p>'+(ready?'<img class="share-preview" src="'+shareURL+'" alt="共有画像のプレビュー"><button class="primary" data-action="'+(native?'share-image':'share-download')+'">'+(native?'画像付きでシェアする':'画像を保存する')+'</button><p class="muted">'+(native?'共有メニューからXを選んでね。投稿画面で画像と文章を確認してから投稿してください。':'画像を保存してから下の手順でXへ添付してください。')+'</p><p id="share-status" role="status" class="notice" hidden></p><details id="share-manual" class="share-manual" '+(native?'':'open')+'><summary>うまく共有できない場合・手動で投稿</summary>'+(native?'<button class="secondary" data-action="share-download">画像を保存する</button>':'')+'<label class="muted" for="share-caption">投稿文</label><textarea class="field" id="share-caption" rows="3" readonly>'+esc(shareCaption())+'</textarea><button class="secondary" data-action="share-copy">投稿文をコピー</button><a class="secondary share-x" href="https://x.com/intent/tweet?text='+encodeURIComponent(shareCaption())+'" target="_blank" rel="noopener noreferrer">Xを開く（画像は手動添付）</a><p class="notice">保存した画像をXの写真ボタンから選んでね。</p></details>':'<p class="loading">画像を作成中…</p>')+'</div>';
}
async function makeShare(){
 releaseShare();const epoch=shareEpoch;const r=shareRec,o=state.oshis.find(x=>x.idol_id===r?.idol_id);if(!r||!o)return;
 const p=prompts.find(x=>x.day===r.day);
 try {const blob=await window.ICHE_MEMORY.shareCard({idolName:o.name,totalDays:o.total_days,streak:o.streak,date:r.date,day:r.day,prompt:p?.prompt,answer:shareAnswer?r.answer:'',color:o.color_hex,stamps:state.stamps.filter(x=>x.idol_id===r.idol_id).map(x=>({day:x.day,style:x.style}))});if(epoch!==shareEpoch||screen!=='share')return;shareBlob=blob;shareURL=URL.createObjectURL(blob);render()}catch(e){if(epoch===shareEpoch){showProblem(e);const n=root.querySelector('.loading');if(n)n.textContent='画像を作成できませんでした。戻ってもう一度お試しください。'}}
}
function startShare(rec,from){if(!rec)return;shareRec=rec;shareFrom=from;shareAnswer=false;screen='share';render();void makeShare()}
async function saveCurrentAnswer(){if(answerRecord?.day<=100){const id=answerRecord.idol_id,day=answerRecord.day;sync(await rpc('save_answer',{p_idol_id:id,p_day:day,p_answer:answerText}));answerRecord=state.stamps.find(r=>r.idol_id===id&&r.day===day)||answerRecord}}
function shareStatus(message,open=false){const el=document.getElementById('share-status');if(el){el.textContent=message;el.hidden=false}if(open){const details=document.getElementById('share-manual');if(details)details.open=true}}
function downloadShare(){if(!shareBlob||!shareURL)return;const a=document.createElement('a');a.href=shareURL;a.download='iche-day-'+shareRec.day+'.png';a.click();shareStatus('画像を保存する操作を開始しました。保存先を確認し、Xで添付してください。',true)}
async function copyShare(){try{await navigator.clipboard.writeText(shareCaption());shareStatus('投稿文をコピーしました。')}catch{const field=document.getElementById('share-caption');field?.focus?.();field?.select?.();shareStatus('投稿文を長押ししてコピーしてください。',true)}}
async function shareImage(){
 if(!shareBlob||!shareURL)return;
 const file=shareFile();
 if(!nativeFileShare(file)){shareStatus('この端末は画像の直接共有に対応していません。画像を保存してXへ添付してください。',true);return}
 try{
  await navigator.share({files:[file],text:shareCaption()});
  shareStatus('共有先で画像と投稿文を確認してください。文章が入らない場合は投稿文をコピーできます。',true);
 }catch(e){if(e.name==='AbortError')return;shareStatus('画像の共有ができませんでした。下の手順で保存・投稿してください。',true)}
}


function updateNav(){
 const visible=!!state?.registered&&!['setup','loading','error','tutorial','help'].includes(screen);
 nav.hidden=!visible;document.body.dataset.nav=visible?'visible':'hidden';
 const active=screen==='shop'?'shop':(screen==='mypage'||screen==='account'||screen==='fan-profile'&&fanProfile==='self')?'profile':'dashboard';
 nav.innerHTML=[['dashboard','100日','チャレンジ'],['shop','ポイント','ショップ'],['profile','マイ','ページ']].map(([key,top,bottom])=>'<button class="nav-tab '+(key===active?'active':'')+'" data-nav="'+key+'" '+(key===active?'aria-current="page"':'')+' aria-label="'+top+bottom+'"><span class="nav-symbol '+key+'" aria-hidden="true"></span><span class="nav-label">'+top+'<br>'+bottom+'</span></button>').join('');
}
function goNav(key){
 if(!state?.registered||busy)return;
 const move=()=>{shopItem=null;if(key==='profile'){wardrobeMessage='';screen='mypage'}else screen=key};
 if(screen==='answer'&&answerRecord){run(async()=>{await saveCurrentAnswer();answerRecord=null;move()})}
 else {move();render()}
}
nav.addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(b)goNav(b.dataset.nav)});
official.addEventListener('click',e=>{if(screen!=='answer'||!answerRecord)return;e.preventDefault();if(busy)return;run(async()=>{await saveCurrentAnswer();answerRecord=null;screen='dashboard';window.location.assign(official.href)})});
function render(){const shortcut=document.getElementById('challenge-shortcut');if(shortcut)shortcut.hidden=!['login','dashboard','mypage'].includes(screen);releasePhotos();if(screen!=='share'&&shareURL)releaseShare();document.body.dataset.theme=state?.registered?state.equipped?.theme||'default':'default';if(screen==='login')loginView();else if(screen==='idol')idolView();else if(screen==='fans')fansView();else if(screen==='fan-profile')fanProfileView();else if(screen==='mypage')wardrobeView();else if(screen==='shop')shopView();else if(screen==='setup')setupView();else if(screen==='account')accountView();else if(screen==='add')addView();else if(screen==='manual')manualView();else if(screen==='link-manual')linkView();else if(screen==='dashboard')dashboard();else if(screen==='tutorial'||screen==='help')guideView();else if(screen==='answer')answerView();else if(screen==='album')albumView();else if(screen==='share')shareView();else if(screen==='error')root.innerHTML='<div class="card error-card"><p>読み込みに失敗しました。</p><button class="primary" data-action="retry">再読み込みする</button></div>';if(state?.suspended&&['dashboard','mypage','shop','answer','album','add'].includes(screen))root.insertAdjacentHTML('afterbegin','<div class="card notice" role="alert">利用停止中です。記録・アイテムは保持されますが、スタンプ・交換・編集はできません。</div>');updateNav();if(screen==='album'||screen==='answer')hydratePhotos();if(renderedScreen!==screen){renderedScreen=screen;window.scrollTo?.(0,0)}}
function playStamp(rec){
 const milestone=milestones.includes(rec.day), count=milestone?52:36;
 const colors=['#ff70ac','#ffd45c','#a58bff','#7ad8e8','#ff9e70','#8bdfac','var(--accent)'];
 const shapes=['spark','confetti','dot','star','confetti','spark'];
 const burst=Array.from({length:count},(_,i)=>{
  const a=i*2.399963, outer=i%3!==0, dist=outer?112+(i%5)*17:75+(i%4)*9;
  const x=Math.round(Math.cos(a)*dist), y=Math.round(Math.sin(a)*dist);
  return '<i class="stamp-particle '+shapes[i%shapes.length]+'" style="--dx:'+x+'px;--dy:'+y+'px;--fall:'+(30+i%5*9)+'px;--spin:'+((i%2?1:-1)*(100+i%7*54))+'deg;--pd:'+(i%6)*36+'ms;--pc:'+colors[i%colors.length]+';--ps:'+(i%4*2+8)+'px"></i>'
 }).join('');
 stampEffect.className='stamp-effect'+(milestone?' stamp-milestone':'');
 stampEffect.innerHTML='<div class="stamp-stage" role="status" aria-label="DAY '+rec.day+' スタンプ完了、'+rec.points+'ポイント獲得"><div class="stamp-canvas" aria-hidden="true"><div class="stamp-halo"></div><div class="stamp-burst-rays"></div><div class="stamp-target"><b>'+rec.day+'</b></div><div class="stamp-ripple"></div><div class="stamp-ripple second"></div><div class="stamp-particles">'+burst+'</div><div class="stamp-landing">'+stampImg(rec.style)+'</div><div class="stamp-shine"></div></div><div class="stamp-result"><strong>DAY '+String(rec.day).padStart(2,'0')+'</strong><span>'+(milestone?'達成おめでとう！':'スタンプ完了！')+'</span><b>＋'+rec.points+' pt</b></div></div>';
 stampEffect.hidden=false;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 return new Promise(resolve=>setTimeout(()=>{stampEffect.hidden=true;stampEffect.innerHTML='';resolve()},reduce?350:milestone?2250:1850));
}
function openAnswer(rec,from='dashboard'){if(!rec)return;answerRecord=rec;answerReturn=from;answerText=rec.answer||'';screen='answer'}
root.addEventListener('input',e=>{if(e.target.id==='nickname'){form.display_name=e.target.value;const n=nameStatus();const feedback=document.getElementById('name-feedback');feedback.textContent=n.text;feedback.className='name-feedback '+n.code;root.querySelector('[data-action=next]').disabled=n.code!=='available';e.target.setAttribute?.('aria-invalid',String(n.code==='name_taken'||(n.code==='invalid_name'&&!!form.display_name.trim())))}if(e.target.id==='search'){query=e.target.value;document.getElementById('idol-list').innerHTML=idolChoices(matchingCatalog())}if((e.target.id||'').startsWith('manual-')){const k=e.target.id.slice(7);if(Object.hasOwn(manualForm,k))manualForm[k]=e.target.value}if(e.target.id==='answer')answerText=e.target.value});
root.addEventListener('change',e=>{
 if(e.target.id==='memory-file'&&e.target.files?.[0]&&answerRecord){const rec=answerRecord,file=e.target.files[0];run(async()=>{await window.ICHE_MEMORY.upload(client,rec.idol_id,rec.day,file);sync(await rpc('state'));answerRecord=state.stamps.find(x=>x.idol_id===rec.idol_id&&x.day===rec.day)||rec});return}
 if(e.target.id==='share-answer'&&screen==='share'){shareAnswer=e.target.checked;releaseShare();render();void makeShare()}
});
root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||busy||b.disabled)return;const a=b.dataset.action,v=b.dataset.value;error('');
if(a==='help-open'&&screen==='dashboard'){screen='help';render();return}
if(a==='guide-close'&&['tutorial','help'].includes(screen)){screen='dashboard';render();return}
if(a==='setup-signout'&&!state?.registered){accountRun(async()=>{await client.auth.signOut();guestMode=false;sync({registered:false});step=0;form.display_name='';form.idol_id=null;screen='login'});return}
if(a==='guest-start'){accountRun(async()=>{const guest=await window.ICHE_AUTH.guest();guestMode=guest.user.is_anonymous===true;sync(await rpc('state'));if(state.registered){screen='dashboard';return}await loadCatalog();screen='setup';await applyEntry(entryId())});return}
if(a==='google-link'&&guestMode){accountRun(async()=>{await window.ICHE_AUTH.start(true)});return}
if(a==='google-login'){accountRun(async()=>{await window.ICHE_AUTH.start()});return}
if(a==='account-open'&&state?.registered){clearAccountForm();accountMode='link';accountUser=null;accountRun(async()=>{screen='account';if(window.ICHE_BACKEND.recoveryEnabled||window.ICHE_BACKEND.anySocialEnabled)accountUser=await window.ICHE_BACKEND.accountUser(client)});return}
if(a==='withdraw-open'&&state?.registered){withdrawConfirm=true;error('');render();return}
if(a==='withdraw-cancel'){withdrawConfirm=false;error('');render();return}
if(a==='withdraw-confirm'&&state?.registered&&withdrawConfirm){
 if(document.getElementById('withdraw-confirmation')?.value.trim()!=='退会'){error('確認欄に「退会」と入力してください。');return}
 accountRun(async()=>{await window.ICHE_AUTH.withdraw();guestMode=false;releasePhotos();releaseShare();sync({registered:false});answerRecord=null;answerText='';shopItem=null;publicFans=[];viewedProfile=null;fanProfile=null;selected=null;clearAccountForm();accountUser=null;step=0;form.display_name='';form.idol_id=null;screen='login';error('退会が完了しました。')});return
}
if(a==='account-back'){screen=state?.registered?'mypage':'login';render();return}
if(a==='account-signout'&&!guestMode&&state?.registered&&confirm('この端末からログアウトしますか？ 連携済みのアカウントで再ログインできます。')){
 accountRun(async()=>{await window.ICHE_BACKEND.signOutRecoverable(client);releasePhotos();releaseShare();sync({registered:false});answerRecord=null;answerText='';shopItem=null;publicFans=[];viewedProfile=null;fanProfile=null;selected=null;clearAccountForm();accountUser=null;step=0;form.display_name='';form.idol_id=null;screen='login'});return
}
if(a==='album-open'){albumLimit=10;screen='album';render();return}
if(a==='album-tab'){selected=v;albumLimit=10;render();return}
if(a==='album-more'){albumLimit+=10;render();return}
if(a==='album-edit'){openAnswer(state.stamps.find(r=>r.idol_id===selected&&r.day===Number(v)),'album');render();return}
if(a==='album-share'){startShare(state.stamps.find(r=>r.idol_id===selected&&r.day===Number(v)),'album');return}
if(a==='memory-remove'&&answerRecord&&confirm('この写真を削除しますか？')){const rec=answerRecord;run(async()=>{await window.ICHE_MEMORY.remove(client,rec.idol_id,rec.day);sync(await rpc('state'));answerRecord=state.stamps.find(x=>x.idol_id===rec.idol_id&&x.day===rec.day)||rec});return}
if(a==='photo-zoom'){const img=b.querySelector('img');if(!img?.src||img.hidden)return;const dialog=document.createElement('dialog');dialog.className='photo-dialog';const photo=document.createElement('img');photo.src=img.src;photo.alt='思い出の写真';const close=document.createElement('button');close.className='secondary';close.textContent='閉じる';close.onclick=()=>dialog.close();dialog.append(photo,close);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();return}
if(a==='share-today'&&screen==='dashboard'){const rec=state.stamps.find(s=>s.idol_id===selected&&s.date===state.today);if(rec)startShare(rec,'dashboard');return}
if(a==='share-open'&&answerRecord){run(async()=>{await saveCurrentAnswer();startShare(answerRecord,'answer')});return}
if(a==='share-back'){releaseShare();screen=shareFrom;render();return}
if(a==='share-image'){void shareImage();return}
if(a==='share-download'&&screen==='share'){downloadShare();return}
if(a==='share-copy'&&screen==='share'){void copyShare();return}

if(a==='dashboard-back'){screen='dashboard';render();return}
if(a==='idol-open'&&current()?.manual_unlinked){return}if(a==='idol-open'){screen='idol';render();return}
if(a==='fans-open'&&current()?.manual_unlinked)return;if(a==='fans-open'){fanFilter='all';run(async()=>{await loadFans();screen='fans'});return}
if(a==='fans-more'){run(()=>loadFans(false));return}
if(a==='fan-filter'){fanFilter=v;render();return}
if(a==='fan-profile'){run(async()=>{fanProfile=v===state.public_id?'self':v;viewedProfile=fanProfile==='self'?null:await rpc('public_profile',{p_public_id:v});profileReturn='fans';screen='fan-profile'});return}
if(a==='my-profile'){if(screen==='fans'){fanProfile='self';profileReturn='fans';screen='fan-profile'}else{wardrobeMessage='';screen='mypage'}render();return}
if(a==='ward-public'){fanProfile='self';profileReturn='mypage';screen='fan-profile';render();return}
if(a==='ward-cat'){if(Object.hasOwn(wardrobeCategories,v)){wardrobeCategory=v;wardrobeMessage='';render()}return}
if(a==='ward-shop'){shopCategory=wardrobeCategory;shopOwned=false;shopItem=null;screen='shop';render();return}
if(a==='ward-free'||a==='ward-equip'){
 const item=a==='ward-equip'?window.ICHE_ALL_ITEMS.find(x=>x.id===v&&x.type===wardrobeCategory&&state.owned?.includes(x.id)):null;
 if(a==='ward-equip'&&!item)return;
 const key=item?.key||v;
 if(key===wardrobeCurrent(wardrobeCategory))return;
 if(a==='ward-free'&&!(wardrobeCategory==='avatar'&&Object.hasOwn(avatars,v)||wardrobeCategory==='stamp'&&Object.hasOwn(styles,v)||['frame','cheki','theme'].includes(wardrobeCategory)&&v==='none'))return;
 run(async()=>{sync(await rpc('equip',{p_item:item?.id||v,p_type:wardrobeCategory}));wardrobeMessage='変更しました ✓'});return
}
if(a==='profile-back'){if(profileReturn==='fans')run(async()=>{await loadFans();screen='fans'});else{screen=profileReturn;render()}return}
if((a==='public-global'||a==='public-oshi')&&guestMode){screen='account';render();return}
if(a==='public-global'){run(async()=>{sync(await rpc('visibility',{p_public:!state.is_public}))});return}
if(a==='public-oshi'){const o=state.oshis.find(x=>x.idol_id===v);if(o&&!o.manual_unlinked)run(async()=>{sync(await rpc('visibility',{p_idol_id:v,p_public:!o.is_public}))});return}
if(a==='shop-open'){screen='shop';shopItem=null;render();return}
if(a==='shop-close'){screen='dashboard';shopItem=null;render();return}
if(a==='shop-cat'){shopCategory=v;shopItem=null;render();return}
if(a==='shop-owned'){shopOwned=!shopOwned;render();return}
if(a==='shop-detail'){shopItem=v;render();return}
if(a==='shop-dismiss'){shopItem=null;render();return}
if(a==='shop-buy'){run(async()=>{sync(await rpc('buy',{p_item:shopItem}))});return}
if(a==='shop-equip'){run(async()=>{sync(await rpc('equip',{p_item:shopItem}));shopItem=null});return}
if(a==='equip-free'||a==='equip-none'){run(async()=>{sync(await rpc('equip',{p_item:a==='equip-none'?'none':v,p_type:shopCategory}));shopItem=null});return}

if(a==='manual-open'){manualReturn=screen;manualForm={name:'',group:'',color:'#a18ac6',x:''};screen='manual';render();return}
if(a==='manual-back'){screen=manualReturn;render();return}
if(a==='manual-confirm'){const n=manualForm.name.trim(),g=manualForm.group.trim(),x=manualForm.x.trim();if(!n||n.length>60||g.length>80||(x&&!/^[a-z0-9_]{1,15}$/.test(xHandle(x)))){error('推しの名前とXアカウントの形式を確認してください。');return}if(manualReturn==='setup'&&nameStatus().code!=='available'){screen='setup';step=0;render();return}const args={p_name:n,p_group:g,p_color:hex(manualForm.color),p_x:x};run(async()=>{const before=new Set(state?.oshis?.map(o=>o.idol_id)||[]);sync(await rpc(manualReturn==='setup'?'setup_manual':'add_manual',manualReturn==='setup'?{...args,p_display_name:form.display_name,p_avatar:form.avatar,p_stamp_style:form.stamp_style}:args));selected=state.oshis.find(o=>!before.has(o.idol_id))?.idol_id||selected;screen=manualReturn==='setup'?'tutorial':'dashboard'});return}
if(a==='link-open'){const o=state.oshis.find(x=>x.idol_id===v&&x.manual_unlinked);if(!o)return;selected=o.idol_id;linkReturn=screen;linkChoice=null;screen='link-manual';run(loadCatalog);return}
if(a==='link-select'){if(linkCandidates(current()).some(x=>x.id===v)){linkChoice=v;render()}return}
if(a==='link-back'){screen=linkReturn;render();return}
if(a==='link-confirm'){const o=current(),target=o?.manual_unlinked&&linkCandidates(o).find(x=>x.id===linkChoice);if(!target)return;if(!confirm('「'+target.name+'」の正式プロフィールに紐づけますか？ 記録はそのまま引き継ぎます。紐づけ後は変更できません。'))return;run(async()=>{sync(await rpc('link_manual',{p_manual_id:o.idol_id,p_official_id:target.id}));screen='dashboard';linkChoice=null});return}
if(a==='retry'){location.reload();return}
if(a==='prev'){step=Math.max(0,step-1);render();return}
if(a==='avatar'||a==='style'||a==='idol'){form[a==='style'?'stamp_style':a==='idol'?'idol_id':'avatar']=v;render();return}
if(a==='next'){if(step===0&&nameStatus().code!=='available')return;if(step<3){step++;render();return}if(!form.idol_id||nameStatus().code!=='available')return;run(async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session){throw Error('ログインし直してください')}sync(await rpc('setup',{p_display_name:form.display_name,p_avatar:form.avatar,p_stamp_style:form.stamp_style,p_idol_id:form.idol_id}));screen='tutorial'});return}
if(a==='tab'){selected=v;render();return}
if(a==='add'){form.idol_id=null;query='';screen='add';run(loadCatalog);return}
if(a==='cancel'){screen='dashboard';render();return}
if(a==='add-confirm'){if(!form.idol_id)return;run(async()=>{const id=form.idol_id;sync(await rpc('add_oshi',{p_idol_id:id}));selected=id;screen='dashboard'});return}
if(a==='stamp'){if(state.stamped_today||!current()?.available)return;const id=selected;run(async()=>{const result=await rpc('stamp',{p_idol_id:id});sync(result.state);const r=state.stamps.find(s=>s.idol_id===id&&s.date===state.today);if(!result.already_stamped&&r){await playStamp(r);openAnswer(r)}});return}
if(a==='open-answer'){openAnswer(state.stamps.find(s=>s.idol_id===selected&&s.date===state.today));render();return}
if(a==='finish'){run(async()=>{await saveCurrentAnswer();screen=answerReturn;answerRecord=null});return}
});
const entryKey='iche-prod-entry-idol-v1',uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function entryId(){try{const u=new URL(window.location.href),id=u.searchParams.get('idol');if(uuid.test(id||'')){sessionStorage.setItem(entryKey,JSON.stringify({id,at:Date.now()}));u.searchParams.delete('idol');history.replaceState(null,'',u.pathname+u.search+u.hash);return id}const pending=JSON.parse(sessionStorage.getItem(entryKey)||'null');return pending&&uuid.test(pending.id)&&Date.now()-pending.at<900000?pending.id:null}catch{return null}}
async function applyEntry(id){if(!id)return;try{sessionStorage.removeItem(entryKey)}catch{}if(state.registered){const existing=state.oshis.find(o=>officialId(o)===id);if(existing){selected=existing.idol_id;return}if(state.oshis.length>=3){error('推しは3人まで登録できます。');return}await loadCatalog();if(catalog.some(o=>o.id===id)){form.idol_id=id;query='';screen='add'}else error('このアイドルは現在選択できません。')}else if(catalog.some(o=>o.id===id))form.idol_id=id}
async function init(){try{const entry=entryId();client=window.ICHE_BACKEND.createClient();let authFailure=null;try{await window.ICHE_AUTH.finish()}catch(e){authFailure=e}const res=await fetch('./prompts.json');if(!res.ok)throw Error('prompts unavailable');prompts=await res.json();const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session){sync({registered:false});screen='login';render();if(authFailure)accountProblem(authFailure);return}guestMode=data.session.user?.is_anonymous===true;sync(await rpc('state'));if(state.registered){screen=authFailure&&guestMode?'account':'dashboard';if(!authFailure)await applyEntry(entry);render();if(authFailure)accountProblem(authFailure);return}await loadCatalog();screen='setup';await applyEntry(entry);render();if(authFailure)accountProblem(authFailure)}catch(e){if(/social_cancelled|social_missing_flow|social_identity_mismatch/.test(String(e.message))){sync({registered:false});screen='login';render();accountProblem(e);return}showProblem(e);screen='error';render()}}
// Refresh server-side Japan date on re-entry, but never discard an in-progress answer.
async function refresh(){if(busy||screen!=='dashboard')return;busy=true;try{sync(await rpc('state'));render()}catch(e){showProblem(e)}finally{busy=false}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});setInterval(()=>{if(document.visibilityState==='visible'&&state?.today!==new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))refresh()},30000);
init();
})();

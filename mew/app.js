import {brandReady} from './brand.js';
import {types,questions,order,score} from './diagnosis.js?v=tie-audit2';
import themes from './themes.js';
import profiles from './profiles.js';
import {deepProfile} from './deep-profiles.js';
import {compatibility,recommendations} from './compatibility.js';
import {boxScene} from './box.js?v=mew-v1';
import {paintResultCard,paintPairCard,paintSocialCard} from './result-card.js?v=social-v1';
import {readInvite,inviteURL} from './invite.js';
import {playKey,soundEnabled,setSoundEnabled} from './key-sound.js?v=asmr2';
const root=document.querySelector('#view'), KEY='iche-diagnosis-test-v1', roleName=r=>r==='idol'?'アイドル':'オタク', T=id=>themes.find(t=>t.id===id), P=(id,r)=>{const p=profiles.find(x=>x[0]===id),i=r==='idol'?1:5;return {label:p[i],catch:p[i+1],description:p[i+2],weak:p[i+3]}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=id=>'assets/'+T(id).file, $=s=>root.querySelector(s), on=(s,f)=>$(s)?.addEventListener('click',f);
let invitation=readInvite(location.href,types);
const ownLink=id=>inviteURL(location.href,state.role,id,types);
let state=null,locked=false,screen='home',shareFile=null,shareGeneration=0;
try{let x=JSON.parse(localStorage.getItem(KEY));if(x&&['idol','fan'].includes(x.role)&&Array.isArray(x.order)&&x.order.length===50&&new Set(x.order).size===50&&x.order.every(id=>questions(x.role).some(q=>q.id===id))&&x.answers&&Number.isInteger(x.index)&&x.index>=0&&x.index<50) state=x;}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('端末に保存できませんでした。');}}
function toast(s){const t=document.querySelector('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),3000)}
function render(name,html){screen=name;locked=false;document.body.dataset.screen=name;root.innerHTML=html;window.scrollTo(0,0)}
function start(role){if(state&&!confirm(state.stage==='result'?'保存済みの診断結果を消して、新しく始めますか？':'前の回答を消して新しく始めますか？'))return;state={role,order:order(role),answers:{},index:0,stage:'quiz',choice:null,nickname:'',scoringVersion:2};save();quiz()}
function opposite(role){return role==='idol'?'fan':'idol'}
function clearInvite(toResult=false){invitation=null;const u=new URL(location.href);u.searchParams.delete('match');u.searchParams.delete('role');history.replaceState(null,'',u.href);toResult&&state?.stage==='result'?result():home()}
function inviteAction(role){
 if(state?.role===role){resume();return}
 start(role);
}
function inviteLanding(){
 const t=T(invitation.id),p=P(t.id,invitation.role),recommended=opposite(invitation.role),saved=state?.role===recommended,complete=saved&&state.stage==='result';
 const primary=complete?'今の結果で相性を見る':saved?'続きから相性を診断する':roleName(recommended)+'版で相性を診断する';
 render('home',`<section class="screen invite-landing" style="--invite-accent:${t.color}">
 <div class="invite-mast"><img src="assets/mew-logo.webp" alt="mew." width="170" height="57"><p>ふたりの相性診断</p><h1>あなたとは、<br>どんな相性？</h1></div>
 <section class="invite-duo" aria-label="招待された相手とあなた"><div class="invite-figure"><span class="invite-role">${roleName(invitation.role)}版</span><div class="invite-art"><img src="${url(t.id)}" alt="${esc(t.name)}"></div><strong>${esc(t.name)}タイプ</strong><small>${esc(p.label)}</small><span class="invite-person">招待された相手</span></div><span class="invite-cross" aria-hidden="true">×</span><div class="invite-figure invite-unknown"><span class="invite-role">${roleName(recommended)}版</span><div class="invite-art"><span aria-hidden="true">?</span></div><strong>あなたのタイプ</strong><small>診断で見つけよう</small><span class="invite-person">あなた</span></div></section>
 <p class="invite-explain">${invitation.role==='idol'?'推しとあなたの性格傾向を比べて、ふたりの関係性やもっと楽しく応援するヒントを見つけよう。':'相手とあなたの性格傾向を比べて、ふたりの共通点や関係性を見つけよう。'}</p>
 <button id="invite-start" class="key lav full invite-start">${primary}</button>
 <p class="mini center invite-time">${complete?'再回答は不要・すぐに相性を表示':saved?'保存した回答から再開':'全50問・約5〜8分・登録不要'}</p>
 ${state&&state.role!==recommended?`<div class="invite-saved"><p>保存済み：${roleName(state.role)}版・${Object.keys(state.answers).length}/50問</p><button id="invite-resume" class="secondary full">${state.stage==='result'?'保存済みの結果で相性を見る':'保存済みの診断を続ける'}</button></div>`:`<button id="invite-alternate" class="secondary full">${roleName(invitation.role)}版で診断する</button>`}
 <button class="secondary full clear-invite" id="clear-invite">通常の診断に戻る</button><p class="mini center">共有リンクに回答や個人情報は含まれません。</p>
 </section>`);
 on('#invite-start',()=>inviteAction(recommended));on('#invite-resume',resume);on('#invite-alternate',()=>inviteAction(invitation.role));on('#clear-invite',()=>clearInvite());
}
function home(){if(invitation){inviteLanding();return}render('home',`<section class="screen center landing"><div class="hero"><div class="hero-heading"><h1 class="mew-hero-title"><img src="assets/mew-logo.webp" alt="mew.（ミュー）" width="245" height="82"></h1><p class="mew-subtitle">動物性格診断</p><p class="intro">あなたの中の、まだ知らない性格。</p><span class="meta">16タイプ・全50問</span></div><div class="display-case"><canvas class="boxcanvas" width="450" height="430" aria-label="ミステリーボックス"></canvas></div></div><p class="muted">アイドルとオタク、それぞれの視点から<br>あなたにぴったりの動物を見つけよう。</p>${state?`<div class="saved"><p>${roleName(state.role)}版・${Object.keys(state.answers).length}/50 回答済み</p><button id="resume" class="key lav">${state.stage==='result'?(invitation?'今の結果で相性を確認':'診断結果を見る'):'続きから始める'}</button></div>`:''}<div class="choicegrid"><button class="key lav" id="idol">アイドル版<small>ステージに立つあなたへ</small></button><button class="key" id="fan">オタク版<small>推しを応援するあなたへ</small></button></div><button id="catalog" class="secondary full catalog-link">16タイプの動物図鑑</button><p class="mini">無料・登録不要・約5〜8分<br>回答はこの端末にのみ保存されます。</p></section>`);boxScene($('.boxcanvas'));on('#idol',()=>start('idol'));on('#fan',()=>start('fan'));on('#resume',resume);on('#catalog',()=>catalog(state?.role||'fan'));}
function resume(){if(state.stage==='result')finish();else if(state.stage==='reveal')reveal();else if(state.stage==='candidate')finish();else quiz()}
const labels=['全く当てはまらない','あまり当てはまらない','どちらでもない','やや当てはまる','とても当てはまる'];
function quiz(){
 state.stage='quiz';state.scoringVersion=2;state.index=Math.floor(state.index/5)*5;save();
 const first=state.index,last=Math.min(first+5,state.order.length),ids=state.order.slice(first,last),qs=questions(state.role),count=()=>Object.values(state.answers).filter(v=>Number.isInteger(v)&&v>=1&&v<=5).length,answered=id=>Number.isInteger(state.answers[id])&&state.answers[id]>=1&&state.answers[id]<=5;
 render('quiz',`<section class="screen quiz-screen vintage-quiz">
 <div class="quiz-head"><h1>動物性格診断</h1>${invitation?`<p class="quiz-invite-context">${esc(T(invitation.id).name)}タイプ（${roleName(invitation.role)}版）との相性を診断中</p>`: ''}<div class="progressrow"><span>${roleName(state.role)}版</span><span><b>${first+1}–${last}</b> / 50</span></div><div class="progress" role="progressbar" aria-label="回答の進捗" aria-valuenow="${count()}" aria-valuemin="0" aria-valuemax="50"><div style="width:${count()*2}%"></div></div><div id="answered-count" class="answered-count">${count()} / 50 回答済み</div></div>
 <div class="question-list">${ids.map((id,i)=>{const q=qs.find(q=>q.id===id),v=state.answers[id];return `<fieldset class="question-row" data-question="${i}"><legend><span class="qnum">${first+i+1}.</span> ${esc(q.text)}</legend><div class="scale-keys">${labels.map((label,j)=>`<button type="button" class="scale-key ${v===j+1?'selected':''}" data-value="${j+1}" aria-label="${label}" aria-pressed="${v===j+1}"><span class="key-face" aria-hidden="true">${j+1}</span></button>`).join('')}</div><div class="scale-labels"><span>当てはまらない</span><span>どちらでもない</span><span>当てはまる</span></div></fieldset>`}).join('')}</div>
 <div class="quiznav"><button class="secondary" id="prev" ${first===0?'disabled':''}>前の5問へ</button><button class="key" id="next" ${ids.every(answered)?'':'disabled'}>${last===50?'結果を見る':'次の5問へ'}</button></div><p class="mini center quiz-help">回答は自動保存されます。</p><button id="pause" class="secondary full">保存してトップへ戻る</button></section>`);
 root.querySelectorAll('[data-question]').forEach(row=>{
 const id=ids[Number(row.dataset.question)];
 row.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{
 state.answers[id]=Number(b.dataset.value);state.choice=null;save();
 b.classList.remove('key-tapped');void b.offsetWidth;b.classList.add('key-tapped');b.querySelector('.key-face').addEventListener('animationend',()=>b.classList.remove('key-tapped'),{once:true});
 row.querySelectorAll('[data-value]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))});
 const n=count();$('.progress').setAttribute('aria-valuenow',String(n));$('.progress>div').style.width=n*2+'%';$('#answered-count').textContent=n+' / 50 回答済み';$('#next').disabled=!ids.every(answered);
 });
 });
 on('#pause',()=>{save();home()});
 on('#prev',()=>{if(first>0){state.index=first-5;quiz()}});
 on('#next',()=>{if(!ids.every(answered))return;if(last<50){state.index=last;quiz()}else finish()});
}
function resultData(){const s=score(state.role,state.answers,{legacyTies:state.stage==='result'&&state.scoringVersion!==2});const old=(state.stage==='result'||state.stage==='reveal')&&state.choice?s.candidates?.find(t=>t.id===state.choice):null;return {...s,chosen:old||s.type}}
function finish(){if(state.stage!=='result')state.scoringVersion=2;const s=resultData();if(!s.complete){state.index=state.order.indexOf(s.missing[0]);quiz();return}if(state.stage==='result')result();else{state.stage='reveal';save();reveal()}}

const cache=new Map();function loadImage(src){if(!cache.has(src))cache.set(src,new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src}));return cache.get(src)}
function reveal(){state.scoringVersion=2;save();const s=resultData();if(!s.chosen){finish();return}render('reveal',`<section class="screen center reveal-screen"><h2>診断完了！</h2><p class="muted">あなたの動物タイプが見つかったよ。</p><div class="display-case reveal-case"><canvas class="revealstage" width="450" height="430"></canvas></div><p class="revealmsg">箱を開けて結果を見よう。</p><button class="key lav full" id="open">開封する</button><button class="secondary full" id="skip">演出をスキップ</button></section>`);const c=$('canvas'),t=T(s.chosen.id);boxScene(c);const done=()=>{if(screen!=='reveal'||!c.isConnected)return;state.stage='result';save();result()};on('#skip',done);on('#open',async()=>{if(locked)return;locked=true;$('#open').disabled=true;$('.revealmsg').textContent='開封中…';try{let [a,b]=await Promise.all([loadImage(url(t.id)),loadImage('assets/blister.webp')]);if(c.isConnected){c.closest('.reveal-case').classList.add('opening');boxScene(c,t,a,b,true,matchMedia('(prefers-reduced-motion: reduce)').matches,done)} }catch{done()}})}
function packageHTML(t,p){let a=t.alphaBounds,w=88.4*t.displayScale,x=50-(a.x+a.width/2)/768*w,y=90-(a.y+a.height)/768*w;return `<div class="package collectible" style="--theme:${t.color}"><div class="hole"></div><div class="pbrand"><img src="assets/mew-logo.webp" alt="mew." width="184" height="61"></div><div class="package-rule"></div><div class="stripe"></div><div class="window"><div class="figure-shadow"></div><img class="figure" src="${url(t.id)}" alt="${t.name}" style="width:${w}%;left:${x}%;top:${y}%"><img class="blister" src="assets/blister.webp" alt=""></div><div class="package-caption"><h1>${t.name}タイプ</h1><span class="typepill">${esc(p.label)}</span><p class="catch">${esc(p.catch)}</p></div></div>`}

// Browsing the catalog never alters the saved questionnaire or result.
function catalog(role='fan',id=null,fromResult=false){
 const tabs=`<div class="catalog-tabs" role="group" aria-label="診断版"><button class="secondary" data-catalog-role="idol" aria-pressed="${role==='idol'}">アイドル版</button><button class="secondary" data-catalog-role="fan" aria-pressed="${role==='fan'}">オタク版</button></div>`;
 const back=`<button class="secondary full" id="catalog-back">${id?'図鑑一覧へ戻る':fromResult?'診断結果へ戻る':'トップへ戻る'}</button>`;
 if(!id){
  render('catalog',`<section class="screen catalog-screen"><h1>動物図鑑</h1><p class="muted">全16タイプ。診断を受ける前でも、それぞれの性格を見られるよ。</p>${tabs}<div class="catalog-grid">${themes.map(t=>{const p=P(t.id,role);return `<button class="catalog-card" data-catalog-id="${t.id}" style="--theme:${t.color}"><div class="catalog-window"><img src="${url(t.id)}" alt="" loading="lazy"></div><strong>${esc(t.name)}タイプ</strong><span>${esc(p.label)}</span></button>`}).join('')}</div>${back}</section>`);
  root.querySelectorAll('[data-catalog-id]').forEach(e=>e.onclick=()=>catalog(role,e.dataset.catalogId,fromResult));
 }else{
  const t=T(id),a=types.find(x=>x.id===id),p=P(id,role),d=deepProfile(id,role);
  const list=xs=>xs.map(x=>`<li>${esc(x)}</li>`).join('');
  const targetRole=role==='idol'?'fan':'idol';
  render('catalog-detail',`<section class="screen result catalog-detail" style="--theme:${t.color}"><div class="catalog-detail-head"><button class="secondary" id="catalog-list">図鑑一覧</button><span>${roleName(role)}版</span></div>${tabs}${packageHTML(t,p)}<div class="card deep-profile"><h3>基本性格</h3><p class="profile-lead">${esc(p.description)}</p><p>${esc(d.core)}</p><h3>得意なところ</h3><ul class="trait-list">${list(d.strengths)}</ul><h3>気をつけたいところ</h3><ul class="trait-list pitfalls">${list(d.pitfalls)}</ul><h3>${role==='idol'?'ステージ・特典会での特徴':'現場・推し活での特徴'}</h3><p>${esc(d.activity)}</p><h3>人との関係</h3><p>${esc(d.relationships)}</p><h3>自分らしく楽しむヒント</h3><p>${esc(d.growth)}</p></div><div class="card catalog-compat"><h3>タイプ同士の相性</h3><p class="muted">${esc(t.name)}タイプと、ほかの動物を比較してみよう。</p><label class="control-label" for="catalog-role">相手の立場</label><select id="catalog-role" class="secondary full"><option value="idol" ${targetRole==='idol'?'selected':''}>アイドル版</option><option value="fan" ${targetRole==='fan'?'selected':''}>オタク版</option></select><label class="control-label" for="catalog-other">相手の動物</label><select id="catalog-other" class="secondary full">${types.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${esc(x.name)}タイプ</option>`).join('')}</select><div id="catalog-pair" aria-live="polite"></div><p class="mini">性格傾向をもとにした娯楽用の目安です。</p></div>${back}</section>`);
  function compare(){const b=types.find(x=>x.id===$('#catalog-other').value),br=$('#catalog-role').value,c=compatibility(a,b,role,br);$('#catalog-pair').innerHTML=`<div class="pair-summary"><div class="pair-figures"><div><span class="pair-person">${roleName(role)}版</span><img src="${url(a.id)}" alt=""><b>${esc(a.name)}</b></div><span class="pair-cross">×</span><div><span class="pair-person">${roleName(br)}版</span><img src="${url(b.id)}" alt=""><b>${esc(b.name)}</b></div></div><h4 class="pair-title">${esc(c.name)}</h4><p class="pair-intro">${esc(c.intro)}</p></div><div class="pair-section"><section class="pair-insight positive"><h4>相性の良いところ</h4><p>${esc(c.strength)}</p></section><section class="pair-insight caution"><h4>すれ違いやすいところ</h4><p>${esc(c.caution)}</p></section><section class="pair-insight advice"><h4>関係を深めるヒント</h4><p>${esc(c.tip)}</p></section></div>`};
  $('#catalog-role').onchange=compare;$('#catalog-other').onchange=compare;compare();on('#catalog-list',()=>catalog(role,null,fromResult));
 }
 root.querySelectorAll('[data-catalog-role]').forEach(e=>e.onclick=()=>{if(e.dataset.catalogRole!==role)catalog(e.dataset.catalogRole,id,fromResult)});
 on('#catalog-back',()=>id?catalog(role,null,fromResult):fromResult&&state?.stage==='result'?result():home());
}
function compatibilityHTML(){return `<div class="card compat-panel" id="compatibility"><h3>ふたりの相性診断</h3><p class="compat-intro">${invitation?'招待された相手との結果です。ほかの動物とも比較できるよ。':'相手の立場と動物タイプを選ぶと、ふたりの関係性がわかるよ。'}</p>${invitation?'<div id="pair-overview" aria-live="polite"></div><button class="secondary full" id="restore-invited">招待された相手との相性に戻す</button>':''}<div class="compat-controls"><p class="control-label" id="role-label">相手の立場</p><div class="compat-tabs" role="group" aria-labelledby="role-label"><button class="secondary" data-target-role="idol" aria-pressed="false">アイドル</button><button class="secondary" data-target-role="fan" aria-pressed="false">オタク</button></div><div id="compat-options"></div></div>${invitation?'':'<div id="pair-overview" aria-live="polite"></div>'}<div id="compat-recommendations"></div><div class="compatdetail" id="detail"></div><p class="mini compat-disclaimer">相性は4つの性格傾向をもとにした娯楽用の目安です。実際の関係や好意を判定するものではありません。</p></div>`}
function setupCompatibility(s){
 let role=invitation?.role||(state.role==='idol'?'fan':'idol');
 let pairGeneration=0;
 const targetTabs=root.querySelectorAll('[data-target-role]');
 const labels=[['内向','外向'],['思考','直感'],['自立','共感'],['探求','継続']];
 function detail(id){
  const b=types.find(x=>x.id===id);if(!b)return;
  const c=compatibility(s.chosen,b,state.role,role),a=s.chosen;
  root.querySelectorAll('[data-match]').forEach(e=>{e.classList.toggle('is-current',e.dataset.match===id);e.setAttribute('aria-pressed',String(e.dataset.match===id))});
  $('#compare').value=id;
  const same=c.axes.filter(v=>v.same).length;
  const invited=invitation?.id===id&&invitation?.role===role;
  if($('#restore-invited'))$('#restore-invited').hidden=invited;
  $('#pair-overview').innerHTML=`<div class="pair-summary">${invited?'<p class="pair-invited">招待された相手との相性</p>':''}<div class="pair-figures"><div><span class="pair-person">あなた</span><img src="${url(a.id)}" alt=""><b>${esc(a.name)}</b><small>${roleName(state.role)}版</small></div><span class="pair-cross" aria-hidden="true">×</span><div><span class="pair-person">相手</span><img src="${url(b.id)}" alt=""><b>${esc(b.name)}</b><small>${roleName(role)}版</small></div></div><p class="pair-result-label">ふたりの関係性</p><h4 class="pair-title">${esc(c.name)}</h4><div class="match-summary"><span>性格傾向の共通点</span><strong>${same}<small> / 4 項目</small></strong><div class="match-segments" aria-hidden="true">${[0,1,2,3].map(i=>`<span class="${i<same?'same':''}"></span>`).join('')}</div><p class="match-note">共通点が少なくても、相性が悪いとは限りません。</p></div><p class="pair-intro">${esc(c.intro)}</p></div>`;
  $('#detail').innerHTML=`<h3>ふたりの相性を詳しく見る</h3><div class="pair-section"><section class="pair-insight positive"><h4>相性の良いところ</h4><p>${esc(c.strength)}</p></section><section class="pair-insight caution"><h4>すれ違いやすいところ</h4><p>${esc(c.caution)}</p></section><section class="pair-insight advice"><h4>もっと仲良くなるヒント</h4><p>${esc(c.tip)}</p></section></div><details class="pair-axes"><summary>4つの性格傾向を比較</summary><div class="axis-compare-head"><span>あなた</span><span>相手</span></div>${c.axes.map((v,i)=>`<div class="pair-axis"><b>${esc(v.label)}</b><div class="pair-axis-values"><span>${labels[i][a.code[i]==='+'?1:0]}</span><em class="${v.same?'axis-same':''}">${v.same?'共通点':'違い'}</em><span>${labels[i][b.code[i]==='+'?1:0]}</span></div><p>${esc(v.text)}</p></div>`).join('')}</details><details class="pair-share"><summary>相性カードをシェア</summary><canvas id="pair-canvas" class="sharepreview" width="1200" height="900" aria-label="ふたりの相性カード"></canvas><div class="sharebuttons"><button id="pair-native" class="key" disabled>画像付きでシェア</button><button id="pair-download" class="secondary" disabled>相性画像を保存</button><button id="pair-x" class="secondary">Xで投稿する</button></div><p class="mini">Xで画像が付かない場合は、保存して投稿に添付してね。</p></details>`;
  const text='私は'+a.name+'タイプ！ '+b.name+'タイプとの相性は「'+c.name+'」でした。あなたとの相性も診断してね！\n#ミュー診断 #アイチェ #地下アイドル\n'+ownLink(a.id);
  on('#pair-x',()=>postX(text));
  const gen=++pairGeneration,canvas=$('#pair-canvas'),ar=state.role,br=role;
  Promise.all([loadImage(url(a.id)),loadImage(url(b.id)),loadImage('assets/blister.webp'),brandReady]).then(([left,right,blister])=>{
    if(gen!==pairGeneration||!canvas.isConnected)return;
    paintPairCard(canvas.getContext('2d'),{left:T(a.id),right:T(b.id),leftRole:roleName(ar),rightRole:roleName(br),result:c,animalLeft:left,animalRight:right,blister});
    canvas.toBlob(blob=>{if(!blob||gen!==pairGeneration||!canvas.isConnected)return;const file=new File([blob],'mew-compatibility.png',{type:'image/png'});$('#pair-native').disabled=false;$('#pair-download').disabled=false;on('#pair-native',()=>shareImage(file,text));on('#pair-download',()=>saveImage(file));},'image/png');
  }).catch(()=>{if(canvas.isConnected)toast('相性画像を生成できませんでした。')});
 }
 function renderRole(r,initialId=null){
  role=r;targetTabs.forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.targetRole===r)));
  const {recommended,friction}=recommendations(s.chosen,state.role,r,types);
  const card=(x)=>`<button class="compat" data-match="${x.id}" aria-pressed="false"><img src="${url(x.id)}" alt=""><span class="compat-copy"><strong>${esc(x.name)}タイプ</strong><span>${esc(compatibility(s.chosen,x,state.role,r).name)}</span></span><span class="compat-check" aria-hidden="true"></span></button>`;
  $('#compat-options').innerHTML=`<label class="control-label" for="compare">相手の動物タイプ</label><select id="compare" class="secondary compat-select">${types.map(x=>`<option value="${x.id}">${esc(x.name)}タイプ</option>`).join('')}</select>`;
  $('#compat-recommendations').innerHTML=`<h4 class="compat-heading">相性のおすすめ3タイプ</h4><p class="compat-help">タップすると、その動物との相性に切り替わります。</p><div class="compat-row">${recommended.map(card).join('')}</div><h4 class="compat-heading">歩み寄りが大切なタイプ</h4>${card(friction)}`;
  root.querySelectorAll('[data-match]').forEach(e=>e.onclick=()=>{detail(e.dataset.match);$('#pair-overview').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
  $('#compare').onchange=e=>detail(e.target.value);detail(initialId||recommended[0].id);
 }
 targetTabs.forEach(e=>e.onclick=()=>{if(e.dataset.targetRole!==role)renderRole(e.dataset.targetRole,$('#compare').value)});renderRole(role,invitation?.id);on('#restore-invited',()=>{renderRole(invitation.role,invitation.id);$('#pair-overview').scrollIntoView({block:'start',behavior:'smooth'})});
}
function detailedProfile(t,s,p){
 const d=deepProfile(t.id,state.role),idol=state.role==='idol';
 const axes=[...s.axes].sort((a,b)=>Math.abs(b.positiveShare-50)-Math.abs(a.positiveShare-50)),strong=axes.filter(a=>a.positiveShare!==50).slice(0,2);
 const list=items=>items.map(x=>`<li>${esc(x)}</li>`).join('');
 return `<div class="card deep-profile"><h3>あなたの基本性格</h3><p class="profile-lead">${esc(p.description)}</p><p>${esc(d.core)}</p><blockquote class="relatable"><span>こんなこと、ない？</span><p>「${esc(d.relatable)}」</p></blockquote></div>
 ${strong.length?`<div class="card personal-tendencies"><h3>回答から見えた傾向</h3><p>4つの項目の中で比較的大きく出ているのは、${strong.map(a=>`<strong>${esc(a.positiveShare>50?a.positive:a.negative)}傾向（${Math.max(a.positiveShare,a.negativeShare)}%）</strong>`).join(' と ')}です。タイプの説明と合わせて、自分らしい部分を見つけてみてね。</p></div>`:''}
 <div class="card deep-profile"><h3>あなたの強み</h3><ul class="trait-list strengths">${list(d.strengths)}</ul><h3>気をつけたいところ</h3><p>${esc(p.weak)}</p><ul class="trait-list pitfalls">${list(d.pitfalls)}</ul></div>
 <div class="card deep-profile"><h3>${idol?'ステージ・特典会でのあなた':'現場・推し活でのあなた'}</h3><p>${esc(d.activity)}</p><h3>${idol?'メンバー・ファンとの関係':'推し・オタク仲間との関係'}</h3><p>${esc(d.relationships)}</p></div>
 <div class="card deep-profile"><h3>${idol?'もっと自分らしく輝くために':'もっと楽しく推し活するために'}</h3><p>${esc(d.growth)}</p></div>`;
}
function result(){const s=resultData();if(!s.chosen){finish();return}state.stage='result';save();const t=T(s.chosen.id),p=P(t.id,state.role),other=state.role==='idol'?'fan':'idol';render('result',`<section class="screen result" style="--theme:${t.color}">${invitation?`<div class="invite-result-head"><h1>ふたりの相性が見つかったよ</h1><p>${esc(t.name)} × ${esc(T(invitation.id).name)}</p>${s.axes.some(a=>a.tied)?'<p class="invite-tie-notice">同点の性格傾向があるため、相性も参考として楽しんでね。</p>':''}<button id="leave-invite" class="secondary">通常の診断結果に戻る</button></div>`:`<div class="center"><p class="label">${s.axes.every(a=>a.tied)?'参考タイプ':'あなたは'} ${roleName(state.role)}版</p></div>${packageHTML(t,p)}`}<nav class="result-nav" aria-label="診断結果のメニュー"><button data-result-tab="profile" aria-pressed="false">性格診断</button><button data-result-tab="compat" aria-pressed="false">相性診断</button><button data-result-tab="share" aria-pressed="false">シェア・招待</button></nav><div class="result-panel" data-result-panel="profile" hidden>${invitation?packageHTML(t,p):''}${s.axes.every(a=>a.tied)?'<p class="notice"><strong>今回の結果は参考タイプです。</strong><br>4つの性格傾向がすべて50対50のため、動物は便宜上1種類を表示しています。</p>':s.axes.some(a=>a.tied)?'<p class="notice"><strong>一部の性格傾向が同点です。</strong><br>50対50の項目は補助判定でタイプを決めています。どちらの特徴も参考にしてください。</p>':''}${detailedProfile(t,s,p)}<div class="card"><h3>あなたらしさ</h3><div class="tags">${s.tags.length?s.tags.map(x=>`<span class="tag">#${esc(x.label)}</span>`).join(''):'<p class="muted">特に強い傾向のタグはありませんでした。</p>'}</div></div><div class="card"><h3>4つの性格傾向</h3>${s.axes.map(a=>`<div class="axis"><div class="axis-label"><span>${a.negative} ${a.negativeShare}%</span><span>${a.positiveShare}% ${a.positive}</span></div><div class="axis-meter"><i style="width:${a.negativeShare}%"></i></div>${a.tied?'<p class="axis-hint">同点の傾向</p>':''}</div>`).join('')}</div></div><div class="result-panel" data-result-panel="compat" hidden>${compatibilityHTML()}</div><div class="result-panel" data-result-panel="share" hidden><div class="card invite-share"><h3>${state.role==='idol'?'ファンに相性診断をしてもらう':'推しや友達に相性診断をしてもらう'}</h3><div class="invite-share-preview"><img src="${url(t.id)}" alt=""><div><strong>${esc(t.name)}タイプ</strong><span>${roleName(state.role)}版</span></div><span aria-hidden="true" class="invite-share-cross">×</span><div class="invite-share-unknown">?</div></div><p>あなた専用の相性診断リンク。相手はリンクを開いて診断するだけで、ふたりの相性がわかるよ。</p><div class="invite-post-preview"><p id="invite-message"></p></div><div class="invite-actions"><button class="key lav" id="invite-x">Xで相性診断に招待する</button><button class="secondary" id="invite-copy-text">招待文とリンクをコピー</button><button class="secondary" id="invite-copy">リンクだけコピー</button></div><p class="mini">リンクに含まれるのは動物タイプと診断版のみ。回答や名前は共有されません。</p></div><div class="card sharebox"><h3>結果をシェア</h3><div class="share-format" role="group" aria-label="シェア画像のデザイン"><button type="button" class="secondary" data-share-format="social" aria-pressed="${state.shareFormat!=='detail'}">SNSカード<small>動物が大きく目立つ</small></button><button type="button" class="secondary" data-share-format="detail" aria-pressed="${state.shareFormat==='detail'}">詳細カード<small>性格傾向も表示</small></button></div><label for="nickname">ニックネーム（任意）</label><input id="nickname" maxlength="20" value="${esc(state.nickname||'')}" placeholder="画像に名前を入れる"><canvas id="share" class="sharepreview" width="1200" height="900" aria-label="シェア画像のプレビュー"></canvas><p id="share-status" class="mini share-status" role="status" aria-live="polite"></p><div class="sharebuttons"><button id="share-native" class="key lav" disabled>画像付きでシェア</button><button id="download" class="secondary" disabled>画像を保存</button><button id="x" class="secondary">Xで投稿する</button></div><p class="mini" style="margin:12px 0 0">Xで画像が付かない場合は、先に保存して投稿に添付してね。</p></div></div><p class="mini">この診断は娯楽用です。性格や相性を科学的に判定するものではありません。</p><div class="endnav"><button class="key lav" id="again">もう一度診断する</button><button class="secondary" id="result-catalog">16タイプの動物図鑑</button><button class="secondary" id="top">トップに戻る</button></div></section>`);
function setTab(tab){root.querySelectorAll('[data-result-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.resultTab===tab)));root.querySelectorAll('[data-result-panel]').forEach(el=>el.hidden=el.dataset.resultPanel!==tab)}
 root.querySelectorAll('[data-result-tab]').forEach(el=>el.onclick=()=>{setTab(el.dataset.resultTab);$('.result-nav').scrollIntoView({block:'start',behavior:'smooth'})});
 setTab(invitation?'compat':'profile');setupCompatibility(s);
 const resultQualifier=s.axes.every(a=>a.tied)?'（参考タイプ）':s.axes.some(a=>a.tied)?'（一部同点）':'';
 const inviteMessage=state.role==='idol'?`私のmew.診断結果は${t.name}タイプ${resultQualifier}！\n私とどんな相性になるかな？ オタク版で診断して、結果を教えてね！`:`私のmew.診断結果は${t.name}タイプ${resultQualifier}！\nあなたとどんな相性になるかな？ 診断して結果を教えてね！`;
 const inviteText=inviteMessage+'\n#ミュー診断 #アイチェ #地下アイドル\n'+ownLink(t.id);
 $('#invite-message').textContent=inviteMessage;
 on('#invite-copy',()=>copyInvite(ownLink(t.id)));on('#invite-copy-text',()=>copyInvite(inviteText,'招待文とリンクをコピーしました！'));on('#invite-x',()=>postX(inviteText));on('#leave-invite',()=>clearInvite(true));
 root.querySelectorAll('[data-share-format]').forEach(el=>el.onclick=()=>{state.shareFormat=el.dataset.shareFormat;save();root.querySelectorAll('[data-share-format]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));drawShare(s,t,p)});
 $('#nickname').oninput=e=>{state.nickname=e.target.value;save();drawShare(s,t,p)};on('#again',()=>{if(confirm('現在の結果を消して新しく診断しますか？')){state=null;save();home()}});on('#top',home);on('#result-catalog',()=>catalog(state.role,null,true));on('#download',download);on('#share-native',share);on('#x',()=>postX(shareText()));drawShare(s,t,p)}
function shareText(){const s=resultData(),p=P(s.chosen.id,state.role);return '私は'+s.chosen.name+'タイプ'+(s.axes.every(a=>a.tied)?'（参考タイプ）':s.axes.some(a=>a.tied)?'（一部同点）':'')+'！ '+p.label+'\n私との相性を診断してみてね！\n#ミュー診断 #アイチェ #地下アイドル\n'+ownLink(s.chosen.id)}
async function drawShare(s,t,p){
 const gen=++shareGeneration,c=$('#share');if(!c)return;
 const format=state.shareFormat==='detail'?'detail':'social',status=$('#share-status'),nick=state.nickname,role=roleName(state.role);
 shareFile=null;$('#share-native').disabled=true;$('#download').disabled=true;
 c.width=1200;c.height=format==='detail'?900:1200;c.setAttribute('aria-busy','true');
 status.textContent='画像を作成中…';
 try{
  const [a,b]=await Promise.all([loadImage(url(t.id)),format==='detail'?loadImage('assets/blister.webp'):Promise.resolve(null),brandReady]);
  if(gen!==shareGeneration||!c.isConnected)return;
  const params={theme:t,profile:p,role,axes:s.axes,tags:s.tags,nickname:nick,animal:a,blister:b};
  (format==='detail'?paintResultCard:paintSocialCard)(c.getContext('2d'),params);
  c.toBlob(blob=>{
   if(!c.isConnected||gen!==shareGeneration)return;
   c.setAttribute('aria-busy','false');
   if(!blob){status.textContent='画像を作成できませんでした。デザインを再選択してね。';return}
   shareFile=new File([blob],`mew-${t.id}-${format}.png`,{type:'image/png'});
   $('#share-native').disabled=false;$('#download').disabled=false;
   status.textContent=format==='detail'?'詳細カード · 1200 × 900':'SNSカード · 1200 × 1200';
  },'image/png');
 }catch{
  if(gen!==shareGeneration||!c.isConnected)return;
  c.setAttribute('aria-busy','false');status.textContent='画像を作成できませんでした。デザインを再選択してね。';
 }
}

const listingOfferKey='iche-mew-listing-offer-v1';
let listingOfferShown=false;
function offerIdolListing(){
 if(screen!=='result'||state?.role!=='idol'||listingOfferShown)return;
 try{if(localStorage.getItem(listingOfferKey)==='seen')return}catch{}
 listingOfferShown=true;
 const d=document.createElement('dialog');
 d.className='listing-offer';d.setAttribute('aria-labelledby','listing-offer-title');
 d.innerHTML='<div class="listing-offer-inner"><img src="assets/mew-logo.webp" alt="mew." width="110" height="37"><p class="listing-offer-kicker">アイドルとして活動中のあなたへ</p><h2 id="listing-offer-title">よかったら、iCHÉ.に<br>掲載しませんか？</h2><p>チェキガチャやアイドル図鑑を通じて、まだあなたを知らないファンに出会えるきっかけに。</p><a class="listing-offer-cta" href="/?entry=1">無料掲載申請へ</a><button type="button" class="listing-offer-close" autofocus>今はしない・掲載済み</button></div>';
 const remember=()=>{try{localStorage.setItem(listingOfferKey,'seen')}catch{}};
 d.querySelector('.listing-offer-cta').addEventListener('click',remember);
 d.querySelector('.listing-offer-close').addEventListener('click',()=>d.close());
 d.addEventListener('close',()=>{remember();d.remove()},{once:true});
 document.body.append(d);d.showModal();
}
function postX(text){window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(text),'_blank','noopener');offerIdolListing()}
async function copyInvite(link,message='相性診断リンクをコピーしました！'){try{await navigator.clipboard.writeText(link);toast(message)}catch{const f=document.createElement('textarea');f.value=link;f.setAttribute('readonly','');f.style.position='fixed';f.style.opacity='0';document.body.append(f);f.select();let ok=false;try{ok=document.execCommand('copy')}catch{}f.remove();if(ok)toast(message);else window.prompt('この相性診断リンクをコピーしてね。',link)}}
function saveImage(file){if(!file)return;const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function shareImage(file,text){if(!file)return;try{if(navigator.canShare?.({files:[file]})){const sharedState=state;await navigator.share({files:[file],text});if(state===sharedState)offerIdolListing();return}}catch(e){if(e.name==='AbortError')return}saveImage(file);toast('画像を保存し、Xの投稿に添付してね。')}
function download(){saveImage(shareFile)}
async function share(){if(shareFile)await shareImage(shareFile,shareText())}
const soundButton=document.querySelector('#sound-toggle');
function syncSound(){soundButton.textContent=soundEnabled()?'音 ON':'音 OFF';soundButton.setAttribute('aria-pressed',String(soundEnabled()));soundButton.setAttribute('aria-label',soundEnabled()?'キー音をオフにする':'キー音をオンにする')}
soundButton.onclick=()=>{setSoundEnabled(!soundEnabled());syncSound();if(soundEnabled())playKey()};
document.addEventListener('click',e=>{const key=e.target.closest?.('button.scale-key,button.key,button.secondary');if(key&&!key.disabled)playKey()},true);
syncSound();document.querySelector('#home').onclick=home;home();

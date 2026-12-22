/* iCHÉ. original entertainment diagnosis. 1..5 answers, 3=neutral.
   Axis signs: positive = outward, intuitive, empathetic, steady. */
const axes=[
 {id:'social',positive:'外向',negative:'内向'},
 {id:'judgment',positive:'直感',negative:'思考'},
 {id:'values',positive:'共感',negative:'自立'},
 {id:'rhythm',positive:'継続',negative:'探求'}
];
const idol=[
'初対面の人にも自分から話しかける方だ。',
'ライブ中のMCは、話すより聞く側の方が落ち着く。',
'対バンで一緒になったアイドルとは積極的に仲良くなりたい。',
'特典会で人と話すのは楽しくても、長く続くと静かに休みたくなる。',
'ステージからファンにレスをするのが好きだ。',
'SNSで多くの人と交流するより、自分の時間をゆっくり過ごす方が落ち着く。',
'ライブでファンを煽ったり、会場を盛り上げたりするのが好きだ。',
'ライブが終わった後は、一人で気持ちを落ち着かせる時間が欲しい。',
'SNSではファンに積極的に話しかけるような投稿をしたい。',
'活動の悩みがあるときは、誰かに相談する前に一人で考えたい。',
'自分の生誕祭を作るなら、まず理想の雰囲気や世界観から考える。',
'ライブ映像を見返すときは、表情や振り付けを細かく確認する。',
'ファンへのレスは事前に考えるより、その場の感覚ですることが多い。',
'SNSの反応が良かった投稿にはどんな共通点があるか考える。',
'自撮りを選ぶときは、盛れているかよりも自分が好きな雰囲気かを重視する。',
'集客が伸び悩んだときは、何が原因なのか具体的に考える。',
'歌やダンスでは、技術だけでなくその瞬間の感情を大切にしたい。',
'SNSに投稿する文章は、投稿する前によく考える方だ。',
'セットリストを見たときは、曲順の意図よりも全体の雰囲気が気になる。',
'予想外のトラブルが起きても、まず状況を整理してから動く。',
'ファンに「今日も来てよかった」と言われることが何よりうれしい。',
'ファンから求められるキャラと本来の自分が違うなら、自分らしさを優先したい。',
'いつも来てくれるファンの雰囲気が違うと気になる。',
'人から褒められることより、自分が納得できるライブができたことの方が達成感がある。',
'特典会では自分が話したいことより、相手が話したいことを優先する。',
'ファンからの意見が分かれても、自分が納得できる活動を選びたい。',
'自分だけでなく、メンバーや共演者が注目されることもうれしい。',
'アイドル仲間と意見が違うときは、無理に合わせずお互いの考えを尊重したい。',
'メンバーや共演者が落ち込んでいると、自然と気にかけてしまう。',
'活動の目標は、ファンと共有する目標より自分自身で達成したい目標を優先する。',
'同じ楽曲でも、ライブを重ねるたびに完成度を高めていきたい。',
'今までと違う雰囲気の衣装や楽曲に挑戦する機会があれば、試してみたい。',
'一時的にバズることよりも、少しずつファンとの信頼を築きたい。',
'普段はあまりしない髪型やメイクにも挑戦してみたい。',
'自分の定番のレスやチェキポーズを持っていたい。',
'SNSでは投稿内容を固定するより、新しい伝え方を試してみたい。',
'自分の担当カラーやキャラクターは長く大切にしたい。',
'今のイメージを良い意味で裏切るような表現をしてみたい。',
'アイドルとして一度決めた目標は、時間がかかっても達成したい。',
'アドリブや予定外の出来事もライブの楽しさの一つだと思う。',
'自分のファンが他のアイドルを褒めていると、少し嫉妬する。',
'かわいいと言われるより、面白いと言われる方がうれしい。',
'ステージ上と普段の自分にはギャップがある。',
'ファンに褒められると、素直に喜ぶより照れてしまう。',
'ファンには憧れの存在より、親しみやすい存在だと思われたい。',
'落ち込んでいても、ファンの前では明るく振る舞うことが多い。',
'かわいいチェキより、ふざけたチェキを撮る方が好きだ。',
'アイドルとしてだけでなく、一人の人間としても好きになってほしい。',
'他のアイドルに負けたくないという気持ちが強い。',
'ファンから甘えられるより、自分が甘えたいタイプだ。'
];
const fan=[
'初対面のオタクにも気軽に話しかけられる。',
'現場には一人で行く方が気楽だ。',
'コールや振りコピで会場全体が盛り上がるとテンションが上がる。',
'初めての現場では、周りのファンとは少し距離をとって様子を見たい。',
'推しの魅力を誰かと語り合うのが好きだ。',
'ライブ後は一人で余韻に浸る時間が欲しい。',
'SNSでオタク仲間と交流するのが楽しい。',
'推しへの気持ちはSNSで発信するより、自分の中に残しておきたい。',
'推しがMCで話しかけてきたら積極的に反応したい。',
'推し活の悩みは誰かに相談する前に、一人で整理したい。',
'アイドルを好きになるときは第一印象が大きい。',
'ライブでは歌やダンスの細かな変化にも注目する。',
'気になるアイドルは直感でライブを見に行きたくなる。',
'現場を選ぶときは出演者や時間、場所などを比較して考える。',
'推しが好きな理由を、うまく言葉にできなくても構わない。',
'推しに関する噂を見かけたら、事実を確認してから判断する。',
'ライブの技術的な完成度より、心を動かされたかを重視する。',
'特典会で伝えたいことは、事前に整理しておきたい。',
'曲を聴くときは歌詞の意味を考えるより、まず雰囲気に惹かれる。',
'推し活で気持ちが高ぶっても、大切な判断は冷静になってからする。',
'推しが楽しそうに活動していることが、自分の喜びになる。',
'周りの評価がどうであっても、自分が好きなら応援したい。',
'推しがいつもと違う表情をしていると気になる。',
'周囲と同じ応援方法より、自分が納得できる応援をしたい。',
'特典会では自分の話だけでなく、推しが話したいことも聞きたい。',
'オタク仲間と意見が違っても、無理に合わせる必要はないと思う。',
'自分だけでなく、他のファンも推しとの思い出を作れているとうれしい。',
'推しの人気ランキングや周囲の評判にはあまり左右されたくない。',
'初めて現場に来た人が困っていたら、力になりたい。',
'推し活の目標や距離感は自分自身で決めたい。',
'大きなイベントだけでなく、日々の小さな応援も大切にしたい。',
'対バンでは目当て以外のアイドルを見るのも楽しみだ。',
'一人のアイドルについて時間をかけて深く知っていきたい。',
'普段とは違う雰囲気のライブやイベントにも興味がある。',
'推し活には自分なりの習慣があり、それを続けるのが好きだ。',
'自分が普段聴かない系統のアイドル楽曲も積極的に聴いてみたい。',
'好きな楽曲は何度も繰り返し聴くことが多い。',
'推し活では新しい楽しみ方を見つけるのが好きだ。',
'推しに会えない期間が長くても、好きな気持ちは変わりにくい。',
'現場での予定外の出会いや出来事も楽しめる。',
'推しが他のファンと楽しそうに話していると、少し嫉妬する。',
'推しに認知されることは、自分にとって大きな喜びだ。',
'推しの前では普段の自分とは違う性格になる。',
'推しを目の前にすると、伝えたいことが飛んでしまう。',
'推しには自分のこともたくさん知ってもらいたい。',
'かわいい写真より、推しの素の表情や変顔に惹かれる。',
'推しの昔の写真や活動歴を調べたくなる。',
'ライブ中に推しからレスをもらえたら、しばらく幸せでいられる。',
'推しの存在は、自分が日常生活を頑張る理由の一つになっている。',
'推しに甘えたいというより、自分が支えてあげたい。'
];
const idolTags=['やきもち焼き','面白さ重視','ステージギャップ','照れ屋','親しみやすさ重視','笑顔を届けたい','おちゃめ','自然体でいたい','負けず嫌い','甘えん坊'];
const fanTags=['やきもち焼き','認知うれしい派','推し前ギャップ','推し前緊張型','自分も知ってほしい','素顔に弱い','深掘りオタク','レスに弱い','推しが原動力','支えたい派'];
const types=[
 ['rabbit','うさぎ','-+++'],['dog','犬','++++'],['hamster','ハムスター','--++'],['cockatiel','オカメインコ','+++-'],
 ['black_cat','黒猫','-+--'],['wolf','オオカミ','---+'],['fox','キツネ','+---'],['leopard','ヒョウ','++-+'],
 ['swan','白鳥','--+-'],['penguin','ペンギン','+-++'],['panda','パンダ','-+-+'],['owl','フクロウ','----'],
 ['red_panda','レッサーパンダ','+--+'],['chick','ひよこ','-++-'],['ferret','フェレット','++--'],['sea_otter','ラッコ','+-+-']
].map(([id,name,code])=>({id,name,code}));
function questions(role){
 if(!['idol','fan'].includes(role))throw Error('invalid role');
 return (role==='idol'?idol:fan).map((text,i)=>({id:role+'-'+(i+1),number:i+1,text,...(i<40?{axis:Math.floor(i/10),sign:i%2===0?1:-1}:{tag:(role==='idol'?idolTags:fanTags)[i-40]})}));
}
function shuffle(arr,random){arr=[...arr];for(let i=arr.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
// Five 10-question blocks: two per axis and two individual-tag questions in each.
// Role-specific strings can be displayed in this fixed persisted shuffled order.
function order(role,random=Math.random){
 let qs=questions(role),groups=Array.from({length:5},(_,i)=>shuffle(qs.filter(q=>i===4?!!q.tag:q.axis===i),random));
 let out=[],prev=-1;
 for(let k=0;k<5;k++){let block=[];for(let a=0;a<5;a++)block.push(...groups[a].slice(k*2,k*2+2).map(q=>({...q,group:a})));
 let arranged;for(let retry=0;retry<200;retry++){let attempt=shuffle(block,random);if(attempt[0].group!==prev&&attempt.every((q,i)=>i===0||q.group!==attempt[i-1].group)){arranged=attempt;break;}}if(!arranged){const gs=block.reduce((m,q)=>(m[q.group].push(q),m),Array.from({length:5},()=>[]));const sequence=[0,1,2,3,4].filter(x=>x!==prev).concat(prev>=0?[prev]:[]);arranged=[...sequence.map(x=>gs[x][0]),...sequence.map(x=>gs[x][1])];}for(let q of arranged)out.push(q.id);prev=arranged.at(-1).group;}
 return out;
}
function score(role,answers,{legacyTies=false}={}){
 const qs=questions(role),scores=[0,0,0,0],tags=[],evidence=[[],[],[],[]];
 for(const q of qs){let v=answers[q.id];if(!Number.isInteger(v)||v<1||v>5)return {complete:false,missing:qs.filter(q=>!Number.isInteger(answers[q.id])||answers[q.id]<1||answers[q.id]>5).map(q=>q.id)};
 if(q.tag){if(v>=4)tags.push({id:q.id,label:q.tag,strength:v});}
 else {let n=(v-3)*q.sign;scores[q.axis]+=n;evidence[q.axis].push({n,id:q.number});}}
 // Preserve the published 40-question scoring and the strength tie-break.
 // For an exactly balanced axis, use its strongest non-neutral answer in
 // canonical question order; if there is no evidence on that axis, use a
 // deterministic fallback. The result still shows its actual 50/50 score.
 const unresolved=[];
 const directions=scores.map((s,a)=>{
   if(s!==0)return s>0?'+':'-';
   const strength=evidence[a].reduce((n,e)=>n+e.n*Math.abs(e.n),0);
   if(strength!==0)return strength>0?'+':'-';
   unresolved.push(a);
   return '?';
 });
 const candidates=types.filter(t=>directions.every((v,i)=>v==='?'||t.code[i]===v));
 const neutralAxes=[];
 const resolved=directions.map((v,a)=>{
   if(v!=='?')return v;
   const strongest=[...evidence[a]].filter(e=>e.n!==0).sort((x,y)=>Math.abs(y.n)-Math.abs(x.n)||x.id-y.id)[0];
   if(strongest)return strongest.n>0?'+':'-';
   neutralAxes.push(axes[a].id);
   // A stable, explicitly non-diagnostic allocation when every answer on the
   // axis is neutral. Never reroll a result by refreshing or reordering.
   let hash=2166136261;
   for(const q of qs)if(legacyTies||!q.tag)hash=Math.imul(hash^answers[q.id],16777619);
   hash=Math.imul(hash^(a+1),2246822519);hash^=hash>>>16;
   return (hash&1)?'+':'-';
 });
 const chosen=types.find(t=>t.code===resolved.join(''));
 const undecided=unresolved.map(a=>axes[a].id);
 return {complete:true,type:chosen,candidates,undecided,neutralAxes,scores,axes:axes.map((a,i)=>({...a,positiveShare:Math.round((scores[i]+20)/40*100),negativeShare:100-Math.round((scores[i]+20)/40*100),tied:scores[i]===0,direction:resolved[i]})),tags:tags.sort((a,b)=>b.strength-a.strength||Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1))).slice(0,5)};
}
export {axes,types,questions,order,score};

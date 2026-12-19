'use strict';
window.ICHE_SHOP = [
 ...[['mooncloud','月とくも',80],['diamond','ダイヤ',100],['ghost','おばけ',100],['saturn','土星',120],['lightning','稲妻',120],['music','音符',100],['star','五芒星',100],['gamepad','ゲームコントローラー',150],['cross','クロス',150],['wings','天使の羽',180]].map(([key,name,price])=>({id:'stamp-'+key,key,name,price,type:'stamp',src:'media/stamps/'+key+'.png?v=4'})),
 ...[['blackcat','黒猫',150],['whitecat','白猫',150],['angel','天使',250],['devil','悪魔',250],['shark','サメ',200],['penguin','ペンギン',200]].map(([key,name,price])=>({id:'avatar-'+key,key,name,price,type:'avatar',src:'media/avatars/'+key+'.png?v=4'})),
 ...[['01_star','スター',180],['02_chain','チェーン',300],['03_cool','クール',300],['04_pixel','ピクセル',250],['05_zipper','ジッパー',300],['06_toast','トースト',250],['07_clear_cross','クリアクロス',400],['08_black_flame','ブラックフレイム',450],['09_mono_lace','モノクロレース',350],['10_blue_frill','ブルーフリル',350]].map(([key,name,price])=>({id:'frame-'+key,key,name,price,type:'frame',src:'media/frames/'+key+'.png'})),
 ...[['01_iche_tribal','iCHÉ. トライバル',600],['02_blue_frill','ブルーフリル',450],['03_jirai_black_pink','地雷ブラックピンク',450],['04_skeleton','スケルトン',400],['05_fluffy_paw','ふわふわ肉球',350],['06_rainbow_pearl','レインボーパール',500]].map(([key,name,price])=>({id:'cheki-'+key,key,name,price,type:'cheki',src:'media/cheki/'+key+'.png'})),
 ...[['korean','韓国ミニマル',600],['silent','サイレント',600],['pixel','レトロピクセル',750],['rose','ダークローズ',850],['night','ナイトスカイ',1000]].map(([key,name,price])=>({id:'theme-'+key,key,name,price,type:'theme',src:'media/themes/'+key+'.jpg'}))
];
window.ICHE_FREE_AVATARS=['bear','rabbit','cat','dog','ghost','chick','crown','sparkle'];
window.ICHE_FREE_STAMPS=['paw','check','sparkle','heart','crown'];

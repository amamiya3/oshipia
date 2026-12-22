// One artwork for the UI and all canvas-printed packaging.
const brandImage=new Image();
export const brandReady=new Promise(resolve=>{
 brandImage.onload=()=>resolve(true);
 brandImage.onerror=()=>resolve(false);
 brandImage.src=new URL('./assets/mew-logo.webp',import.meta.url).href;
});
export function paintBrand(g,x,y,w,maxH=Infinity){
 const h=Math.min(w*brandImage.naturalHeight/brandImage.naturalWidth,maxH);
 g.save();
 if(brandImage.complete&&brandImage.naturalWidth&&h>0){
  const width=h*brandImage.naturalWidth/brandImage.naturalHeight;
  g.drawImage(brandImage,x-width/2,y-h/2,width,h);
 }else{
  g.font='600 '+Math.min(w*.3,maxH*.8)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#57486e';g.fillText('mew.',x,y);
 }
 g.restore();
}

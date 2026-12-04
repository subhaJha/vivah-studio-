import {isScene,scenes} from "./scenes";
import type {Draft} from "./invitation";

const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
async function embed(source:string){
  const r=await fetch(source);if(!r.ok)throw Error("A media file could not be downloaded.");
  const blob=await r.blob();
  return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error("Could not embed media."));reader.readAsDataURL(blob);});
}
export async function offlineInvitation(d:Draft,assets:Record<string,string>){
  if(!isScene(d.template))throw Error("Unsupported offline theme.");
  const t=scenes[d.template];
  const art=await embed("/scenes/"+d.template+".svg");
  const images=[];
  for(const path of [d.photo,...(d.gallery??[])].filter(Boolean)){
    if(!assets[path])throw Error("A photo is unavailable.");images.push(await embed(assets[path]));
  }
  if(d.music&&!assets[d.music])throw Error("The selected song is unavailable.");
  const song=assets[d.music]||(d.soundtrack?"/music/"+d.soundtrack+".mp3":"");
  const recording=song?await embed(song):"";
  const names=esc(d.groom+" & "+d.bride);
  const date=Date.parse(d.date+"T"+(d.time||"00:00")+":00+05:30");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${names}</title><style>*{box-sizing:border-box}body{margin:0;background:${t.colors[0]};color:${t.colors[1]};text-align:center;font:18px/1.6 Georgia,serif}main{max-width:800px;margin:auto;padding:20px}img{width:100%;height:auto}h1{font-size:clamp(2.4rem,7vw,5rem);line-height:1.1}button{padding:12px 24px;background:transparent;color:inherit;border:1px solid;border-radius:25px}audio{max-width:100%}section{margin:40px auto}</style><main><img src="${art}" alt="${esc(t.description)}"><h1>${names}</h1><button id="opening">${esc(t.action)}</button><section id="details"><p>${esc(d.message)}</p><p>${esc([d.date,d.time,d.venue,d.address].filter(Boolean).join(" · "))}</p><p id="count"></p>${images.map((src,i)=>`<img alt="Wedding photograph ${i+1}" src="${src}">`).join("")}${recording?`<audio id="song" controls loop src="${recording}"></audio>`:""}${d.events.map(e=>`<p><strong>${esc(e.name)}</strong><br>${esc([e.date,e.time,e.venue].filter(Boolean).join(" · "))}</p>`).join("")}<h2>${esc(t.ending)}</h2></section><p>Maps, live RSVPs and visitor counts are available on the online invitation.</p></main><script>const details=document.getElementById('details'),btn=document.getElementById('opening'),song=document.getElementById('song');details.hidden=true;btn.onclick=()=>{details.hidden=false;btn.hidden=true;if(song){const play=()=>song.play().catch(()=>{});setTimeout(play,${Number(d.musicDelay||0)*1000})}};if(song)song.onloadedmetadata=()=>{song.currentTime=Math.min(song.duration||0,${Number(d.musicStart||0)})};const day=()=>{const diff=${Number.isFinite(date)?date:0}-Date.now();document.getElementById('count').textContent=diff>0?Math.ceil(diff/86400000)+' days until the wedding':''};day();setInterval(day,60000)</script></html>`;
}

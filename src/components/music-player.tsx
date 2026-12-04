"use client";
import { useEffect, useRef, useState } from "react";

export function MusicPlayer({src,title,start=0,delay=0}:{src:string;title:string;start?:number;delay?:number}) {
  const player=useRef<HTMLAudioElement>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function begin(){
    const audio=player.current;
    if(!audio)return;
    clearTimeout(timer.current);
    if(pending){setPending(false);return;}
    setError("");
    const play=()=>{setPending(false);void audio.play().catch(()=>setError("Press the audio player’s Play button to continue."));};
    if(delay){setPending(true);timer.current=setTimeout(play,delay*1000);}else play();
  }
  return <section className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-2 bg-[#351321] px-3 py-2 text-center text-[#ffeabc]">
    <span className="text-sm">{title}</span>
    {delay>0&&<button className="rounded-full border px-3 py-2" onClick={begin}>{pending?"Cancel scheduled playback":"Play after "+delay+"s"}</button>}
    <audio ref={player} src={src} controls loop preload="metadata" aria-label={"Play "+title} className="h-10 max-w-full"
      onLoadedMetadata={e=>{const a=e.currentTarget;if(start>0&&Number.isFinite(a.duration))a.currentTime=Math.min(start,Math.max(0,a.duration-.25));}}
      onPlay={()=>{clearTimeout(timer.current);setPending(false);setError("");}} onError={()=>setError("The recording could not load. Check the audio link.")}/>
    {error&&<small role="status">{error}</small>}
  </section>;
}

"use client";
import {useEffect,useState} from "react";
export function Countdown({date,time}:{date:string;time:string}){
 const target=Date.parse(date+"T"+(time||"00:00")+":00+05:30");
 const [seconds,setSeconds]=useState<number|null>(null);
 useEffect(()=>{
   const tick=()=>{if(!document.hidden)setSeconds(Math.max(0,Math.floor((target-Date.now())/1000)));};
   const initial=setTimeout(tick,0),clock=setInterval(tick,1000);document.addEventListener("visibilitychange",tick);
   return ()=>{clearTimeout(initial);clearInterval(clock);document.removeEventListener("visibilitychange",tick);};
 },[target]);
 if(!Number.isFinite(target)||seconds===null)return null;
 return <p className="mt-4 tabular-nums">{seconds===0?"The wedding day has arrived":`${Math.floor(seconds/86400)}d · ${Math.floor(seconds/3600)%24}h · ${Math.floor(seconds/60)%60}m · ${seconds%60}s`}</p>;
}

"use client";
import {useEffect,useRef,useState} from "react";
export function ClassicOpening({names,onOpen}:{names:string;onOpen:()=>void}){
 const [opening,setOpening]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function open(){if(opening)return;setOpening(true);timer.current=setTimeout(onOpen,matchMedia("(prefers-reduced-motion:reduce)").matches?0:850);}
 return <section className="classic-opening" data-opening={opening} aria-label="Wedding envelope"><div className="classic-letter"><div className="wax-flap"/><p>{names}</p></div><button onClick={open} disabled={opening}>Open envelope</button><button onClick={onOpen}>Skip opening</button></section>;
}

"use client";
import {sceneCopy} from "@/lib/scene-copy";
import {rituals} from "@/lib/rituals";
import {useState,useEffect,useRef} from "react";
import {scenes, type SceneId} from "@/lib/scenes";
import {dateLabel,type Draft} from "@/lib/invitation";

export default function StoryScene({id,draft,editor}:{id:SceneId;draft:Draft;editor:boolean}) {
  const root=useRef<HTMLElement>(null);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    let inView=true;
    function sync(){setVisible(inView&&!document.hidden);}
    const observer=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??true;sync();});
    if(root.current)observer.observe(root.current);
    document.addEventListener("visibilitychange",sync);
    return ()=>{observer.disconnect();document.removeEventListener("visibilitychange",sync);};
  },[]);
  const [open,setOpen]=useState(editor);
  const [step,setStep]=useState(0);
  const theme=scenes[id];
  const copy=sceneCopy[draft.language??"en"];
  const journey=draft.story??[];
  const rite=draft.rituals??rituals;
  const game=id==="retro-gaming";
  function activate(){if(game&&step<2){setStep(step+1);return;}setStep(0);setOpen(true);}

  return <section ref={root} lang={draft.language??"en"} className="story-stage text-center" data-theme={id} data-effect={theme.opening} data-open={open} style={{background:theme.colors[0],color:draft.color||theme.colors[1]}}>
    <div className="story-art" style={{backgroundImage:`url(/scenes/${id}.svg${!visible||!draft.motion?"#still":open?"#reveal":""})`}} role="img" aria-label={theme.description}/>
    <div className="relative mx-auto max-w-2xl px-6 py-10">
      <p className="text-xs uppercase tracking-[.24em]">{theme.title}</p>
      <h1 className="serif my-4 text-5xl sm:text-7xl">{draft.groom || copy.groom} &amp; {draft.bride || copy.bride}</h1>
      {open && id==="bengali-rituals" && rite.length>0 && <div className="my-5"><p className="serif text-3xl">{rite[step%rite.length]}</p><button onClick={()=>setStep(step+1)}>{copy.ritual}</button></div>}
      {open && journey.length>0 && <div className="mx-auto my-5 max-w-md rounded-xl border p-5"><small>{journey[step%journey.length].year}</small><h2 className="serif text-3xl">{journey[step%journey.length].title}</h2><p>{journey[step%journey.length].message}</p><button className="mt-3 underline" onClick={()=>setStep(step+1)}>{id==="journey-of-love"?"Next station":id==="magical-library"?"Turn the page":id==="museum-of-us"?"Next exhibit" :copy.memory}</button></div>}
      {open ? <div className="story-reveal"><p>{draft.message}</p><p className="mt-3">{dateLabel(draft.date)}</p><p className="serif mt-5 text-2xl italic">{theme.ending}</p></div> :
      <div className="flex flex-wrap items-center justify-center gap-4"><button className="rounded-full border px-5 py-3" onClick={activate}>{game?`Collect heart ${step+1} of 3`:draft.language && draft.language!=="en"?copy.play:theme.action}</button><button className="underline" onClick={()=>setOpen(true)}>{copy.skip}</button></div>}
    </div>
  </section>
}

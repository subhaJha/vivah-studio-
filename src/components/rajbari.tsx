"use client";

import { useEffect, useState } from "react";
import type { Draft } from "@/lib/invitation";
import { palaceStyle } from "@/lib/palace-design";

export function Rajbari({ draft, assets, editor }: {
  draft: Draft; assets: Record<string, string>; editor: boolean;
}) {
  const [shell, setShell] = useState("");
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/rajbari.html", { signal: controller.signal })
      .then(r => { if (!r.ok) throw Error(); return r.text(); })
      .then(setShell)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  if (!shell) return failed ? <button onClick={() => {setFailed(false); retry(attempt+1);}}>আবার চেষ্টা করুন</button> : <p role="status">আমন্ত্রণপত্র খুলছে…</p>;
  const wedding = {
    ...draft, editor, timeZone: "Asia/Kolkata",
    weddingISO: draft.date ? draft.date+"T"+(draft.time || "00:00")+":00+05:30" : "",
    venue: [draft.venue,draft.address].filter(Boolean).join(", "),
    families: [draft.groomFamily,draft.brideFamily], song: "",
    photos: assets[draft.photo] ? [{src: assets[draft.photo],caption:[draft.groom,draft.bride].filter(Boolean).join(" ও ")}] : [],
    events: draft.events.map(e=>({...e,place:e.venue,date:e.date ? new Intl.DateTimeFormat("bn-IN",{dateStyle:"full",timeZone:"UTC"}).format(new Date(e.date+"T00:00:00Z")) : ""})),
  };
  const config = JSON.stringify(wedding).replaceAll("<","\\u003c");
  const html = shell.replace(/const wedding=([\s\S]+?);\s*const art=/, (_,defaults) =>
    "const defaults="+defaults+";const wedding={...defaults,..."+config+"};if(!wedding.events.length)wedding.events=defaults.events;const art=");
  return <iframe title="রাজবাড়ির বিবাহের আমন্ত্রণপত্র" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads" className="block h-[100svh] w-full border-0" srcDoc={html.replace("</style>", () => "</style><style>#song{display:none}</style>" + palaceStyle(draft.template))} />;
}

"use client";

import { useEffect, useState } from "react";
import { Invitation } from "@/components/invitation";
import { readPreview } from "@/lib/preview-link";
import type { Draft } from "@/lib/invitation";

export default function SharedPreview() {
  const [draft,setDraft] = useState<Draft | null>();
  useEffect(()=>{
    function load() {
      try { setDraft(readPreview(location.hash)); }
      catch { setDraft(null); }
    }
    load();
    window.addEventListener("hashchange",load);
    return ()=>window.removeEventListener("hashchange",load);
  },[]);
  if(!draft) return <main className="p-8 text-center" role="status">{draft === null ? "This preview link is incomplete. Ask the sender to copy the full link again." : "Opening invitation…"}</main>;
  return <main><p className="bg-cream p-2 text-center text-sm text-wine">Invitation preview · আমন্ত্রণপত্রের প্রিভিউ</p><Invitation draft={draft}/></main>;
}

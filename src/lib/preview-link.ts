import { draftSchema, emptyDraft, type Draft } from "./invitation";

export function previewLink(draft: Draft, origin: string) {
  const safe = draftSchema.parse({...draft, slug:"", photo:"",gallery:undefined, music:"", musicName:"", rsvp:false});
  const changes = Object.fromEntries(Object.entries(safe).filter(([k,v]) =>
    JSON.stringify(v) !== JSON.stringify(emptyDraft[k as keyof Draft])
  ));
  const bytes = new TextEncoder().encode(JSON.stringify(changes));
  if(bytes.length > 8500) throw Error("This preview is too long for a messaging link. Shorten the event details or publish the invitation.");
  return origin + "/shared-preview#v1." + btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
export function readPreview(hash: string) {
  if (!/^#v1\.[A-Za-z0-9_-]{1,11334}$/.test(hash)) throw Error("Invalid preview link");
  const bytes = Uint8Array.from(atob(hash.slice(4).replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
  return draftSchema.parse({...emptyDraft,...JSON.parse(new TextDecoder().decode(bytes)),rsvp:false,photo:"",gallery:undefined,music:"",slug:""});
}

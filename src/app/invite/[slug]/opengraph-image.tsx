import {ImageResponse} from "next/og";
import {db,configured} from "@/lib/server";
import {draftSchema,slugSchema} from "@/lib/invitation";
export const size={width:1200,height:630};
export const alt="Wedding invitation";
export const contentType="image/png";
export default async function Image({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const row=configured()&&slugSchema.safeParse(slug).success?await db().from("publications").select("snapshot,expires_at").eq("slug",slug).maybeSingle():null;
 const draft=row?.data&&(!row.data.expires_at||Date.parse(row.data.expires_at)>Date.now())?draftSchema.safeParse(row.data.snapshot).data:null;
 return new ImageResponse(<div style={{display:"flex",height:"100%",width:"100%",background:"#551827",color:"#f4dbad",alignItems:"center",justifyContent:"center",padding:36}}><div style={{border:"2px solid #be9257",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",width:"100%",height:"100%",padding:26}}><span style={{fontSize:32}}>Wedding invitation</span><strong style={{fontSize:72,textAlign:"center",margin:"30px 0"}}>{draft?draft.groom+" & "+draft.bride:"Vivah Studio"}</strong><span style={{fontSize:32}}>{draft?.date} · {draft?.venue}</span></div></div>,size);
}

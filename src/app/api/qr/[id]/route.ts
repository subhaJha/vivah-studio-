import QRCode from "qrcode";
import {z} from "zod";
import {db,user,failed} from "@/lib/server";
import {siteOrigin} from "@/lib/site";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const owner=await user();if(!owner)return failed("Sign in to download a QR code.",401);
 const {id}=await params;if(!z.uuid().safeParse(id))return failed("Invalid invitation.");
 const database=db();
 const quote=await database.rpc("studio_plan_quote",{p_owner:owner.id,p_id:id,p_plan:"classic"}).single();
 if(quote.error)return failed("Could not verify entitlement.",503);
 if(!z.object({owned:z.number().min(1)}).safeParse(quote.data).success)return failed("QR download requires Classic or Royal Premium.",402);
 const publication=await database.from("publications").select("slug").eq("invitation",id).maybeSingle();
 if(publication.error||!publication.data)return failed("Publish this invitation first.",409);
 const url=new URL("/invite/"+publication.data.slug,siteOrigin()??req.url);
 return Response.json({qr:await QRCode.toDataURL(url.href,{width:500})},{headers:{"Cache-Control":"no-store"}});
}

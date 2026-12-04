import {z} from "zod";
import {db,user,media,failed} from "@/lib/server";
import {draftSchema} from "@/lib/invitation";
import {isScene} from "@/lib/scenes";

export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
  const owner=await user();
  if(!owner)return failed("Sign in to export.",401);
  const {id}=await params;
  if(!z.uuid().safeParse(id))return failed("Invalid invitation.");
  const database=db();
  const result=await database.from("invitations").select("draft").eq("owner",owner.id).eq("id",id).maybeSingle();
  if(result.error)return failed("Could not load invitation.",503);
  if(!result.data)return failed("Invitation unavailable.",404);
  const quote=await database.rpc("studio_plan_quote",{p_id:id,p_owner:owner.id,p_plan:"royal"}).single();
  if(quote.error)return failed("Could not verify the purchase.",503);
  if(!z.object({owned:z.literal(2)}).safeParse(quote.data).success)return failed("Offline export requires Royal Premium.",402);
  const draft=draftSchema.parse(result.data.draft);
  if(!isScene(draft.template))return failed("Offline export currently supports the new illustrated themes.",422);
  if(draft.songUrl)return failed("Upload an MP3 or choose a library track to embed music offline.",422);
  return Response.json({draft,assets:await media(draft)},{headers:{"Cache-Control":"private, no-store"}});
}

"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import {redirect} from "next/navigation";
import {draftSchema} from "@/lib/invitation";
import { auth, user, db } from "@/lib/server";

export async function updateProfile(_status: string, form: FormData) {
  const customer = await user();
  if (!customer) return "Sign in to update your profile.";
  const name = z
    .string()
    .trim()
    .min(1)
    .max(80)
    .safeParse(form.get("display_name"));
  if (!name.success) return "Enter a display name up to 80 characters.";
  const { error } = await (
    await auth()
  )
    .from("profiles")
    .update({ display_name: name.data })
    .eq("id", customer.id);
  if (error) return "Could not update your profile.";
  revalidatePath("/dashboard");
  return "Account settings saved.";
}

export async function manageInvitation(form:FormData){
  const owner=await user();if(!owner)redirect("/login");
  const id=z.uuid().parse(form.get("id"));
  const database=db();
  const existing=await database.from("invitations").select("draft").eq("id",id).eq("owner",owner.id).maybeSingle();
  if(existing.error||!existing.data)throw Error("Invitation unavailable.");
  if(form.get("action")==="duplicate"){
    const copy=randomUUID();
    const draft=draftSchema.parse({...existing.data.draft,slug:"wedding-"+copy});
    const result=await database.rpc("save_studio_draft",{p_id:copy,p_owner:owner.id,p_revision:0,p_draft:draft});
    if(result.error||!result.data)throw Error("Could not duplicate invitation.");
    redirect("/editor?id="+copy);
  }
  if(form.get("action")==="unpublish"){
    const result=await database.from("publications").delete().eq("invitation",id);
    if(result.error)throw Error("Could not unpublish.");
    revalidatePath("/dashboard");
  }
}

"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, user } from "@/lib/server";

export async function manage(form: FormData) {
  const admin = await user();
  if (admin?.app_metadata.role !== "admin") redirect("/login?next=admin");
  const action = form.get("action");
  const identifier = form.get("id");
  const database = db();
  if(action==="storage"){
    const mb=z.coerce.number().int().min(3).max(10240).safeParse(form.get("megabytes"));
    if(!mb.success)redirect("/admin?result=invalid");
    const result=await database.from("studio_settings").update({account_storage_bytes:mb.data*1048576}).eq("id",true);
    redirect("/admin?result="+(result.error?"error":"saved"));
  }
  if(action==="plan"){
    const input=z.object({id:z.enum(["free","classic","royal"]),paise:z.coerce.number().int().min(0).max(1000000),photos:z.coerce.number().int().min(1).max(30),hosting_days:z.coerce.number().int().min(1).max(3650).nullable()}).safeParse({id:identifier,paise:form.get("paise"),photos:form.get("photos"),hosting_days:form.get("days")||null});
    if(!input.success||(input.data.id==="free"?input.data.paise!==0:input.data.paise<100))redirect("/admin?result=invalid");
    const {id,...values}=input.data;
    const result=await database.from("invitation_plans").update(values).eq("id",id);
    revalidatePath("/"); revalidatePath("/templates");redirect("/admin?result="+(result.error?"error":"saved"));
  }
  if(action==="coupon"){
    const input=z.object({code:z.string().regex(/^[A-Z0-9-]{3,32}$/),percent_off:z.coerce.number().int().min(1).max(90),expires_on:z.iso.date(),active:z.boolean()}).safeParse({code:String(form.get("code")).trim().toUpperCase(),percent_off:form.get("percent"),expires_on:form.get("expires"),active:form.has("active")});
    if(!input.success)redirect("/admin?result=invalid");
    const result=await database.from("studio_coupons").upsert(input.data);
    redirect("/admin?result="+(result.error?"error":"saved"));
  }
  if (action === "template") {
    const input = z
      .object({
        id: z.string().max(80),
        title: z.string().trim().min(1).max(90),
        category:z.string().trim().max(40),
        plan:z.enum(["free","classic","royal"]),
        active: z.boolean(),
      })
      .safeParse({
        category:form.get("category")??"",
        plan:form.get("plan"),
        id: identifier,
        title: form.get("title"),
        active: form.get("active") === "on",
      });
    if (!input.success) redirect("/admin?view=templates&result=invalid");
    const { error } = await database
      .from("templates")
      .update({
        title: input.data.title,
        active: input.data.active,
        minimum_plan:input.data.plan,
        featured:form.has("featured"),category:input.data.category||null,
      })
      .eq("id", input.data.id);
    revalidatePath("/");
    revalidatePath("/templates");
    redirect("/admin?view=templates&result=" + (error ? "error" : "saved"));
  }
  if (action === "unpublish" && z.uuid().safeParse(identifier).success) {
    const { error } = await database
      .from("publications")
      .delete()
      .eq("invitation", identifier);
    redirect("/admin?view=invitations&result=" + (error ? "error" : "saved"));
  }
  if (
    action === "customer" &&
    z.uuid().safeParse(identifier).success &&
    identifier !== admin.id
  ) {
    const { error } = await database.auth.admin.updateUserById(
      String(identifier),
      { ban_duration: form.get("restore") === "true" ? "none" : "876000h" },
    );
    redirect("/admin?view=customers&result=" + (error ? "error" : "saved"));
  }
  if (
    action === "remove-rsvp" &&
    typeof identifier === "string" &&
    /^\d{1,18}$/.test(identifier) &&
    form.get("confirm") === "on"
  ) {
    const { data, error } = await database
      .from("rsvp_responses")
      .delete()
      .eq("id", identifier)
      .select("id")
      .maybeSingle();
    redirect(
      "/admin?view=rsvps&result=" + (error || !data ? "error" : "saved"),
    );
  }
  redirect("/admin?result=invalid");
}

import { isPalaceTemplate } from "@/lib/templates";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Editor } from "@/components/editor";
import { draftSchema, emptyDraft } from "@/lib/invitation";
import { configured, db, media, user,paymentsConfigured } from "@/lib/server";

export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; template?: string }>;
}) {
  const { id, template } = await searchParams;
  const customer = await user();
  const selection = draftSchema.shape.template.safeParse(template);
  const initial = {
    ...emptyDraft,
    ...(selection.success && isPalaceTemplate(selection.data) ? {
      message: "আমাদের বিবাহের শুভক্ষণে আপনাদের সাদর আমন্ত্রণ।",
      events: ["গায়ে হলুদ", "মেহেন্দি", "সঙ্গীত", "বরযাত্রী ও বিয়ে", "বৌভাত ও রিসেপশন"].map(name => ({name, date: "", time: "", venue: ""})),
    } : {}),
    template: selection.success ? selection.data : emptyDraft.template,
  };
  if (!customer) {
    if (id) notFound();
    return (
      <Editor
        key={initial.template}
        id=""
        initial={initial}
        revision={0}
        demo
        accountAvailable={configured()}
      />
    );
  }
  if (!id) {
    const newId = randomUUID();
    return (
      <Editor
        key={newId}
        id={newId}
        paymentAvailable={paymentsConfigured()}
        initial={{...initial,slug:"wedding-"+newId}}
        revision={0}
      />
    );
  }
  if (!z.uuid().safeParse(id).success) notFound();
  const database = db();
  const [invitation, publication] = await Promise.all([
    database
      .from("invitations")
      .select("draft,revision")
      .eq("id", id)
      .eq("owner", customer.id)
      .maybeSingle(),
    database
      .from("publications")
      .select("slug,invitations!inner(owner)")
      .eq("invitation", id)
      .eq("invitations.owner", customer.id)
      .maybeSingle(),
  ]);
  if (invitation.error || publication.error)
    throw new Error("Could not load invitation.");
  if (!invitation.data) notFound();
  const quote=await database.rpc("studio_plan_quote",{p_owner:customer.id,p_id:id,p_plan:"royal"}).single();
  const level=z.object({owned:z.number()}).safeParse(quote.data);
  const draft = draftSchema.parse(invitation.data.draft);
  return (
    <Editor
      key={id}
      id={id}
      owned={level.data?.owned??0}
      paymentAvailable={paymentsConfigured()}
      initial={draft}
      revision={invitation.data.revision}
      published={publication.data?.slug}
      initialAssets={await media(draft)}
    />
  );
}

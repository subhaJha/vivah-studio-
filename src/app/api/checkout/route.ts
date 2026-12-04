import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db, failed, paymentsConfigured, sameOrigin, user } from "@/lib/server";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return failed("Invalid origin.", 403);
  if (!paymentsConfigured())
    return failed("Demo mode. Live checkout is disabled.", 503);
  const customer = await user();
  if (!customer) return failed("Sign in to continue.", 401);
  const parsed = z
    .object({ id: z.uuid(),plan:z.enum(["classic","royal"]),coupon:z.string().trim().max(32).optional() })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return failed("Invalid invitation.");
  const database = db();
  const invitation = await database
    .from("invitations")
    .select("template")
    .eq("id", parsed.data.id)
    .eq("owner", customer.id)
    .maybeSingle();
  if (invitation.error) return failed("Could not load invitation.", 503);
  if (!invitation.data) return failed("Invitation unavailable.", 404);
  const invitationId = parsed.data.id;
  const templateId = invitation.data.template;
  const plan=parsed.data.plan;
  const quote=await database.rpc("studio_plan_quote",{p_owner:customer.id,p_id:invitationId,p_plan:plan}).single();
  const row= z.object({amount:z.number().int().nonnegative(),owned:z.number().int()}).safeParse(quote.data);
  if(quote.error || !row.success) return failed("Could not calculate the upgrade price.",503);
  if(row.data.owned >= (plan==="royal" ? 2 : 1)) return failed("This invitation already includes that plan.",409);
  let amount=row.data.amount;
  const coupon=parsed.data.coupon?.toUpperCase();
  if(coupon){
    const offer=await database.from("studio_coupons").select("percent_off").eq("code",coupon).eq("active",true).gte("expires_on",new Date().toISOString().slice(0,10)).maybeSingle();
    if(offer.error)return failed("Could not check coupon.",503);
    if(!offer.data)return failed("This coupon is unavailable.");
    amount=Math.round(amount*(100-offer.data.percent_off)/100);
  }
  if(amount<=0) return failed("Please contact the studio to reconcile this invitation.",409);
  const existingOrder = () =>
    database
      .from("orders")
      .select("provider_order")
      .eq("invitation", invitationId)
      .eq("template", templateId)
      .eq("amount", amount)
      .eq("target_plan",plan)
      .maybeSingle();
  const checkout = (order: string) =>
    Response.json({ order, amount, key: process.env.RAZORPAY_KEY_ID });
  const existing = await existingOrder();
  if (existing.error) return failed("Could not check previous orders.", 503);
  if (existing.data) return checkout(existing.data.provider_order);

  try {
    const result = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(
            process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET,
          ).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: randomUUID(),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) return failed("Checkout could not start.", 502);
    const order = z
      .object({
        id: z.string().startsWith("order_"),
        amount: z.literal(amount),
        currency: z.literal("INR"),
      })
      .parse(await result.json());
    const { error } = await database.from("orders").insert({
      provider_order: order.id,
      invitation: invitationId,
      template: templateId,
      target_plan:plan,
      coupon_code:coupon||null,
      amount,
    });
    if (error?.code === "23505") {
      const winner = await existingOrder();
      if (winner.data) return checkout(winner.data.provider_order);
    }
    if (error) return failed("Could not record checkout.", 503);
    return checkout(order.id);
  } catch {
    return failed("Checkout provider is unavailable.", 502);
  }
}

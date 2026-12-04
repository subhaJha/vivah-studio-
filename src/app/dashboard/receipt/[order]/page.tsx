import {notFound,redirect} from "next/navigation";
import {db,user} from "@/lib/server";
import Link from "next/link";
export default async function Receipt({params}:{params:Promise<{order:string}>}){
 const customer=await user();if(!customer)redirect("/login");
 const {order}=await params;
 const result=await db().from("orders").select("provider_order,amount,target_plan,created_at,invitations!inner(owner),payments(provider_payment,status)").eq("provider_order",order).eq("invitations.owner",customer.id).maybeSingle();
 if(result.error)throw Error("Could not load receipt.");
 const paid=result.data?.payments.find(p=>p.status==="captured");
 if(!result.data||!paid)notFound();
 return <main className="mx-auto max-w-xl p-8"><Link href="/dashboard">Dashboard</Link><h1 className="serif my-6 text-4xl">Payment receipt</h1><p>Vivah Studio · {result.data.target_plan??"Invitation"} invitation</p><dl className="my-6 grid gap-2"><dt>Amount received</dt><dd>₹{(result.data.amount/100).toFixed(2)}</dd><dt>Order</dt><dd>{order}</dd><dt>Payment reference</dt><dd>{paid.provider_payment}</dd></dl></main>;
}

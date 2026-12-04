import Link from "next/link";
import {notFound} from "next/navigation";
import {getCatalog} from "@/lib/catalog";
import {siteOrigin} from "@/lib/site";
type Props={params:Promise<{category:string}>};
export async function generateMetadata({params}:Props){
 const {category}=await params;
 return {title:category+" wedding invitation templates · Vivah Studio",alternates:{canonical:siteOrigin()?"/themes/"+category:undefined}};
}
export default async function Category({params}:Props){
 const {category}=await params;
 const designs=(await getCatalog()).filter(t=>t.category.toLowerCase()===category);
 if(!designs.length)notFound();
 return <main className="mx-auto max-w-5xl px-5 py-12"><Link href="/templates">All templates</Link><h1 className="serif my-7 text-5xl">{designs[0].category} wedding invitations</h1><div className="grid gap-5 sm:grid-cols-2">{designs.map(t=><Link href={"/preview/"+t.id} key={t.id} className="rounded-2xl border bg-white p-6"><h2 className="serif text-3xl">{t.title}</h2><p>{t.description}</p></Link>)}</div></main>;
}

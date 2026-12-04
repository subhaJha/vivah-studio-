import Studio from "@/components/studio";
import { getCatalog,getPlans } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export default async function Home() {
  return <Studio catalog={await getCatalog()} pricing={await getPlans()} />;
}

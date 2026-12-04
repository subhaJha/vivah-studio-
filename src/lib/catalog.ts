import { plans,type Plan,type PlanCatalog } from "./plans";
import { templates } from "./templates";
import { configured, db } from "./server";

export async function getCatalog() {
  if (!configured()) return templates;
  const { data, error } = await db()
    .from("templates")
    .select("id,title,minimum_plan,featured,category")
    .eq("active", true);
  if (error) throw error;
  return templates.flatMap((template) => {
    const row = data.find((item) => item.id === template.id);
    return row
      ? [{ ...template, title: row.title,plan:row.minimum_plan,featured:row.featured,category:row.category||template.category }]
      : [];
  });
}

export async function getPlans():Promise<PlanCatalog>{
 if(!configured())return plans;
 const result=await db().from("invitation_plans").select("id,paise,photos");
 if(result.error)throw Error("Could not load pricing.");
 const current={...plans} as PlanCatalog;
 for(const row of result.data){const id=row.id as Plan;if(Object.hasOwn(plans,id))current[id]={...plans[id],paise:row.paise,photos:row.photos};}
 return current;
}

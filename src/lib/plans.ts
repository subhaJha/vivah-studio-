import { isScene } from "./scenes";
export const plans = {
  free: {name:"Free",paise:0,photos:1,summary:"A static invitation, a couple portrait and a guest link."},
  classic: {name:"Classic",paise:9900,photos:10,summary:"Animation, music, maps and a wedding itinerary."},
  royal: {name:"Royal Premium",paise:29900,photos:30,summary:"Cinematic themes, music timing and guest responses."},
} as const;
export type Plan = keyof typeof plans;
export function defaultPlan(id:string):Plan {
  if(isScene(id) || ["rajbari","nouka-bilas","deepabali","padma-kunja","chandra-mahal"].includes(id)) return "royal";
  return ["ivory-dreams","golden-hour"].includes(id) ? "free" : "classic";
}

export type PlanCatalog=Record<Plan,{name:string;paise:number;photos:number;summary:string}>;

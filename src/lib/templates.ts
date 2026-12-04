import { scenes, sceneIds } from "./scenes";
import type { Plan } from "./plans";
export type Template = {
  plan?: Plan;
  featured?:boolean;
  id: string;
  title: string;
  category: string;
  price: number;
  theme: string;
  accent: string;
  flower: string;
  description: string;
};
export function isPalaceTemplate(id: string) {
  return ["rajbari", "padma-kunja", "chandra-mahal", "nouka-bilas", "deepabali"].includes(id);
}
export const templates: Template[] = [
  {
    id: "royal-bengali",
    title: "Royal Bengali",
    category: "Traditional",
    price: 0,
    theme: "linear-gradient(145deg,#611e34,#a93e56)",
    accent: "#e9bb7c",
    flower: "✿",
    description: "A timeless celebration of Bengali traditions",
  },
  {
    id: "rajbari",
    title: "Rajbari · রাজবাড়ি",
    category: "Traditional",
    price: 0,
    theme: "linear-gradient(145deg,#320811,#74192c)",
    accent: "#e2bf74",
    flower: "❦",
    description: "A Bengali palace invitation with velvet curtains, shubhodrishti and illustrated celebration cards",
  },
  {
    id: "padma-kunja",
    title: "Padma Kunja · পদ্মকুঞ্জ",
    category: "Floral",
    price: 0,
    theme: "linear-gradient(145deg,#103d36,#45725e)",
    accent: "#f2ceaf",
    flower: "❀",
    description: "A lotus garden ceremony in jade silk, with rose-gold petals and Bengali wedding rituals",
  },
  {
    id: "chandra-mahal",
    title: "Chandra Mahal · চন্দ্রমহল",
    category: "Royal",
    price: 0,
    theme: "linear-gradient(145deg,#151734,#414478)",
    accent: "#e2def7",
    flower: "☾",
    description: "A moonlit Bengali palace with silver stars, indigo curtains and illustrated festivities",
  },
  {
    id: "nouka-bilas", title: "Nouka Bilas · নৌকাবিলাস", category: "Traditional",
    price: 0, theme: "linear-gradient(135deg,#10405a,#317d81)", accent: "#ffe0a7", flower: "≈",
    description: "Set sail beneath a saffron sky, with riverboats and rippling gold water.",
  },
  {
    id: "deepabali", title: "Deepabali · দীপাবলি", category: "Royal",
    price: 0, theme: "linear-gradient(135deg,#321138,#943c49)", accent: "#ffc878", flower: "✧",
    description: "A lamp-lit palace with brass diyas, embroidered borders and warm amber light.",
  },
  {
    id: "ivory-dreams",
    title: "Ivory Dreams",
    category: "Minimal",
    price: 0,
    theme: "linear-gradient(145deg,#eee3d3,#f9f5ee)",
    accent: "#886d52",
    flower: "❀",
    description: "Soft, minimal and effortlessly elegant",
  },
  {
    id: "palace-affair",
    title: "Palace Affair",
    category: "Royal",
    price: 0,
    theme: "linear-gradient(145deg,#253b38,#52776c)",
    accent: "#e9c793",
    flower: "✧",
    description: "A royal celebration with heritage charm",
  },
  {
    id: "blush-bloom",
    title: "Blush & Bloom",
    category: "Floral",
    price: 0,
    theme: "linear-gradient(145deg,#d9a6a5,#f6ded7)",
    accent: "#763b4a",
    flower: "❁",
    description: "Romantic florals and delicate details",
  },
  {
    id: "golden-hour",
    title: "Golden Hour",
    category: "Modern",
    price: 0,
    theme: "linear-gradient(145deg,#a87c50,#e6cba3)",
    accent: "#fff3d9",
    flower: "✦",
    description: "Warm tones for an unforgettable day",
  },
  {
    id: "midnight-vows",
    title: "Midnight Vows",
    category: "Royal",
    price: 0,
    theme: "linear-gradient(145deg,#1b243c,#43547d)",
    accent: "#e4c48e",
    flower: "✧",
    description: "Modern luxury after dark",
  },
  ...sceneIds.map(id=>({id,title:scenes[id].title,description:scenes[id].description,category:scenes[id].category,price:299,theme:scenes[id].colors[0],accent:scenes[id].colors[1],flower:""})),
];

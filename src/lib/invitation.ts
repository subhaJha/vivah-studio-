import {rituals} from "./rituals";
import { sceneIds } from "./scenes";
import { z } from "zod";

const text = (length: number) => z.string().trim().max(length);
const url = z.union([z.literal(""), z.url({ protocol: /^https$/ })]);
const asset = z.union([
  z.literal(""),
  z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp|mp3)$/),
]);
export const slugSchema = z
  .string()
  .min(3)
  .max(72)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const draftSchema = z.object({
  template: z.enum([
    "royal-bengali",
    "rajbari",
    ...sceneIds,
    "nouka-bilas",
    "deepabali",
    "padma-kunja",
    "chandra-mahal",
    "ivory-dreams",
    "palace-affair",
    "blush-bloom",
    "golden-hour",
    "midnight-vows",
  ]),
  language:z.enum(["en","bn","hi"]).optional(),
  story:z.array(z.object({year:text(24),title:text(100),message:text(500)})).max(20).optional(),
  rituals:z.array(z.enum(rituals)).max(7).optional(),
  bride: text(60),
  groom: text(60),
  groomFather: text(80).optional(),
  groomMother: text(80).optional(),
  brideFather: text(80).optional(),
  brideMother: text(80).optional(),
  groomFamily: text(80).optional(),
  brideFamily: text(80).optional(),

  message: text(800),
  date: z.union([z.literal(""), z.iso.date()]),
  time: z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]),
  venue: text(160),
  address: text(300),
  maps: url,
  photo: asset,
  gallery:z.array(z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/)).max(30).optional(),
  music: asset,
  musicStart: z.number().int().min(0).max(86400).optional(),
  musicDelay: z.number().int().min(0).max(120).optional(),
  musicName: text(120).optional(),
  soundtrack: z.enum(["river-at-dawn","festival-lights"]).optional(),
  songUrl: url.optional(),
  color: z.union([z.literal(""), z.string().regex(/^#[a-fA-F0-9]{6}$/)]),
  font: z.enum(["serif", "sans"]),
  background: z.enum(["classic", "pattern"]),
  ornaments: z.boolean(),
  motion: z.boolean(),
  rsvp: z.boolean(),
  slug: text(72),
  events: z
    .array(
      z.object({
        name: text(80),
        dress: text(80).optional(),
        colour: z.string().regex(/^#[a-f0-9]{6}$/i).optional(),
        date: z.union([z.literal(""), z.iso.date()]),
        time: text(5),
        venue: text(160),
      }),
    )
    .max(20),
});
export const publishSchema = draftSchema.refine(
  (d) =>
    d.bride &&
    d.groom &&
    d.date &&
    d.venue &&
    slugSchema.safeParse(d.slug).success,
  "Enter both names, a wedding date, a venue, and a lowercase link slug with optional hyphens.",
);
export const rsvpSchema = z
  .object({
    name: text(100).pipe(z.string().min(1)),
    attending: z.boolean(),
    guests: z.number().int().min(0).max(12),
    message: text(500),
  })
  .refine((r) => (r.attending ? r.guests > 0 : r.guests === 0));
export type Draft = z.infer<typeof draftSchema>;
export const emptyDraft: Draft = {
  template: "royal-bengali",
  bride: "",
  groom: "",
  message:
    "Together with our families, we invite you to celebrate our wedding.",
  date: "",
  time: "",
  venue: "",
  address: "",
  maps: "",
  photo: "",
  music: "",
  color: "",
  font: "serif",
  background: "classic",
  ornaments: true,
  motion: true,
  rsvp: false,
  slug: "",
  events: [],
};
export const sampleDraft: Draft = {
  ...emptyDraft,
  rsvp:true,
  story:[{year:"হলুদ · 10 Dec",title:"The courtyard gathering",message:"Join our families for turmeric, flowers and music."},{year:"11 Dec",title:"Our wedding",message:"Meet us for the ceremony in Kolkata."},{year:"13 Dec",title:"The reception",message:"Return for an evening of celebration."}],
  bride: "Puja",
  groom: "Souvik",
  date: "2026-12-11",
  time: "18:30",
  venue: "The Grand Palace, Kolkata",
  address: "Kolkata, West Bengal",
  events: [
    { name: "Haldi", date: "2026-12-10", time: "11:00", venue: "Courtyard" },
    { name: "Wedding", date: "2026-12-11", time: "18:30", venue: "Grand Hall" },
    {
      name: "Reception",
      date: "2026-12-13",
      time: "19:00",
      venue: "Grand Hall",
    },
  ],
};
export function dateLabel(date: string) {
  return date
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(date + "T00:00:00Z"))
    : "";
}

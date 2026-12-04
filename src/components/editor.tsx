"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {rituals} from "@/lib/rituals";
import { soundtracks } from "@/lib/soundtrack";
import { previewLink } from "@/lib/preview-link";
import { Invitation } from "@/components/invitation";
import { draftSchema, publishSchema, type Draft } from "@/lib/invitation";
import { templates, isPalaceTemplate } from "@/lib/templates";

type CheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  handler: (receipt: Record<string, string>) => void;
  modal: { ondismiss: () => void };
};
type RazorpayWindow = Window & {
  Razorpay?: new (options: CheckoutOptions) => {
    open: () => void;
    on: (name: string, fn: () => void) => void;
  };
};
const events = [
  "Engagement",
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Wedding ceremony",
  "Reception",
  "Custom event",
];
const tabs = [
  "Couple",
  "Wedding",
  "Events",
  "Design",
  "Music",
  "Sharing",
  "RSVP",
] as const;
const demoKey = "vivah-studio-draft-v2";
const labelClass = "block text-sm font-medium";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={labelClass}>
      {label}
      {children}
    </label>
  );
}

export function Editor({
  id,
  initial,
  revision,
  published,
  owned=0,
  paymentAvailable=false,
  demo = false,
  accountAvailable = true,
  initialAssets = {},
}: {
  id: string;
  initial: Draft;
  revision: number;
  published?: string;
  owned?:number;
  paymentAvailable?:boolean;
  demo?: boolean;
  accountAvailable?: boolean;
  initialAssets?: Record<string, string>;
}) {
  const { register, control, getValues, setValue, reset } = useForm<Draft>({
    defaultValues: initial,
  });
  const timeline = useFieldArray({ control, name: "events" });
  const values = useWatch({ control, defaultValue: initial }) as Draft;
  const json = JSON.stringify(values);
  const saved = useRef(JSON.stringify(initial));
  const version = useRef(revision);
  const pending = useRef<Promise<boolean> | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Couple");
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [working, setWorking] = useState(false);
  const [assets, setAssets] = useState(initialAssets);
  const [shared, setShared] = useState("");
  const [live, setLive] = useState(published);
  const [qr, setQr] = useState("");
  const [coupon,setCoupon]=useState("");
  const [ready, setReady] = useState(!demo);

  useEffect(() => {
    if (!demo) return;
    let restoredAsset: Record<string,string> | undefined;
    try {
      const stored = JSON.parse(localStorage.getItem(demoKey) ?? "null");
      const parsed = draftSchema.safeParse(stored);
      if (parsed.success) {
        const cached = parsed.data.music ? localStorage.getItem(demoKey + "-audio") : null;
        const recording = cached ? JSON.parse(cached) : null;
        const restored = recording?.path === parsed.data.music && typeof recording.source === "string";
        if (restored) restoredAsset = {[parsed.data.music]: recording.source};
        const data = {
          ...parsed.data,
          photo: "",
          gallery: [],
          music: restored ? parsed.data.music : "",
          template:
            stored.entryTemplate === initial.template
              ? parsed.data.template
              : initial.template,
        };
        reset(data);
        saved.current = JSON.stringify(data);
      }
    } catch {
      /* The demo can start with an empty draft. */
    }
    const readyTimer = setTimeout(() => { if (restoredAsset) setAssets(restoredAsset); setReady(true); }, 0);
    return () => clearTimeout(readyTimer);
  }, [demo, initial.template, reset]);

  async function request(action: "save" | "publish", draft: Draft) {
    const response = await fetch("/api/workspace", {
      signal: AbortSignal.timeout(15000),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, revision: version.current, draft, action }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    return result as { revision: number; slug?: string };
  }

  const save = useRef<(manual?: boolean) => Promise<boolean>>(
    async () => false,
  );
  useEffect(() => {
    save.current = async (manual = false) => {
      while (pending.current) await pending.current;
      const draft = getValues();
      const snapshot = JSON.stringify(draft);
      if (
        snapshot === saved.current &&
        (!manual || demo || version.current > 0)
      )
        return true;
      const parsed = draftSchema.safeParse(draft);
      if (!parsed.success) {
        if (manual)
          setNotice(
            parsed.error.issues[0].path.join(".") +
              ": " +
              parsed.error.issues[0].message,
          );
        return false;
      }
      if (!demo) setSaving(true);
      const operation = (async () => {
        try {
          if (demo) {
            localStorage.setItem(
              demoKey,
              JSON.stringify({
                ...parsed.data,
                entryTemplate: initial.template,
              }),
            );
          } else {
            const result = await request("save", parsed.data);
            if (version.current === 0)
              history.replaceState(null, "", "/editor?id=" + id);
            version.current = result.revision;
          }
          saved.current = snapshot;
          setNotice(demo ? "Draft saved in this browser." : "Draft saved.");
          return true;
        } catch (error) {
          setNotice(
            error instanceof Error
              ? error.message
              : "Could not save your draft.",
          );
          return false;
        } finally {
          pending.current = null;
          if (!demo) setSaving(false);
        }
      })();
      // The demo write has no await and completes immediately.
      if (!demo) pending.current = operation;
      return operation;
    };
  });
  useEffect(() => {
    if (!ready || json === saved.current) return;
    const timer = setTimeout(() => void save.current(), 750);
    return () => clearTimeout(timer);
  }, [json, ready]);
  useEffect(() => {
    const protect = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(getValues()) === saved.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [getValues]);

  async function upload(file: File | undefined, field: "photo" | "music" | "gallery") {
    if (!file) return;
    if(field==="gallery" && (getValues("gallery")?.length ?? 0)>=30){setNotice("A gallery holds up to 30 photos.");return;}
    function attach(path:string){if(field==="gallery")setValue("gallery",[...(getValues("gallery")||[]),path]);else setValue(field,path);}
    if (file.size > 3145728) {
      setNotice("Select a file up to 3 MB.");
      return;
    }
    setWorking(true);
    try {
      if (demo) {
        let path =
          field === "photo"
            ? "00000000-0000-0000-0000-000000000000/00000000-0000-0000-0000-000000000001.jpg"
            : "00000000-0000-0000-0000-000000000000/00000000-0000-0000-0000-000000000002.mp3";
        if(field==="gallery") path=crypto.randomUUID()+"/"+crypto.randomUUID()+".jpg";
        const source = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        let persisted = false;
        if (field === "music") {
          path = crypto.randomUUID()+"/"+crypto.randomUUID()+".mp3";
          try {
            localStorage.setItem(demoKey+"-audio",JSON.stringify({path,source}));
            persisted = true;
          } catch { /* Storage may be full or disabled. Playback still works. */ }
        }
        setAssets((prev) => ({ ...prev, [path]: source }));
        attach(path);
        setNotice(persisted ? "Song saved in this browser." : "Media added for this preview session.");
      } else {
        const form = new FormData();
        form.set("file", file);
        const response = await fetch("/api/asset", {
          signal: AbortSignal.timeout(20000),
          method: "POST",
          body: form,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        setAssets((prev) => ({ ...prev, [result.path]: result.url }));
        attach(result.path);
        setNotice("Media uploaded.");
      }
      if (field === "music") {
        setValue("musicName",file.name.slice(0,120));
        setValue("soundtrack",undefined);
        setValue("songUrl","");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setWorking(false);
    }
  }

  async function publish() {
    const parsed = publishSchema.safeParse(getValues());
    if (!parsed.success) {
      setNotice(parsed.error.issues[0].message);
      return;
    }
    setWorking(true);
    try {
      if (!(await save.current(true))) return;
      const result = await request("publish", parsed.data);
      setLive(result.slug);
      setTab("Sharing");
      setShared(location.origin + "/invite/" + result.slug);
      setQr("");
      setNotice("Invitation published. Your guest link is ready.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Publishing failed.");
    } finally {
      setWorking(false);
    }
  }

  async function checkout(plan:"classic"|"royal") {
    setWorking(true);
    setNotice("Preparing checkout…");
    try {
      if (!(await save.current(true))) return;
      const win = window as RazorpayWindow;
      if (!win.Razorpay)
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          const fail = () => {
            clearTimeout(timeout);
            script.remove();
            reject(new Error("Checkout could not load. Please try again."));
          };
          const timeout = setTimeout(fail, 12000);
          script.onload = () => {
            clearTimeout(timeout);
            resolve();
          };
          script.onerror = fail;
          document.head.append(script);
        });
      if (!win.Razorpay) throw new Error("Checkout could not load.");
      const response = await fetch("/api/checkout", {
        signal: AbortSignal.timeout(15000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id,plan,coupon }),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.message);
      const control = new win.Razorpay({
        key: order.key,
        order_id: order.order,
        amount: order.amount,
        currency: "INR",
        name: "Vivah Studio",
        handler: async (receipt) => {
          setNotice("Verifying payment…");
          try {
            const verified = await fetch("/api/checkout/verify", {
              signal: AbortSignal.timeout(15000),
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(receipt),
            });
            const result = await verified.json();
            if (!verified.ok) throw new Error(result.message);
            setNotice(
              result.status === "captured"
                ? "Payment verified. Your invitation is ready to publish."
                : result.status === "failed"
                  ? "Payment failed. Check your order history before retrying."
                  : "Payment submitted. Try publishing once the payment is captured.",
            );
          } catch {
            setNotice(
              "Check your order history for payment status before retrying.",
            );
          }
        },
        modal: {
          ondismiss: () =>
            setNotice(
              "Checkout closed. You can retry if payment was incomplete.",
            ),
        },
      });
      control.on("payment.failed", () =>
        setNotice("Payment failed. You can retry checkout."),
      );
      control.open();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Checkout failed.");
    } finally {
      setWorking(false);
    }
  }

  const link = () => location.origin + "/invite/" + live;
  function leave(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      JSON.stringify(getValues()) !== saved.current &&
      !confirm("Leave the editor with unsaved changes?")
    )
      event.preventDefault();
  }

  return (
    <main className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e7d7ca] bg-white px-5 py-4">
        <div>
          <Link
            href={demo ? "/templates" : "/dashboard"}
            onClick={leave}
            className="text-sm text-wine underline"
          >
            {demo ? "Templates" : "Dashboard"}
          </Link>
          <h1 className="serif text-2xl">Invitation editor</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={working || saving || !ready}
            onClick={() =>
              void save.current(true).then((ok) => {
                if (ok)
                  setNotice(
                    demo ? "Draft saved in this browser." : "Draft saved.",
                  );
              })
            }
          >
            {saving ? "Saving…" : "Save draft"}
          </Button>
          <Button size="sm" variant="outline" disabled={!ready} onClick={() => {
            setTab("Sharing");
            if (live) { setShared(link()); return; }
            try {setShared(previewLink(getValues(), location.origin));}
            catch (error) { setShared(""); setNotice(error instanceof Error ? error.message : "Could not create preview link."); }
          }}>{live ? "Share invitation" : "Get preview link"}</Button>
          {!demo && owned<2 && <><input className="rounded-lg border px-2" aria-label="Coupon code" placeholder="Coupon code (optional)" value={coupon} maxLength={32} onChange={e=>setCoupon(e.target.value)}/>{(["classic","royal"] as const).filter(p=>p==="royal"||owned===0).map(plan=><Button key={plan} size="sm" variant="outline" disabled={working||!ready||!paymentAvailable} title={paymentAvailable?undefined:"Online payment is not configured"} onClick={()=>void checkout(plan)}>Upgrade to {plan==="classic"?"Classic":"Royal Premium"}</Button>)}</>}
          {demo ? (
            accountAvailable && (
              <Button size="sm" asChild>
                <Link href="/login" onClick={leave}>
                  Sign in to publish
                </Link>
              </Button>
            )
          ) : (
            <Button
              size="sm"
              disabled={working || !ready}
              onClick={() => void publish()}
            >
              Publish
            </Button>
          )}
        </div>
      </header>
      {shared && <section aria-label="Share invitation" className="mx-5 my-3 grid max-w-xl gap-2 rounded-xl border bg-white p-4">
        <label className="text-sm font-semibold">{live ? "Published guest link" : "Shareable preview link"}
          <input readOnly className="field mt-1 w-full" value={live ? link() : shared} onFocus={e=>e.target.select()} />
        </label>
        {!live && <p className="text-sm">Anyone with this link can see the invitation details as they are now. Uploaded media and RSVPs are available on published invitations. Generate a fresh link after editing.</p>}
        <div className="flex flex-wrap gap-4"><button type="button" onClick={async()=>{try {await navigator.clipboard.writeText(live ? link() : shared);setNotice("Link copied.");}catch {setNotice("Select and copy the link above.");}}}>Copy guest link</button>
        <a target="_blank" rel="noopener noreferrer" href={"https://wa.me/?text="+encodeURIComponent(live ? link() : shared)}>WhatsApp</a></div>
      </section>}
      <p aria-live="polite" className="min-h-10 px-5 py-2 text-sm text-wine">
        {saving
          ? "Saving your draft to your account…"
          : notice ||
            (demo
              ? "Demo workspace · Drafts stay in this browser. Uploaded media is previewed for this session."
              : live
                ? "Published · Draft edits are private until republished."
                : "Private draft")}
      </p>
      <div className="mx-5 mb-4 lg:hidden">
        <Button size="sm" variant="outline" asChild>
          <a href="#preview">Jump to preview ↓</a>
        </Button>
      </div>
      <div className="grid lg:grid-cols-[minmax(310px,380px)_1fr]">
        <details open className="border-b border-r bg-white p-5">
          <summary className="mb-3 cursor-pointer font-semibold">
            Customization
          </summary>
          <div className="flex flex-wrap gap-1 border-b pb-3">
            {tabs.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={tab === item}
                onClick={() => setTab(item)}
                className={`rounded-lg px-3 py-2 text-sm ${tab === item ? "bg-wine text-white" : "text-wine"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4">
            {tab === "Couple" && (
              <>
                <Field label="Bride name">
                  <input
                    className="field"
                    maxLength={60}
                    {...register("bride")}
                  />
                </Field>
                <Field label="Groom name">
                  <input
                    className="field"
                    maxLength={60}
                    {...register("groom")}
                  />
                </Field>
                {isPalaceTemplate(values.template) && ([["groomFather","বরের পিতা"],["groomMother","বরের মাতা"],["brideFather","কনের পিতা"],["brideMother","কনের মাতা"],["groomFamily","বরের পরিবার"],["brideFamily","কনের পরিবার"]] as const).map(([key,label]) => <Field key={key} label={label}><input className="field" maxLength={80} {...register(key)} /></Field>)}
                {values.template==="bengali-rituals"&&<fieldset><legend>Wedding rituals</legend>{rituals.map(r=><label key={r} className="block"><input type="checkbox" checked={(values.rituals??rituals).includes(r)} onChange={e=>setValue("rituals",rituals.filter(x=>x===r?e.target.checked:(values.rituals??rituals).includes(x)))}/> {r}</label>)}</fieldset>}
                <fieldset className="grid gap-2"><legend>Our story · Royal Premium</legend>{(values.story||[]).map((_,i)=><div className="grid gap-2 rounded-xl border p-3" key={i}><Field label="Year or date"><input className="field" {...register(`story.${i}.year`)}/></Field><Field label="Milestone"><input className="field" {...register(`story.${i}.title`)}/></Field><Field label="Memory"><textarea className="field" {...register(`story.${i}.message`)}/></Field><button onClick={()=>setValue("story",values.story?.filter((_,j)=>i!==j))}>Remove milestone</button></div>)}<Button variant="outline" disabled={(values.story?.length??0)>=20} onClick={()=>setValue("story",[...(values.story??[]),{year:"",title:"",message:""}])}>Add milestone</Button></fieldset>
                <Field label="Story controls language"><select className="field" {...register("language")}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></Field>
                <Field label="Introduction">
                  <textarea
                    className="field"
                    maxLength={800}
                    rows={4}
                    {...register("message")}
                  />
                </Field>
                <Field label="Couple photo (JPEG, PNG, WebP)">
                  <input
                    className="field"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={working}
                    onChange={(event) =>
                      void upload(event.target.files?.[0], "photo")
                    }
                  />
                </Field>
                <Field label="Add gallery photograph"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={working} onChange={e=>void upload(e.target.files?.[0],"gallery")}/></Field>
                {(values.gallery||[]).map((path,i)=><button key={path} onClick={()=>setValue("gallery",values.gallery?.filter(p=>p!==path))}>Remove photograph {i+1}</button>)}
                {values.photo && (
                  <Button
                    variant="outline"
                    onClick={() => setValue("photo", "")}
                  >
                    Remove photo
                  </Button>
                )}
              </>
            )}
            {tab === "Wedding" && (
              <>
                <Field label="Date">
                  <input type="date" className="field" {...register("date")} />
                </Field>
                <Field label="Time">
                  <input type="time" className="field" {...register("time")} />
                </Field>
                <Field label="Venue">
                  <input
                    className="field"
                    maxLength={160}
                    {...register("venue")}
                  />
                </Field>
                <Field label="Address">
                  <textarea
                    className="field"
                    maxLength={300}
                    {...register("address")}
                  />
                </Field>
                <Field label="Google Maps link">
                  <input
                    className="field"
                    type="url"
                    placeholder="https://maps.google.com/…"
                    {...register("maps")}
                  />
                </Field>
              </>
            )}
            {tab === "Events" && (
              <>
                {timeline.fields.map((event, index) => (
                  <fieldset
                    key={event.id}
                    className="grid gap-2 rounded-xl border p-3"
                  >
                    <legend className="px-2">Event {index + 1}</legend>
                    <Field label="Name">
                      <input
                        className="field"
                        maxLength={80}
                        {...register(`events.${index}.name`)}
                      />
                    </Field>
                    <Field label="Date">
                      <input
                        className="field"
                        type="date"
                        {...register(`events.${index}.date`)}
                      />
                    </Field>
                    <Field label="Time">
                      <input
                        className="field"
                        type="time"
                        {...register(`events.${index}.time`)}
                      />
                    </Field>
                    <Field label="Venue">
                      <input
                        className="field"
                        maxLength={160}
                        {...register(`events.${index}.venue`)}
                      />
                    </Field>
                    {isPalaceTemplate(values.template) && <>
                      <Field label="পোশাক"><input className="field" {...register(`events.${index}.dress`)} /></Field>
                      <Field label="পোশাকের রং"><input type="color" {...register(`events.${index}.colour`)} /></Field>
                    </>}
                    <Button
                      variant="outline"
                      onClick={() => timeline.remove(index)}
                    >
                      Remove event
                    </Button>
                  </fieldset>
                ))}
                <Field label="Add an event">
                  <select
                    className="field"
                    value=""
                    disabled={timeline.fields.length >= 20}
                    onChange={(e) =>
                      timeline.append({
                        name: e.target.value,
                        date: "",
                        time: "",
                        venue: "",
                      })
                    }
                  >
                    <option value="" disabled>
                      Choose event type
                    </option>
                    {events.map((event) => (
                      <option key={event}>{event}</option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            {tab === "Design" && (
              <>
                <Field label="Template">
                  <select className="field" {...register("template")}>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.title}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Accent color">
                  <input
                    type="color"
                    value={values.color || "#7c243e"}
                    className="mt-2 block h-10 w-16"
                    onChange={(e) => setValue("color", e.target.value)}
                  />
                </Field>
                <div
                  aria-label="Accent presets"
                  role="group"
                  className="flex flex-wrap gap-2"
                >
                  {Object.entries({
                    Burgundy: "#7c243e",
                    Champagne: "#b58a56",
                    Emerald: "#356954",
                    Rose: "#ac5c71",
                  }).map(([name, color]) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={name}
                      aria-pressed={values.color === color}
                      onClick={() => setValue("color", color)}
                      className="size-10 rounded-full border-2 border-white shadow ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-wine"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                {values.color && (
                  <Button
                    variant="outline"
                    onClick={() => setValue("color", "")}
                  >
                    Restore template accent
                  </Button>
                )}
                <Field label="Typography">
                  <select className="field" {...register("font")}>
                    <option value="serif">Classic serif</option>
                    <option value="sans">Modern sans serif</option>
                  </select>
                </Field>
                <Field label="Background">
                  <select className="field" {...register("background")}>
                    <option value="classic">Classic</option>
                    <option value="pattern">Gold dots</option>
                  </select>
                </Field>
                <Field label="Show decorative ornaments ">
                  <input type="checkbox" {...register("ornaments")} />
                </Field>
                <Field label="Animate invitation ">
                  <input type="checkbox" {...register("motion")} />
                </Field>
              </>
            )}
            {tab === "Music" && (
              <>
                <Field label="Royal · start position (seconds)"><input className="field" type="number" min={0} max={86400} {...register("musicStart",{setValueAs:v=>v===""?undefined:Number(v)})}/></Field>
                <Field label="Royal · delay before playing (seconds)"><input className="field" type="number" min={0} max={120} {...register("musicDelay",{setValueAs:v=>v===""?undefined:Number(v)})}/></Field>
                <Field label="Invitation soundtrack">
                  <select className="field" value={values.soundtrack || ""} onChange={e=>{
                    setValue("soundtrack",e.target.value ? e.target.value as keyof typeof soundtracks : undefined);
                    setValue("music",""); setValue("musicName",""); setValue("songUrl","");
                  }}>
                    <option value="">Choose a song</option>
                    {Object.entries(soundtracks).map(([id,name])=><option key={id} value={id}>{name}</option>)}
                  </select>
                </Field>
                <Field label="Public HTTPS audio link">
                  <input type="url" className="field" placeholder="https://…/song.mp3" value={values.songUrl || ""} onChange={e=>{
                    setValue("songUrl",e.target.value); setValue("soundtrack",undefined); setValue("music",""); setValue("musicName","");
                  }}/>
                </Field>
                <p className="text-sm">Library songs and public audio links travel with your shared preview. For a private upload, publish to share the recording with guests.</p>
                <Field label="Background music (MP3)">
                  <input
                    className="field"
                    type="file"
                    accept="audio/mpeg"
                    disabled={working}
                    onChange={(e) => void upload(e.target.files?.[0], "music")}
                  />
                </Field>
                <p className="text-sm text-muted">
                  Guests can play, pause, and mute music using the invitation’s
                  audio controls.
                </p>
                {(values.music || values.soundtrack || values.songUrl) && (
                  <Button
                    variant="outline"
                    onClick={() => {setValue("music", ""); setValue("musicName",""); setValue("songUrl",""); setValue("soundtrack",undefined);}}
                  >
                    Remove music
                  </Button>
                )}
              </>
            )}
            {tab === "Sharing" && (
              <>
                {!demo && <Button variant="outline" disabled={working} onClick={async()=>{
                  setWorking(true);
                  try {
                    if(!await save.current(true))return;
                    const res=await fetch("/api/export/"+id);const data=await res.json();
                    if(!res.ok)throw Error(data.message);
                    const {offlineInvitation}=await import("@/lib/offline");
                    const html=await offlineInvitation(data.draft,data.assets);
                    const url=URL.createObjectURL(new Blob([html],{type:"text/html"}));
                    const a=document.createElement("a");a.href=url;a.download="wedding-invitation.html";a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
                  }catch(err){setNotice(err instanceof Error?err.message:"Export failed.");}finally{setWorking(false);}
                }}>Download offline invitation · Royal Premium</Button>}
                <Field label="Link slug">
                  <input
                    className="field"
                    maxLength={72}
                    placeholder="ananya-and-arjun"
                    {...register("slug")}
                  />
                </Field>
                {live ? (
                  <>
                    <Link
                      className="underline"
                      href={"/invite/" + live}
                      target="_blank"
                    >
                      Open published invitation
                    </Link>
                    <Button
                      variant="outline"
                      onClick={() =>
                        void navigator.clipboard
                          .writeText(link())
                          .then(() => setNotice("Link copied."))
                          .catch(() =>
                            setNotice(
                              "Copy from the published invitation address bar.",
                            ),
                          )
                      }
                    >
                      Copy link
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        window.open(
                          "https://wa.me/?text=" + encodeURIComponent(link()),
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                    >
                      Share on WhatsApp
                    </Button>
                    <Button
                      variant="outline"
                      onClick={async () => {
                        try {
                          if (navigator.share) {
                            await navigator.share({
                              title: "Wedding invitation",
                              url: link(),
                            });
                          } else {
                            await navigator.clipboard.writeText(link());
                            setNotice(
                              "Link copied. Paste it into your social post.",
                            );
                          }
                        } catch (error) {
                          if (!(
                            error instanceof DOMException &&
                            error.name === "AbortError"
                          ))
                            setNotice(
                              "Open the invitation and copy the link from the address bar.",
                            );
                        }
                      }}
                    >
                      Share invitation
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        void fetch("/api/qr/"+id).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.message);setQr(data.qr);}).catch(err=>setNotice(err.message))

                      }
                    >
                      Generate QR code
                    </Button>
                    {qr && (
                      <a href={qr} download="vivah-invitation.png">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qr}
                          alt="Download invitation QR code"
                          width={250}
                          height={250}
                        />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    Share controls appear after publishing.
                  </p>
                )}
              </>
            )}
            {tab === "RSVP" && (
              <>
                <Field label="Collect RSVPs ">
                  <input type="checkbox" {...register("rsvp")} />
                </Field>
                <p className="text-sm text-muted">
                  Guests can enter their names, reply to your invitation, add
                  guest counts, and leave a message.
                </p>
              </>
            )}
          </div>
        </details>
        <section
          id="preview"
          className="min-w-0 scroll-mt-4 bg-[#f6eee7] px-3 py-6 sm:px-8"
        >
          <div className="mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-2">
            <h2 className="serif text-2xl">Live preview</h2>
            <div className="flex gap-2">
              {(["mobile", "tablet", "desktop"] as const).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  aria-pressed={device === mode}
                  variant={device === mode ? "default" : "outline"}
                  onClick={() => setDevice(mode)}
                >
                  {mode === "mobile" ? "Mobile" : mode === "tablet" ? "Tablet" : "Desktop"}
                </Button>
              ))}
            </div>
          </div>
          <div
            className={`mx-auto overflow-hidden rounded-[1.75rem] border-[5px] border-[#53333c] shadow-soft ${device === "mobile" ? "max-w-[380px]" : device==="tablet" ? "max-w-[768px]" : "max-w-5xl"}`}
          >
            <Invitation editor draft={values} assets={assets} />
          </div>
        </section>
      </div>
    </main>
  );
}

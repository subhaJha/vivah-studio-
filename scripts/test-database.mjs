import { readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const pg = new PGlite();
try {
  await pg.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,created_at timestamptz not null default now(),banned_until timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
    grant usage on schema auth to authenticated;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
  `);
  const migrations = new URL("../supabase/migrations/", import.meta.url);
  for (const name of (await readdir(migrations))
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await pg.exec(await readFile(new URL(name, migrations), "utf8"));
  }
  const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const guest = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const id = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const draft = {
    template: "royal-bengali",
    slug: "ananya-arjun",
    bride: "Ananya",
    rsvp: true,
    events: [{ name: "Haldi" }],
  };
  await pg.query("insert into auth.users(id) values($1),($2)", [owner, guest]);
  async function scalar(sql, params = []) {
    const { rows } = await pg.query(sql, params);
    return Object.values(rows[0])[0];
  }
  const save = (revision, data) =>
    scalar("select public.save_studio_draft($1,$2,$3,$4)", [
      owner,
      id,
      revision,
      JSON.stringify(data),
    ]);
  const publish = (revision) =>
    scalar("select public.publish_studio_draft($1,$2,$3)", [
      owner,
      id,
      revision,
    ]);
  assert.equal(await save(0, draft), 1);
  assert.equal(await save(0, draft), null);
  assert.equal(await publish(1), "royal");
  await pg.query(
    "insert into public.orders(provider_order,invitation,template,amount,target_plan) values('order_test',$1,'royal-bengali',29900,'royal')",
    [id],
  );
  assert.equal(await scalar("select amount from public.studio_plan_quote($1,$2,'classic')",[id,owner]),9900);
  const payment = (fingerprint, id, status, amount = 29900) =>
    scalar("select public.process_studio_payment($1,$2,'order_test',$3,$4)", [
      fingerprint.repeat(64),
      id,
      status,
      amount,
    ]);
  assert.equal(await payment("a", "pay_test", "failed"), "recorded");
  assert.equal(await publish(1), "royal");
  assert.equal(await payment("b", "pay_test", "captured", 1), "mismatch");
  assert.equal(await payment("b", "pay_test", "captured"), "recorded");
  assert.equal(await payment("b", "pay_test", "captured"), "duplicate");
  assert.equal(await payment("c", "pay_test", "failed"), "recorded");
  assert.equal(await payment("d", "pay_other", "captured"), "duplicate");
  assert.equal(
    await scalar(
      "select count(*) from public.payments where status='captured'",
    ),
    1,
  );
  assert.equal(await publish(1), "published");
  assert.equal(await save(1, { ...draft, bride: "Aparna" }), 2);
  assert.equal(await publish(1), "conflict");
  assert.equal(
    await scalar("select snapshot->>'bride' from public.publications"),
    "Ananya",
  );
  assert.equal(
    await scalar("select count(*) from public.invitation_events"),
    1,
  );
  await pg.exec(
    "select public.record_studio_view('ananya-arjun'); select public.record_studio_view('ananya-arjun');",
  );
  assert.equal(
    await scalar("select views from public.invitation_analytics"),
    2,
  );
  const rsvp = (submission = randomUUID()) =>
    scalar(
      "select public.submit_studio_rsvp_once('ananya-arjun','bucket',$1,$2)",
      [
        JSON.stringify({
          name: "Guest",
          attending: true,
          guests: 2,
          message: "",
        }),
        submission,
      ],
    );
  const firstSubmission = randomUUID();
  assert.equal(await rsvp(firstSubmission), "accepted");
  assert.equal(await rsvp(firstSubmission), "accepted");
  for (let index = 0; index < 4; index++)
    assert.equal(await rsvp(), "accepted");
  assert.equal(await rsvp(), "limited");
  assert.equal(await rsvp(firstSubmission), "accepted");
  assert.equal(
    await scalar("select public.studio_admin_overview()->>'revenue'"),
    "29900",
  );
  const second=randomUUID();
  const basic={...draft,template:"ivory-dreams",slug:"wedding-"+second,rsvp:false};
  const saveSecond=(rev,d)=>scalar("select public.save_studio_draft($1,$2,$3,$4)",[owner,second,rev,JSON.stringify(d)]);
  const publishSecond=rev=>scalar("select public.publish_studio_draft($1,$2,$3)",[owner,second,rev]);
  assert.equal(await saveSecond(0,basic),1);
  assert.equal(await publishSecond(1),"published");
  assert.equal(await saveSecond(1,{...basic,soundtrack:"river-at-dawn"}),2);
  assert.equal(await publishSecond(2),"classic");
  await pg.query("insert into public.orders(provider_order,invitation,template,amount,target_plan) values('order_classic',$1,'ivory-dreams',9900,'classic')",[second]);
  await scalar("select public.process_studio_payment($1,'pay_classic','order_classic','captured',9900)",["e".repeat(64)]);
  assert.equal(await publishSecond(2),"published");
  assert.equal(await scalar("select amount from public.studio_plan_quote($1,$2,'royal')",[second,owner]),20000);
  await pg.exec("set role authenticated");
  await pg.query("select set_config('request.jwt.claim.sub',$1,false)", [
    guest,
  ]);
  assert.equal(await scalar("select count(*) from public.invitations"), 0);
  assert.equal(await scalar("select count(*) from public.rsvp_responses"), 0);
  await assert.rejects(
    () => pg.query("select * from public.studio_payment_events"),
    /permission denied/,
  );
  await assert.rejects(
    () => pg.query("select * from public.publications"),
    /permission denied/,
  );
  await assert.rejects(
    () => pg.query("select public.record_studio_view('ananya-arjun')"),
    /permission denied/,
  );
  await pg.query("select set_config('request.jwt.claim.sub',$1,false)", [
    owner,
  ]);
  assert.equal(await scalar("select count(*) from public.invitations"), 2);
  assert.equal(await scalar("select count(*) from public.rsvp_responses"), 5);
  await pg.exec("reset role; set role anon");
  await assert.rejects(
    () => pg.query("select * from public.invitations"),
    /permission denied/,
  );
  console.log(
    "PostgreSQL checks passed for RLS, free publication, autosave revisions, snapshots, analytics, and RSVP limits.",
  );
} finally {
  await pg.close();
}

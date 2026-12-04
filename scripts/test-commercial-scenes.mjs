import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,readdir,writeFile,mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import ts from "typescript";
const base=process.env.TEST_BASE_URL||"http://127.0.0.1:3035";
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:["--no-sandbox"]});
const dir=await mkdtemp(join(tmpdir(),"vivah-offline-"));
try{
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const scripts=await Promise.all(["scenes","offline"].map(async name=>ts.transpileModule(await readFile("src/lib/"+name+".ts","utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/^import .*$/gm,"").replace(/^export /gm,"")));
  const files=(await readdir("public/scenes")).filter(s=>s.endsWith(".svg"));
  assert.equal(files.length,30);
  const offline=await browser.newPage({viewport:{width:390,height:844}});
  await offline.context().setOffline(true);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  for(const file of files){
    const id=file.slice(0,-4);
    await page.goto(base+"/preview/"+id);
    await page.getByRole("button",{name:"Skip opening"}).waitFor();
    const opening=page.locator(".story-stage button").first();
    for(let i=0;i<(id==="retro-gaming"?3:1);i++)await opening.click();
    await page.locator(".story-reveal").waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+" overflows");
    const result=await page.evaluate(async ({scripts,id})=>{
      const run=new Function(scripts.join("\n")+";return offlineInvitation;");
      return run()({template:id,groom:"Souvik",bride:"Puja",message:"<An invitation>",date:"2026-12-11",time:"18:00",venue:"Kolkata",photo:"",events:[],soundtrack:"river-at-dawn"},{});
    },{scripts,id});
    const path=join(dir,id+".html");await writeFile(path,result);
    await offline.goto("about:blank");await offline.setContent(await readFile(path,"utf8"));await offline.locator("#opening").click();await offline.locator("#details").waitFor();
    assert(await offline.locator("img").first().evaluate(img=>img.complete&&img.naturalWidth>0));
    assert(await offline.locator("audio").evaluate(a=>a.src.startsWith("data:audio/")));
    console.log("PASS "+id);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

(()=>{
'use strict';
const R=HandmakeRepo;
let host,ui,running=false,stopped=false,lastURL='';
const norm=v=>String(v||'').replace(/\s+/g,' ').trim();
const label=e=>norm(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent||'').join(' ')||[...e.labels||[]].map(x=>x.innerText).join(' ')||e.innerText||e.textContent);
const visible=e=>e?.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
const unique=es=>{const a=[...es].filter(visible);if(a.length>1)throw Error('More than one matching GitHub control. Stopped rather than guessing.');return a[0]};
const control=(name,selector='button,[role="button"]')=>unique([...document.querySelectorAll(selector)].filter(e=>label(e)===name));
const msg=async(type,data={})=>{const r=await chrome.runtime.sendMessage({channel:'handmake-repo',type,...data});if(r?.error)throw Error(r.error);return r?.plan};
function guard(){if(stopped)throw Error('Stopped. A repository or files already created remain in GitHub.');if(location.origin!=='https://github.com')throw Error('Left GitHub. Stopped.')}
async function delay(ms=550){await new Promise(r=>setTimeout(r,ms));guard()}
async function wait(fn){for(let i=0;i<60;i++){guard();const v=fn();if(v)return v;await delay(250)}throw Error('GitHub did not show the expected result. Stopped; review the page before trying again.')}
async function click(e){guard();if(!visible(e)||e.disabled||e.getAttribute('aria-disabled')==='true')throw Error('A required GitHub control is unavailable.');const old=e.style.outline;e.style.outline='3px solid #f47a20';e.scrollIntoView({block:'center',behavior:'smooth'});try{await delay();e.click();await delay()}finally{e.style.outline=old}}
async function fill(e,value){guard();if(!e||!visible(e))throw Error('Missing GitHub input.');const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await delay();if(e.value!==value)throw Error('GitHub did not retain the entered value.')}
function panel(){if(host?.isConnected)return;host=document.createElement('div');host.style.cssText='position:fixed;bottom:18px;left:18px;width:370px;max-width:calc(100vw - 36px);z-index:2147483647';ui=host.attachShadow({mode:'closed'});ui.innerHTML=`<style>*{box-sizing:border-box}article{font:13px/1.5 system-ui;background:#f7f5f0;color:#13263f;border:1px solid #cfd1d1;border-radius:16px;padding:22px;box-shadow:0 12px 40px #0003;max-height:85vh;overflow:auto}header{font-size:30px;font-weight:900;font-style:italic;letter-spacing:-1.5px}h2{font-size:21px;margin-bottom:8px}small{font-size:10px}button{font:inherit;width:100%;padding:11px;margin-top:8px;border:0;border-radius:8px;background:#13263f;color:white;cursor:pointer}.secondary{background:#ddf0fb;color:#13263f}#status{padding:12px;background:#fde7d4;white-space:pre-wrap}summary{cursor:pointer}pre{white-space:pre-wrap;font-size:11px;max-height:220px;overflow:auto}[hidden]{display:none!important}</style><article aria-label="Relay team repo action"><header>↗ relay</header><small>TEAM REPO · PREVIEW · v0.5.0</small><h2>A workspace, ready for your team.</h2><p id="intro">Choose the owner and enter a new repo name in GitHub’s form. Relay creates a <b>private</b> repo with a README, bug and feature request forms, and a pull-request checklist. It checks the standard bug, enhancement and documentation labels.</p><details><summary>Review the starter files</summary><div id="files"></div></details><div id="status" role="status" aria-live="polite">Enter the owner and name, then prepare your setup.</div><button id="prepare">Prepare team repo</button><button id="approve" hidden>Approve & create private repo</button><button id="stop" class="secondary" hidden>Stop</button><button id="close" class="secondary">Not now</button></article>`;document.documentElement.append(host);$('close').onclick=()=>{if(!running){host.remove();stopped=true}};$('stop').onclick=async()=>{stopped=true;await msg('stop');status('Stopped. Any repo or files already saved remain in GitHub.');$('stop').hidden=true;$('close').hidden=false};}
const $=id=>ui.getElementById(id),status=t=>$('status').textContent=t;
function showFiles(name){$('files').replaceChildren();for(const [path,body] of Object.entries(R.files(name))){const h=document.createElement('b'),p=document.createElement('pre');h.textContent=path;p.textContent=body;$('files').append(h,p)}}
function identity(){const name=document.getElementById('repository-name-input')?.value.trim(),owner=document.getElementById('owner-dropdown-header-button')?.innerText.trim();if(!R.validOwner(owner)||!R.validName(name))throw Error('Choose an owner and enter a valid new repository name in GitHub first.');return {owner,name}}
function creationReady(p){const now=identity();if(now.owner!==p.owner||now.name!==p.name)throw Error('Owner or name changed. Prepare the setup again.');if(!control('Choose visibility: Private'))throw Error('The repository must be Private.');const readme=control('Add README');if(readme?.getAttribute('aria-pressed')!=='true')throw Error('Add README must be on.');if(!control('Start with a template: No template')||!control('Add .gitignore No .gitignore')||!control('Add license No license'))throw Error('This preset needs no existing template, gitignore, or license.');const prompt=unique([...document.querySelectorAll('textarea')].filter(e=>label(e)==='Prompt'));if(prompt?.value.trim())throw Error('Clear the optional Copilot prompt before using this preset.');const create=control('Create repository');if(!create||create.disabled||create.getAttribute('aria-disabled')==='true')throw Error('GitHub has not accepted this repository name.');return create}
function active(p){guard();if(!R.scope(location.href,p))throw Error('This page is outside the approved repository.');}
function pathLink(path){return unique([...document.querySelectorAll('a[href]')].filter(a=>new URL(a.href).origin===location.origin&&new URL(a.href).pathname===path))}
function fileLink(p,end,type='blob'){return [...document.querySelectorAll('a[href]')].find(a=>visible(a)&&R.scope(a.href,p)&&new URL(a.href).pathname.includes('/'+type+'/')&&new URL(a.href).pathname.endsWith('/'+end))}
async function go(a,p){active(p);if(!a||!R.scope(a.href,p))throw Error('Missing expected repository link.');location.assign(a.href)}
async function run(p){active(p);panel();$('prepare').hidden=true;$('approve').hidden=true;$('close').hidden=true;$('stop').hidden=false;$('intro').textContent=`Setting up ${p.owner}/${p.name}. Only this new repository is in scope.`;showFiles(p.name);
 const base=`/${p.owner}/${p.name}`,path=location.pathname;
 if(p.stage==='creating'||(p.stage==='upload'&&path===base)){
  status('Checking the new private repository…');await wait(()=>fileLink(p,'README.md'));
  const main=document.querySelector('main');if(!main||!(/\bPrivate\b/.test(main.innerText))||fileLink(p,'.github','tree'))throw Error('Expected a new private repository without a .github folder. Stopped.');
  const rows=[...document.querySelectorAll('table[aria-labelledby] a[href],table a[href]')].filter(a=>/\/(blob|tree)\//.test(new URL(a.href).pathname));if(!rows.length||rows.some(a=>!R.scope(a.href,p)||!a.href.endsWith('/README.md')))throw Error('This repository contains additional files. Stopped to avoid changing an existing project.');
  if(p.stage==='creating')p=await msg('advance',{stage:'upload'});
  status('Opening GitHub’s file uploader…');await click(await wait(()=>control('Add file')));await click(await wait(()=>control('Upload files','[role="menuitem"]')));return;
 }
 if(p.stage==='upload'&&path.startsWith(base+'/upload/')){
  status('Uploading the four reviewed starter files…');const input=await wait(()=>document.getElementById('upload-manifest-files-input'));if(input.type!=='file')throw Error('Unexpected upload input.');
  const dt=new DataTransfer(),files=R.files(p.name);for(const [path,body] of Object.entries(files)){const f=new File([body],path,{type:'text/plain'});Object.defineProperty(f,'webkitRelativePath',{value:path});dt.items.add(f)}
  input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  // Require every full path in the rendered upload list before committing: flattened folders are unsafe.
  await wait(()=>Object.keys(files).every(path=>document.body.innerText.includes(path)));
  await fill(document.getElementById('commit-summary-input'),'Set up team README, issue forms and PR checklist');
  const direct=unique([...document.querySelectorAll('input[type="radio"]')].filter(e=>label(e).startsWith('Commit directly to the ')));if(!direct?.checked)throw Error('Expected a direct commit to this new repository.');
  const commit=await wait(()=>{const b=control('Commit changes');return b&&!b.disabled?b:null});
  active(p);await msg('advance',{stage:'verify'});status('Committing the reviewed starter files…');await click(commit);return;
 }
 if(p.stage==='verify'){
  status('Verifying the saved repository files…');
  if(path.includes('/upload/'))throw Error('Commit was interrupted or is still processing. Check GitHub; Relay will not submit it twice.');
  if(path===base){await wait(()=>fileLink(p,'.github','tree'));if(!fileLink(p,'README.md'))throw Error('README was not found.');return go(fileLink(p,'.github','tree'),p)}
  if(path.endsWith('/.github')){if(!fileLink(p,'pull_request_template.md'))throw Error('PR checklist was not found.');return go(await wait(()=>fileLink(p,'ISSUE_TEMPLATE','tree')),p)}
  if(path.endsWith('/.github/ISSUE_TEMPLATE')){for(const f of ['bug_report.yml','feature_request.yml'])await wait(()=>fileLink(p,f));p=await msg('advance',{stage:'labels'});const issues=pathLink(base+'/issues');return go(issues,p)}
  throw Error('Unexpected page while verifying starter files.');
 }
 if(p.stage==='labels'){
  status('Checking the standard issue labels…');
  if(path===base+'/issues'){const a=await wait(()=>pathLink(base+'/labels'));return go(a,p)}
  if(path===base+'/labels'){const text=document.querySelector('main')?.innerText||document.body.innerText;for(const name of ['bug','enhancement','documentation'])if(!new RegExp('(^|\\n)'+name+'(\\n|$)').test(text))throw Error('Starter files are saved, but the '+name+' label is missing. Add it in GitHub; setup is incomplete.');p=await msg('advance',{stage:'done'});}
  else throw Error('Unexpected labels page.');
 }
 if(p.stage==='done'){status('✓ Verified the private repo, README, issue-form files, PR checklist and standard labels. Your team starter is ready.');$('stop').hidden=true;$('close').hidden=false;const a=document.createElement('a');a.href=base;a.textContent='Open your repository ↗';a.style.cssText='display:block;margin-top:12px;color:#13263f';$('status').append(document.createElement('br'),a);await msg('stop');return;}
}
async function initialize(){if(running||stopped)return;lastURL=location.href;let p=await msg('get');if(!p&&!R.isLink(location.href))return;panel();
 if(!p){showFiles('your-project');$('prepare').onclick=async e=>{if(!e.isTrusted||running)return;running=true;$('approve').hidden=true;try{const draft=identity();status('Preparing the private repo settings…');const visibility=control('Choose visibility: Public');if(visibility){await click(visibility);await click(await wait(()=>unique([...document.querySelectorAll('[role="menuitemradio"]')].filter(x=>label(x).startsWith('Private ')))))}const readme=control('Add README');if(readme?.getAttribute('aria-pressed')==='false')await click(readme);creationReady(draft);showFiles(draft.name);status(`Create ${draft.owner}/${draft.name} as Private, then commit these four files. Standard GitHub labels are checked. No teammates are invited automatically.`);$('approve').hidden=false;$('approve').onclick=async event=>{if(!event.isTrusted||running)return;running=true;try{const create=creationReady(draft);await msg('start',draft);$('prepare').hidden=true;$('approve').hidden=true;$('close').hidden=true;$('stop').hidden=false;status('Creating your private repository…');await click(create);await wait(()=>location.pathname!== '/new');}catch(err){status(err.message);await msg('stop');$('close').hidden=false}finally{running=false;lastURL=''}};}catch(err){status(err.message)}finally{running=false}};return;}
 running=true;try{await run(p)}catch(err){status(err.message+' Any repository or files already created remain saved.');await msg('stop');$('stop').hidden=true;$('close').hidden=false;}finally{running=false}
}
// GitHub uses both full-page navigation and client-side navigation.
setInterval(()=>{if(location.href!==lastURL&&!running&&!stopped)initialize().catch(()=>{})},600);
initialize().catch(()=>{});
})();

(()=>{
'use strict';
const H=Relay;if(!H.isGithubActionURL(location.href))return;
let running=false,controller;
const host=document.createElement('div');host.style.cssText='position:fixed;left:20px;bottom:20px;width:360px;max-width:calc(100vw - 40px);z-index:2147483647';
const ui=host.attachShadow({mode:'closed'});
ui.innerHTML=`<style>*{box-sizing:border-box}article{font:14px/1.5 system-ui;color:#13263f;background:#f7f5f0;border:1px solid #cfd1d1;border-radius:16px;box-shadow:0 12px 40px #0003;padding:22px}header{font-size:30px;font-weight:900;font-style:italic;letter-spacing:-1.5px}small{font-size:10px}h2{font-size:21px}p{font-size:12px}button{font:inherit;width:100%;padding:11px;margin-top:8px;border:0;border-radius:8px;background:#13263f;color:white;cursor:pointer}.secondary{background:#ddf0fb;color:#13263f}#status{background:#fde7d4;padding:12px;font-size:12px}[hidden]{display:none!important}</style><article aria-label="Relay GitHub action"><header>↗ relay</header><small>GITHUB NOTIFICATIONS · v0.3.0</small><h2>Ready for work.</h2><p><b>Participating, @mentions and custom:</b> On GitHub + Email.</p><p><b>Watching:</b> On GitHub only. Email off.</p><p>This applies to the account signed in here. Repository subscriptions, security alerts and your default email stay unchanged.</p><div id="status" role="status" aria-live="polite">Approve these two settings, then watch them change.</div><button id="run">Allow & run in GitHub</button><button id="stop" class="secondary" hidden>Stop</button><button id="close" class="secondary">Not now</button></article>`;
document.documentElement.append(host);const $=id=>ui.getElementById(id),status=t=>$('status').textContent=t;
const visible=e=>e&&e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[aria-hidden="true"]');
const label=e=>H.controlLabel(e,document);
function unique(items){const a=[...items].filter(visible);if(a.length>1)throw Error('Ambiguous GitHub controls. Stopped rather than guessing.');return a[0]}
function guard(){if(controller.signal.aborted)throw Error('Stopped. Any settings already saved remain saved.');if(!H.isGithubActionURL(location.href))throw Error('Page changed. Reopen the Relay link.');}
async function delay(ms=450){await new Promise(r=>setTimeout(r,ms));guard()}
async function wait(fn){for(let i=0;i<40;i++){guard();const v=fn();if(v)return v;await delay(200)}throw Error('GitHub controls did not load as expected. Stopped.')}
const dialog=()=>unique(document.querySelectorAll('[role="dialog"]'));
const button=(scope,name)=>unique([...scope.querySelectorAll('button,[role="button"]')].filter(e=>label(e)===name));
async function click(e){guard();if(!visible(e)||e.disabled||e.getAttribute('aria-disabled')==='true')throw Error('GitHub control is unavailable.');const old=e.style.outline;e.style.outline='3px solid #f47a20';e.scrollIntoView({block:'center',behavior:'smooth'});try{await delay();guard();e.click();await delay()}finally{e.style.outline=old}}
async function open(group){if(dialog())throw Error('Close the open GitHub dialog before running this link.');const trigger=await wait(()=>unique([...document.querySelectorAll('button')].filter(e=>label(e).startsWith(group+' Notify me:'))));await click(trigger);return wait(()=>{const d=dialog();return d&&d.innerText.includes('Select notification channels')?d:null})}
function options(d){const all=[...d.querySelectorAll('[role="option"]')].filter(visible);const gh=all.filter(e=>label(e)==='On GitHub'),email=all.filter(e=>label(e)==='Email');if(all.length!==2||gh.length!==1||email.length!==1||all.some(e=>!['true','false'].includes(e.getAttribute('aria-selected'))))throw Error('Unrecognized GitHub channel choices. Nothing further will be saved.');return {github:gh[0],email:email[0]}}
function state(d){const o=options(d);return Object.fromEntries(Object.entries(o).map(([k,e])=>[k,e.getAttribute('aria-selected')==='true']))}
const driver={
 async read(group){const d=await open(group),s=state(d);await click(button(d,'Cancel'));await wait(()=>!dialog());return s},
 async save(group,want){const d=await open(group);for(const k of ['github','email']){guard();if(state(d)[k]!==want[k])await click(options(d)[k]);}const s=state(d);if(s.github!==want.github||s.email!==want.email)throw Error('GitHub did not select the requested channels.');await click(button(d,'Save'));await wait(()=>!dialog())}
};
$('run').onclick=async e=>{if(!e.isTrusted||running)return;controller=new AbortController();running=true;$('run').hidden=true;$('close').hidden=true;$('stop').hidden=false;try{const r=await H.executeGithub(driver,status,controller.signal);status(r.changed?'✓ Saved and verified both GitHub notification settings.':'✓ Both settings already match. Verified in GitHub.')}catch(err){status(err.message+' Any changes already saved remain saved.')}finally{running=false;$('stop').hidden=true;$('close').hidden=false;$('close').textContent='Close'}};
$('stop').onclick=()=>{controller?.abort();status('Stopping. Any changes already saved remain saved.')};$('close').onclick=()=>{if(!running)host.remove()};
})();

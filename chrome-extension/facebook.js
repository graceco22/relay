(()=>{
'use strict';
let panel,root,controller,running=false;
const question='Who can see your future posts?';
const norm=Handmake.normalizeLabel;
const visible=e=>!!(e&&e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[aria-hidden="true"]'));
const name=e=>Handmake.controlLabel(e,document);
const unique=list=>{const a=[...list].filter(visible);if(a.length>1)throw new Error('Facebook shows more than one matching control. Stopped instead of guessing.');return a[0]};
const controls=(scope=document)=>[...scope.querySelectorAll('button,[role="button"]')];
const row=()=>unique(controls().filter(e=>name(e).startsWith(question)));
const dialog=()=>unique([...document.querySelectorAll('[role="dialog"]')].filter(e=>norm(e.textContent).includes(question)&&norm(e.textContent).includes('Select audience')));
const radio=(d,label)=>unique([...d.querySelectorAll('[role="radio"],input[type="radio"]')].filter(e=>name(e)===label||name(e).startsWith(label+' ')));
const checked=e=>e&&(e.getAttribute('aria-checked')==='true'||e.checked===true);
const guard=()=>{if(controller.signal.aborted)throw new Error('Stopped. Any change already saved in Facebook remains saved.');if(!/^\/settings\/?$/.test(location.pathname)||new URL(location.href).searchParams.get('tab')!=='posts')throw new Error('You left Posts settings. Open the action link again when ready.');};
async function pause(ms){await new Promise(r=>setTimeout(r,ms));guard();}
async function waitFor(fn,description){const until=Date.now()+18000;while(Date.now()<until){guard();const value=fn();if(value)return value;await pause(250);}throw new Error('Could not find '+description+'. Facebook may have changed, or you may need to sign in. No further clicks will run.');}
async function click(e){guard();if(!visible(e)||e.getAttribute('aria-disabled')==='true'||e.disabled)throw new Error('The expected Facebook control is unavailable.');const previous=e.style.outline;e.style.outline='4px solid #9bd35d';e.scrollIntoView({behavior:'smooth',block:'center'});try{await pause(1000);guard();e.click();await pause(1000);}finally{e.style.outline=previous;}}
function button(d,label){return unique(controls(d).filter(e=>name(e)===label));}
const driver={
 async open(){const r=await waitFor(row,'the future-post audience setting');await click(r);await waitFor(dialog,'the audience picker');},
 async current(){const d=await waitFor(dialog,'the audience picker');const selected=unique([...d.querySelectorAll('[role="radio"],input[type="radio"]')].filter(checked));if(!selected)throw new Error('Could not read your selected audience.');if(selected===radio(d,'Friends'))return 'Friends';if(selected===radio(d,'Public'))return 'Public';const label=name(selected);if(!label)throw new Error('Could not read Facebook’s selected audience label. Stopped without changing it.');return 'Other';},
 async selectFriends(){const d=await waitFor(dialog,'the audience picker');await click(await waitFor(()=>radio(d,'Friends'),'the Friends option'));await waitFor(()=>checked(radio(d,'Friends')),'Friends selection');},
 async save(){const d=await waitFor(dialog,'the audience picker');if(!checked(radio(d,'Friends')))throw new Error('Friends is not selected. Nothing will be saved.');await click(await waitFor(()=>button(d,'Save'),'the Save button'));await waitFor(()=>!dialog()&&row(),'the saved settings page');},
 async verify(){if(dialog()){const close=button(dialog(),'Close');if(!close)throw new Error('Cannot close the audience picker safely.');await click(close);}await click(await waitFor(row,'the saved audience row'));const d=await waitFor(dialog,'the reopened audience picker');await waitFor(()=>checked(radio(d,'Friends'))&&/default audience is set to\s+Friends\s*\./.test(norm(d.textContent)),'Facebook’s saved Friends audience');await click(await waitFor(()=>button(d,'Close'),'the Close button'));}
};
function show(){if(!Handmake.isActionURL(location.href)||panel)return;
 panel=document.createElement('div');panel.style.cssText='position:fixed;bottom:24px;left:24px;width:340px;max-width:calc(100vw - 48px);z-index:2147483647;';root=panel.attachShadow({mode:'closed'});
 root.innerHTML=`<style>:host{all:initial}*{box-sizing:border-box}article{background:#fafcf6;color:#193c2a;border:1px solid #b9d29d;border-radius:18px;padding:23px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 48px #0003}header{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:22px}small{font-size:10px;color:#64775d;font-weight:500}h2{font-size:21px;line-height:1.25;margin:18px 0 12px}p{font-size:12px;color:#62735c}button{font:600 13px system-ui;border:0;border-radius:8px;padding:12px;cursor:pointer;background:#255b3d;color:white;width:100%;margin-top:8px}button.secondary{background:#e9efdf;color:#36532a}button:focus-visible{outline:3px solid #81b644;outline-offset:3px}#status{background:#edf3e5;padding:12px;border-radius:8px;margin:15px 0;font-size:12px;min-height:42px}[hidden]{display:none!important}</style><article aria-label="Handmake action"><header>↗ handmake.<small>FACEBOOK ACTION</small></header><h2>Keep your posts between friends.</h2><p>Allow Handmake to set your future post audience to Friends in this Facebook account. Existing posts stay unchanged.</p><div id="status" role="status" aria-live="polite">You’ll see each click. You can stop at any time.</div><button id="run">Allow & run in Facebook</button><button id="stop" class="secondary" hidden>Stop</button><button id="dismiss" class="secondary">Not now</button></article>`;
 document.documentElement.append(panel);
 const q=id=>root.getElementById(id);
 q('dismiss').onclick=()=>{if(running)return;panel.remove();panel=null;};
 q('stop').onclick=()=>{controller.abort();q('status').textContent='Stopping. Any change already saved remains saved.';q('stop').disabled=true;};
 q('run').onclick=async event=>{if(!event.isTrusted||running)return;running=true;controller=new AbortController();q('run').hidden=true;q('dismiss').hidden=true;q('stop').hidden=false;
 try{const result=await Handmake.execute(driver,text=>q('status').textContent=text,controller.signal);q('status').textContent=result.changed?'✓ Saved and verified: your future posts are set to Friends.':'✓ Already set to Friends. Verified in Facebook; no change needed.';}
 catch(e){q('status').textContent=e.message;}
 finally{running=false;q('stop').hidden=true;q('dismiss').hidden=false;q('dismiss').textContent='Close';}
 };
}
window.addEventListener('hashchange',show);show();
})();

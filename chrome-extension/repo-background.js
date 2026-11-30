importScripts('repo-plan.js');
const R=HandmakeRepo;
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg?.channel!=='handmake-repo'||!sender.tab||sender.frameId!==0)return;
 (async()=>{
  const key='repo:'+sender.tab.id,url=sender.url;
  if(msg.type==='start'){
   if(!R.isLink(url)||!R.validOwner(msg.owner)||!R.validName(msg.name))throw Error('Invalid repository approval.');
   if((await chrome.storage.session.get(key))[key])throw Error('A setup is already running in this tab. Stop it first.');
   const plan={owner:msg.owner,name:msg.name,stage:'creating',expires:Date.now()+20*60*1000};await chrome.storage.session.set({[key]:plan});return plan;
  }
  const p=(await chrome.storage.session.get(key))[key];if(!p)return null;
  if(p.expires<Date.now()){await chrome.storage.session.remove(key);return null;}
  if(!(R.scope(url,p)||R.isLink(url)))return null;
  if(msg.type==='stop'){await chrome.storage.session.remove(key);return null;}
  if(msg.type==='get')return p;
  const next={creating:'upload',upload:'verify',verify:'labels',labels:'done'};
  if(msg.type==='advance'&&R.scope(url,p)&&next[p.stage]===msg.stage){const updated={...p,stage:msg.stage};await chrome.storage.session.set({[key]:updated});return updated;}
  throw Error('Unexpected setup transition.');
 })().then(plan=>respond({plan})).catch(e=>respond({error:e.message}));return true;
});
chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove('repo:'+id));

(function(root){
  'use strict';
  const LINK='https://www.facebook.com/settings/?tab=posts#dolink=facebook-friends-v1';
  const AWS_LINK='https://us-east-1.console.aws.amazon.com/billing/home?handmake=aws-budget-50-v1#/budgets';
  const GITHUB_LINK='https://github.com/settings/notifications#handmake=github-work-notifications-v1';
  function isGithubActionURL(value){try{return new URL(value).href===GITHUB_LINK}catch{return false}}
  function parseRequest(value){
    const t=String(value).trim().toLowerCase();
    if(/^(?:please )?(?:set up|setup|create) (?:a |my |a new )?(?:private )?github (?:team )?repo(?:sitory)?(?: for (?:my|our) team)?[.!]?$/.test(t))return 'https://github.com/new#handmake=github-team-repo-v1';
    if(/\bgithub\b/.test(t))return /^(?:please )?(?:set up|setup|configure) my github (?:work )?notifications[.!]?$/.test(t)?GITHUB_LINK:null;
    if(/\baws\b/.test(t)&&/\bbudget\b/.test(t)){const numbers=t.match(/\d+(?:\.\d+)?/g)||[];return !/\b(delete|stop|disable|daily|yearly|weekly|not|forecast|forecasted)\b/.test(t)&&numbers.every(n=>['50','40','80'].includes(n))?AWS_LINK:null;}
    if(!t || /\b(public|everyone|only me|delete|password|past|existing|except|exclude|not|don't|dont|never)\b/.test(t))return null;
    return /\bfacebook\b/.test(t)&&/\bposts?\b/.test(t)&&/\bfriends\b/.test(t)?LINK:null;
  }
  function isActionURL(value){try{const u=new URL(value);return u.origin==='https://www.facebook.com'&&/^\/settings\/?$/.test(u.pathname)&&u.searchParams.get('tab')==='posts'&&u.hash==='#dolink=facebook-friends-v1'}catch{return false}}
  async function execute(driver,status,signal){
    const check=()=>{if(signal.aborted)throw new Error('Stopped. Any change already saved in Facebook remains saved.');};
    const step=async(label,fn)=>{check();status(label);const value=await fn();check();return value;};
    await step('Finding your future-post audience…',()=>driver.open());
    const before=await step('Checking the current audience…',()=>driver.current());
    if(before==='Friends'){await step('Verifying Friends is selected…',()=>driver.verify());return {changed:false,audience:'Friends'};}
    if(before!=='Public')throw new Error('Your current audience is not Public. Stopped to avoid broadening a more restricted audience.');
    await step('Selecting Friends…',()=>driver.selectFriends());
    await step('Saving in Facebook…',()=>driver.save());
    await step('Reopening the setting to verify…',()=>driver.verify());
    return {changed:true,audience:'Friends'};
  }
  function normalizeLabel(value){return String(value||'').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'').replace(/\s+/g,' ').trim();}
  function controlLabel(e,doc){
    const direct=normalizeLabel(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>doc.getElementById(id)?.textContent||'').join(' ')||e.innerText||e.textContent);
    if(direct)return direct;
    const labels=normalizeLabel(Array.from(e.labels||[]).map(x=>x.innerText||x.textContent).join(' '));
    if(labels)return labels;
    // Facebook sometimes renders option text beside, rather than inside, its radio.
    // Never climb into a container holding multiple options.
    for(let parent=e.parentElement,depth=0;parent&&depth<3;parent=parent.parentElement,depth++){
      const radios=Array.from(parent.querySelectorAll('[role="radio"],input[type="radio"]'));
      if(radios.length!==1||radios[0]!==e)break;
      const label=normalizeLabel(parent.innerText||parent.textContent);
      if(label)return label;
    }
    return '';
  }
  function isAwsActionURL(value){try{const u=new URL(value);return u.protocol==='https:'&&/^(?:[a-z0-9-]+\.)?console\.aws\.amazon\.com$/.test(u.hostname)&&/^\/(billing|costmanagement|cost-management)\//.test(u.pathname)&&u.searchParams.get('handmake')==='aws-budget-50-v1'}catch{return false}}
  function validEmail(value){return typeof value==='string'&&value.length<=254&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)}
  async function prepareAws(driver,status,signal,email){if(!validEmail(email))throw new Error('Enter one valid alert email.');for(const [label,method] of [['Opening budget creation…','open'],['Choosing a cost budget…','chooseType'],['Setting $50 per month…','details'],['Adding the $40 actual-spend alert…','alert'],['Checking the review page…','review']]){if(signal.aborted)throw new Error('Stopped before creation.');status(label);await driver[method](email);}if(signal.aborted)throw new Error('Stopped before creation.');return {ready:true};}
  async function executeGithub(driver,status,signal){
    const check=()=>{if(signal.aborted)throw Error('Stopped. Any settings already saved remain saved.');};
    const targets=[['Participating, @mentions and custom',{github:true,email:true}],['Watching',{github:true,email:false}]];
    const valid=s=>s&&typeof s.github==='boolean'&&typeof s.email==='boolean';
    for(const [group] of targets){check();status('Checking '+group+'…');if(!valid(await driver.read(group)))throw Error('Unknown notification controls. Stopped.');}
    let changed=false;
    for(const [group,want] of targets){check();const before=await driver.read(group);check();if(!valid(before))throw Error('Unknown notification controls. Stopped.');
      if(before.github!==want.github||before.email!==want.email){status('Updating '+group+'…');await driver.save(group,want);changed=true;}
      check();status('Verifying '+group+'…');const after=await driver.read(group);check();if(!valid(after)||after.github!==want.github||after.email!==want.email)throw Error('GitHub did not confirm the saved settings. Some changes may already be saved.');
    }
    return {changed};
  }
  const api={GITHUB_LINK,isGithubActionURL,executeGithub,AWS_LINK,isAwsActionURL,validEmail,prepareAws,LINK,parseRequest,isActionURL,execute,normalizeLabel,controlLabel};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else {root.Relay=api;root.Handmake=api;root.DoLink=api;}
})(globalThis);

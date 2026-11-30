(function(root){
'use strict';
const LINK='https://github.com/new#handmake=github-team-repo-v1';
const validName=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(v)&&!v.endsWith('.git')&&!['.','..'].includes(v);
const validOwner=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(v);
const isLink=v=>{try{return new URL(v).href===LINK}catch{return false}};
const files=name=>{
 if(!validName(name))throw Error('Use 1–80 letters, numbers, dots, underscores or hyphens; start with a letter or number.');
 return {
 'README.md':`# ${name}\n\nA shared workspace for the team.\n\n## Project overview\n\nDescribe the problem, who this helps, and what success looks like.\n\n## Getting started\n\nAdd prerequisites, installation steps, and the command to run the project.\n\n## Working together\n\n1. Open a bug report or feature request with the issue forms.\n2. Create a branch for your change.\n3. Open a pull request and complete the checklist.\n4. Ask a teammate to review before merging.\n\n## Labels\n\n- **bug**: something is not working.\n- **enhancement**: a feature or improvement.\n- **documentation**: written guidance needs attention.\n\n## Team links\n\nAdd your project board, design files, and team contact here.\n`,
 '.github/ISSUE_TEMPLATE/bug_report.yml':`name: Bug report\ndescription: Help the team reproduce and fix a problem.\ntitle: "[Bug] "\nlabels: ["bug"]\nbody:\n  - type: textarea\n    id: problem\n    attributes:\n      label: What went wrong?\n      description: Describe the actual result and what you expected instead.\n    validations:\n      required: true\n  - type: textarea\n    id: reproduce\n    attributes:\n      label: Steps to reproduce\n      placeholder: "1. Open..."\n    validations:\n      required: true\n  - type: textarea\n    id: environment\n    attributes:\n      label: Environment and context\n      description: Include relevant versions and screenshots. Remove secrets and private customer data.\n`,
 '.github/ISSUE_TEMPLATE/feature_request.yml':`name: Feature request\ndescription: Propose an improvement and explain who it helps.\ntitle: "[Feature] "\nlabels: ["enhancement"]\nbody:\n  - type: textarea\n    id: need\n    attributes:\n      label: What problem should we solve?\n      description: Explain who encounters this problem and why it matters.\n    validations:\n      required: true\n  - type: textarea\n    id: proposal\n    attributes:\n      label: Proposed solution\n    validations:\n      required: true\n  - type: textarea\n    id: acceptance\n    attributes:\n      label: How will we know it works?\n      description: List the outcomes or acceptance criteria.\n`,
 '.github/pull_request_template.md':`## What changed?\n\nDescribe the change and why it is needed.\n\n## Related issue\n\nCloses #\n\n## How was this checked?\n\nDescribe tests, manual checks, and relevant screenshots.\n\n## Checklist\n\n- [ ] I reviewed my own changes.\n- [ ] I tested the affected behavior, or explained why testing does not apply.\n- [ ] I updated relevant documentation.\n- [ ] I removed secrets and private data from the diff.\n- [ ] I noted any rollout steps or risks.\n`
 };
};
function scope(url,p){try{const u=new URL(url);return u.origin==='https://github.com'&&validOwner(p.owner)&&validName(p.name)&&(u.pathname===`/${p.owner}/${p.name}`||u.pathname.startsWith(`/${p.owner}/${p.name}/`))}catch{return false}}
const api={LINK,validName,validOwner,isLink,files,scope};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HandmakeRepo=api;
})(globalThis);

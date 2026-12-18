'use strict';
const fs=require('node:fs');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const categoryNames={civil_rights:'Civil rights & law',homicide:'Historical criminal cases',robbery:'Robberies',missing:'Missing persons',weather:'Tornadoes & severe weather',flood:'Floods & water',industrial:'Industrial history',fire:'Fires',railroad:'Railroads',military:'Military history',business:'Historic businesses',transport:'Transportation',other_crime:'Other crimes',aviation:'Aviation',landmark:'Historic buildings',lost:'Lost places',local_history:'Local history'};
const stories=read('data/stories.json'),props=read('data/properties.json');
const propertyIds=new Set(props.map(v=>v.id));
if(propertyIds.size!==props.length||props.some(v=>!v.id||!v.name||!v.timeline?.length))throw Error('Invalid property index');
const queue=[],locations=[],citations=new Map(),media=[];
function cite(url,role,storyId){if(!url)return;const parsed=new URL(url);let c=citations.get(url);if(!c)citations.set(url,c={url,host:parsed.hostname,roles:new Set(),stories:new Set()});c.roles.add(role);c.stories.add(storyId);}
for(const s of stories){
 if(!categoryNames[s.category])throw Error('Category missing: '+s.id);
 cite(s.incidentSource,'incident',s.id);
 for(const u of s.sources||[])cite(u,'supporting',s.id);
 s.locations.forEach((l,i)=>{
  if(l.propertyId&&!propertyIds.has(l.propertyId))throw Error('Unknown property '+l.propertyId+' on '+s.id);
  const locationId=s.id+'-loc-'+(i+1);
  locations.push({id:locationId,storyId:s.id,label:l.label,role:l.role,precision:l.precisionClass,coordinates:l.coordinates??null,referenceCoordinates:l.referenceCoordinates??null,propertyId:l.propertyId??null,publicVisit:!!l.publicVisit?.eligible});
  cite(l.source,'historical location',s.id);cite(l.coordinateSource||l.referenceSource,'geographic evidence',s.id);cite(l.publicVisit?.source,'public access',s.id);
  for(const url of l.propertySources||[])cite(url,'property history',s.id);
  if(!l.coordinates||l.precisionClass==='area')queue.push({id:locationId,storyId:s.id,story:s.title,label:l.label,status:l.referenceCoordinates?'reference_only':l.coordinates?'approximate':'unlocated',priority:!l.coordinates&&s.editorialStatus==='published'?'high':'normal',evidence:l.source||s.incidentSource,nextStep:!l.coordinates?'Find a period address, documented parcel, or original geographic record. Do not promote a locality pin.':'Find a primary record that narrows the reported scene or describes the precise mapped feature.',lastReviewed:s.lastVerified||null});
 });
 if(s.editorialStatus!=='published')queue.push({id:s.id+'-editorial',storyId:s.id,story:s.title,status:s.editorialStatus,priority:'normal',evidence:s.incidentSource,nextStep:s.editorialReview||'Review story significance and evidence before promoting to the default map.'});
 for(const [i,m] of (s.historicalPhotos||[]).entries()){media.push({...m,id:s.id+'-photo-'+(i+1),storyId:s.id});cite(m.archiveUrl,'media archive',s.id);}
}
const payloads={'data/categories.json':categoryNames,'data/locations.json':locations,'data/sources.json':[...citations.values()].map(c=>({...c,roles:[...c.roles].sort(),stories:[...c.stories].sort()})),'data/media.json':media,'research/queue.json':queue};
for(const [p,v] of Object.entries(payloads)){const content=JSON.stringify(v,null,2)+'\n';if(process.argv.includes('--check')){if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==content)throw Error('Index stale: '+p+' (run node scripts/build-indexes.cjs)');}else fs.writeFileSync(p,content);}
console.log(stories.length+' stories, '+props.length+' properties, '+media.length+' media records, '+queue.length+' research tasks');

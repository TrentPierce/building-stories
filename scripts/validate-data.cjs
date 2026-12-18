#!/usr/bin/env node
'use strict';
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const allowed = {
  category: ['civil_rights','homicide','robbery','missing','weather','industrial','fire','railroad','military','business','other_crime','transport','aviation','flood','landmark','lost','local_history'],
  status: ['site','verified','area','lead'],
  editorialStatus: ['published','review','research'],
  datePrecision: ['day','month','year','documentary-year'],
  precisionClass: ['address','site','area','locality'],
  locationRole: ['associated','unconfirmed_or_incident','recovery','incident'],
  access: ['public-outdoor','public-venue'],
  displayPermission: ['public-domain','open-license','used-with-permission']
};
const str = x => typeof x === 'string' && x.trim().length > 0;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const uniq = x => new Set(x).size === x.length;
const point = x => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)
  && Math.abs(x[0]) <= 90 && Math.abs(x[1]) <= 180;
const matches = (a,b) => point(a) && point(b) && a.every((n,i) => n === b[i]);
const normal = x => x.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function check(stories, communities) {
  const errors = [], warnings = [], urls = new Map();
  const error = (path, message) => errors.push(path + ': ' + message);
  const warn = (path, message) => warnings.push(path + ': ' + message);
  const requiredString = (v,p) => { if (!str(v)) error(p,'expected nonempty text'); };
  const oneOf = (v,p,k) => { if (!allowed[k].includes(v)) error(p,'expected one of ' + allowed[k].join(', ')); };
  function url(v,p) {
    try {
      if (!str(v) || v.trim() !== v || !/^https?:\/\//i.test(v) || /\s/.test(v)) throw Error();
      const u = new URL(v);
      if (!u.hostname.includes('.') || u.username || u.password) throw Error();
      u.hash = '';
      if (!urls.has(u.href)) urls.set(u.href,p);
    } catch { error(p,'expected absolute HTTP(S) URL without credentials'); }
  }
  function urlList(xs,p,required=false) {
    if (!Array.isArray(xs) || (required && !xs.length)) { error(p,'expected URL array' + (required ? ' with at least one source' : '')); return; }
    xs.forEach((x,i)=>url(x,p+'['+i+']'));
    if (!uniq(xs)) (required ? error : warn)(p,'duplicate URLs in list');
  }
  function ringContains(ring, [lat,lon]) {
    let inside = false;
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const [xi,yi]=ring[i], [xj,yj]=ring[j];
      const dx=xj-xi, dy=yj-yi;
      if ((dx || dy) && Math.abs(dx*(lat-yi)-dy*(lon-xi)) < 1e-12
          && lon >= Math.min(xi,xj)-1e-10 && lon <= Math.max(xi,xj)+1e-10
          && lat >= Math.min(yi,yj)-1e-10 && lat <= Math.max(yi,yj)+1e-10) return true;
      if ((yi>lat)!==(yj>lat) && lon < dx*(lat-yi)/dy+xi) inside=!inside;
    }
    return inside;
  }
  const polygons = [];
  const boundary = communities?.boundary;
  if (boundary?.type !== 'FeatureCollection' || !Array.isArray(boundary.features) || !boundary.features.length)
    error('communities.boundary','expected a polygon FeatureCollection');
  else boundary.features.forEach((f,i) => {
    const {type,coordinates} = f?.geometry || {};
    const members = type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : null;
    if (!Array.isArray(members) || !members.length) { error('communities.boundary.features['+i+']','expected Polygon or MultiPolygon'); return; }
    members.forEach(polygon => {
      if (!Array.isArray(polygon) || !polygon.length || polygon.some(ring => !Array.isArray(ring) || ring.length < 4
          || !ring.every(pair => Array.isArray(pair) && pair.length===2 && point([pair[1],pair[0]]))
          || ring[0].some((n,i) => n!==ring.at(-1)[i]))) {
        error('communities.boundary.features['+i+']','invalid or unclosed longitude/latitude ring');
      } else polygons.push(polygon);
    });
  });
  function inCounty(x,p) {
    if (!point(x)) { error(p,'expected two finite [latitude, longitude] numbers in range'); return; }
    if (polygons.length && !polygons.some(([shell,...holes]) => ringContains(shell,x) && !holes.some(hole => ringContains(hole,x))))
      error(p,'outside Tuscaloosa County boundary (or latitude/longitude swapped)');
  }
  function photos(items,p,locations) {
    if (!Array.isArray(items)) { error(p,'expected photo metadata array'); return; }
    items.forEach((photo,i)=>{
      const k=p+'['+i+']';
      if (!obj(photo)) { error(k,'expected photo metadata object'); return; }
      for (const f of ['title','dateLabel','rights','attribution']) requiredString(photo[f],k+'.'+f);
      url(photo.archiveUrl,k+'.archiveUrl');
      if (photo.locationIndex !== undefined && (!locations || !Number.isInteger(photo.locationIndex)
          || photo.locationIndex < 0 || photo.locationIndex >= locations.length))
        error(k+'.locationIndex','must identify a detailed location on the same story');
      if (photo.imageUrl !== undefined) {
        url(photo.imageUrl,k+'.imageUrl');
        oneOf(photo.displayPermission,k+'.displayPermission','displayPermission');
        url(photo.rightsUrl,k+'.rightsUrl');
      } else if (photo.rightsUrl !== undefined) url(photo.rightsUrl,k+'.rightsUrl');
    });
  }
  function visit(v,l,p) {
    if (v === false) return;
    if (!obj(v) || v.eligible !== true) { error(p,'expected curated publicVisit metadata with eligible:true (or omit when not eligible)'); return; }
    if (!point(l.coordinates) || !['address','site'].includes(l.precisionClass)
        || /recover|destination|last known/i.test(l.role))
      error(p,'requires documented public address/site, not a recovery, destination or locality reference');
    oneOf(v.access,p+'.access','access');
    url(v.source,p+'.source');
    requiredString(v.note,p+'.note');
  }

  if (!Array.isArray(stories) || !stories.length) {
    error('stories','expected nonempty array');
    return {errors,warnings,urls};
  }
  const ids=new Set(), duplicateCandidates=new Map();
  stories.forEach((r,i)=>{
    if (!obj(r)) { error('stories['+i+']','expected story object'); return; }
    const p=str(r.id) ? r.id : 'stories['+i+']';
    if (typeof r.id !== 'string' || !/^bs-\d{4}$/.test(r.id)) error(p+'.id','expected bs- followed by four digits');
    if (ids.has(r.id)) error(p+'.id','duplicate story ID');
    ids.add(r.id);
    for (const k of ['title','location','summary']) requiredString(r[k],p+'.'+k);
    for (const k of ['status','category','editorialStatus','datePrecision']) oneOf(r[k],p+'.'+k,k);
    if (r.locationRole !== undefined) oneOf(r.locationRole,p+'.locationRole','locationRole');
    if (!Number.isInteger(r.year) || r.year < 1500 || r.year > 2100) error(p+'.year','expected integer year between 1500 and 2100');
    if (r.datePrecision==='day' || r.date!==undefined) {
      const d=r.date;
      const day=typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d))
        && new Date(d).toISOString().slice(0,10)===d && +d.slice(0,4)===r.year;
      const month=r.datePrecision==='month' && typeof d==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(d) && +d.slice(0,4)===r.year;
      if (!day && !month) error(p+'.date','expected a valid calendar date matching the year');
    } else if (r.datePrecision==='month') error(p+'.date','expected YYYY-MM');
    if (!Array.isArray(r.tags) || !r.tags.length || !r.tags.every(str) || !uniq(r.tags)) error(p+'.tags','expected nonempty unique text array');
    urlList(r.sources,p+'.sources',true);
    url(r.incidentSource,p+'.incidentSource');
    if (Array.isArray(r.sources) && !r.sources.includes(r.incidentSource)) error(p+'.incidentSource','must also appear in story sources');
    if (r.coordinates!==null && r.coordinates!==undefined) inCounty(r.coordinates,p+'.coordinates');
    if (!Array.isArray(r.locations) || !r.locations.length) error(p+'.locations','expected at least one location record');
    else {
      if (point(r.coordinates) && !r.locations.some(l=>matches(r.coordinates,l?.coordinates)))
        error(p+'.coordinates','story pin must exactly match a detailed non-reference point; otherwise use null');
      r.locations.forEach((l,j)=>{
        const k=p+'.locations['+j+']';
        if (!obj(l)) { error(k,'expected detailed location object'); return; }
        for (const f of ['label','role','location']) requiredString(l[f],k+'.'+f);
        oneOf(l.status,k+'.status','status');
        oneOf(l.precisionClass,k+'.precisionClass','precisionClass');
        url(l.source,k+'.source');
        if (l.coordinates!==null && l.coordinates!==undefined) {
          inCounty(l.coordinates,k+'.coordinates');
          if (l.precisionClass==='locality' || l.status==='lead') error(k+'.coordinates','unlocated lead/locality must use referenceCoordinates instead');
          requiredString(l.coordinatePrecision,k+'.coordinatePrecision');
          url(l.coordinateSource,k+'.coordinateSource');
        } else if (['address','site','area'].includes(l.precisionClass)) error(k+'.coordinates','precision class requires a point');
        if (l.referenceCoordinates!==null && l.referenceCoordinates!==undefined) {
          inCounty(l.referenceCoordinates,k+'.referenceCoordinates');
          if (l.coordinates) error(k,'cannot be both a mapped point and a reference point');
          if (l.precisionClass!=='locality') error(k+'.precisionClass','reference marker must be locality precision');
          for (const f of ['referenceLabel','referencePrecision']) requiredString(l[f],k+'.'+f);
          url(l.referenceSource,k+'.referenceSource');
        }
        if (l.propertySources!==undefined) urlList(l.propertySources,k+'.propertySources');
        if (l.streetViewUrl!==undefined) url(l.streetViewUrl,k+'.streetViewUrl');
        if (l.publicVisit!==undefined) visit(l.publicVisit,l,k+'.publicVisit');
        if (l.historicalPhotos!==undefined) photos(l.historicalPhotos,k+'.historicalPhotos');
      });
    }
    if (r.publicVisit!==undefined) error(p+'.publicVisit','put public visit metadata on a detailed location, not on the whole story');
    if (r.historicalPhotos!==undefined) photos(r.historicalPhotos,p+'.historicalPhotos',r.locations);
    for (const field of ['media','defendants']) {
      if (!Array.isArray(r[field])) { error(p+'.'+field,'expected an array'); continue; }
      r[field].forEach((record,j)=>{
        const k=p+'.'+field+'['+j+']';
        if (!obj(record)) { error(k,'expected an object'); return; }
        if (field==='media') {
          for (const f of ['kind','title','rights']) requiredString(record[f],k+'.'+f);
          url(record.url,k+'.url');
        } else {
          for (const f of ['name','status']) requiredString(record[f],k+'.'+f);
          url(record.source,k+'.source');
          if (record.custodyLookup!==undefined) url(record.custodyLookup,k+'.custodyLookup');
        }
      });
    }
    if (str(r.title) && Number.isInteger(r.year)) {
      const key = normal(r.title)+'|'+r.year;
      if (duplicateCandidates.has(key)) warn(p,'possible duplicate story (same normalized title and year): '+duplicateCandidates.get(key));
      else duplicateCandidates.set(key,p);
    }
  });
  return {errors,warnings,urls};
}

async function auditLinks(urls) {
  let index=0, unavailable=0;
  const entries=[...urls];
  async function worker() {
    while (index<entries.length) {
      const [link,p]=entries[index++];
      try {
        const options={redirect:'follow',signal:AbortSignal.timeout(8000)};
        let response=await fetch(link,{...options,method:'HEAD'});
        if ([403,405,501].includes(response.status)) {
          response=await fetch(link,{...options,method:'GET',headers:{Range:'bytes=0-0'}});
          if (response.body) await response.body.cancel();
        }
        if (!response.ok) { unavailable++; console.warn('Link warning: '+p+' HTTP '+response.status+' '+link); }
      } catch (e) { unavailable++; console.warn('Link warning: '+p+' '+e.message+' '+link); }
    }
  }
  await Promise.all(Array.from({length:8},worker));
  console.log('Link audit: '+entries.length+' checked, '+unavailable+' unavailable or blocked (not a validation failure).');
}

async function main() {
  const args=process.argv.slice(2);
  const rootArg=args.find(a=>a.startsWith('--root='));
  const root=rootArg ? rootArg.slice('--root='.length) : process.cwd();
  if (args.some(a=>!a.startsWith('--root=')&&!['--links','--self-test'].includes(a))) throw Error('Usage: node scripts/validate-data.cjs [--root=PATH] [--links] [--self-test]');
  const read = f => JSON.parse(readFileSync(join(root,'data',f), 'utf8'));
  const stories=read('stories.json'), communities=read('communities.json');
  const report=check(stories,communities);
  report.warnings.forEach(x=>console.warn('Warning: '+x));
  report.errors.forEach(x=>console.error('Error: '+x));
  if (report.errors.length) { process.exitCode=1; return; }
  console.log('Validated '+stories.length+' stories and '+report.urls.size+' unique links.');
  if (args.includes('--self-test')) {
    const tests=[
      ['duplicate ID',a=>a[1].id=a[0].id,'duplicate story ID'],
      ['bad source URL',a=>a[0].sources.push('javascript:alert(1)'),'expected absolute HTTP(S)'],
      ['outside county',a=>a[0].coordinates=[35,-87],'outside Tuscaloosa County'],
      ['divergent duplicate coordinates',a=>a[0].coordinates=[33.21,-87.56],'must exactly match'],
      ['bad reference provenance',a=>delete a.flatMap(r=>r.locations).find(l=>l.referenceCoordinates).referenceSource,'expected absolute HTTP(S)'],
      ['unsafe public visit flag',a=>a[0].locations[0].publicVisit=true,'expected curated publicVisit'],
      ['photo embed without permission',a=>a[0].historicalPhotos=[{title:'Archive',archiveUrl:'https://example.org/a',dateLabel:'1900',rights:'Unclear',attribution:'Archive',imageUrl:'https://example.org/asset.jpg'}],'displayPermission'],
      ['invalid date',a=>{a[0].datePrecision='day';a[0].date=a[0].year+'-02-31';},'valid calendar date']
    ];
    for (const [label,mutate,expected] of tests) {
      const fixture=structuredClone(stories);
      mutate(fixture);
      if (!check(fixture,communities).errors.some(e=>e.includes(expected))) throw Error('Fault test did not fire: '+label);
    }
    const candidate=structuredClone(stories);
    candidate.push({...structuredClone(candidate[0]),id:'bs-9999'});
    const result=check(candidate,communities);
    if (!result.warnings.some(e=>e.includes('possible duplicate story')) || result.errors.length)
      throw Error('Duplicate candidate did not generate a warning only');
    console.log('Passed '+(tests.length+1)+' validator fault tests.');
  }
  if (args.includes('--links')) await auditLinks(report.urls);
}

main().catch(e=>{ console.error(e.message); process.exitCode=1; });

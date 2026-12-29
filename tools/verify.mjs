import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage, matchLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const moreApps = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" dir="auto">[^<]*<\/a>/;
  assert.match(html, moreApps);
  assert.match(read('index.html'), /<small class="release" dir="ltr"><span id="version"><\/span> <span class="byline">by TaiOne<\/span><\/small>/);
  assert.match(read('index.html'), moreApps);
  assert.doesNotMatch(html.replace(moreApps, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne'), lang+' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne'), lang+' moreAppsLabel');
    assert.ok(t.share?.trim() && t.shareCopied?.trim(), lang+' share');
    assert.ok(t.guide.includes('\n\n') && /\*\*[^*]+\*\*/.test(t.guide), lang+' R034 guide');
    assert.ok(/\*\*[^*]+\*\*/.test(t.warning), lang+' R034 warning');
  }
  const pageHtml = read('index.html');
  assert.ok(pageHtml.indexOf('id="share"') > pageHtml.indexOf('<dialog') && pageHtml.indexOf('id="share"') < pageHtml.indexOf('class="sync"'), 'R053 share at top of Help');
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

const { BeatClock, TapTempo, inRange, clickSound, BeatDisplay, outputPosition } = createRequire(import.meta.url)('../tempo.js');

test('invalid saved settings fall back to usable defaults', () => {
  for (const value of [-1,19,301,24.5,'120',undefined,NaN,null]) {
    assert.equal(inRange(value,20,300,120),120);
  }
  assert.equal(inRange(20,20,300,120),20);
  assert.equal(inRange(9,1,9,4),9);
  assert.equal(inRange(10,1,9,4),4);
});

test('tap tempo ignores accidental double touches and resets after a pause', () => {
  const taps = new TapTempo();
  assert.equal(taps.tap(0),undefined);
  assert.equal(taps.tap(80),undefined);
  assert.equal(taps.tap(500),120);
  taps.tap(1010);
  assert.equal(taps.tap(1500),120);
  assert.equal(taps.tap(4700),undefined);
  assert.equal(taps.tap(7700),20);
  taps.reset();
  for (let i=0;i<8;i++) taps.tap(8000+i*200);
  assert.equal(taps.tap(9600),300);
});

test('irregular scheduler wakeups maintain tempo and bar order for ten minutes', () => {
  for (const bpm of [20,120,137,300]) {
    const clock = new BeatClock(bpm, 7, 0.1);
    let index = 0;
    for (let ms=0;ms<600000;ms+=17+ms%23) {
      const event = clock.take(ms/1000);
      if (!event) continue;
      assert.equal(event.index,index%7);
      assert.ok(Math.abs(event.time-(0.1+index*60/bpm)) < 1e-8);
      assert.ok(event.time >= ms/1000);
      index++;
    }
    assert.equal(index,bpm*10);
  }
});

test('live tempo changes preserve the fraction of a beat remaining', () => {
  const clock = new BeatClock(120,4,0);
  clock.take(0);
  clock.setTempo(60,0.25);
  assert.equal(clock.take(0.6),undefined);
  assert.deepEqual(clock.take(0.7),{time:0.75,index:1});
});

test('missed beats are skipped instead of replayed in a burst', () => {
  const clock = new BeatClock(120,3,0);
  clock.take(0);
  assert.equal(clock.take(2.3),undefined);
  assert.deepEqual(clock.take(2.48),{time:2.5,index:2});
  assert.equal(clock.take(2.49),undefined);
  assert.deepEqual(clock.take(2.98),{time:3,index:0});
});

test('audio accents are higher, bounded and short', () => {
  const gain = {setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  const ctx = {
    currentTime:1,
    createGain:()=>({gain,connect(){}}),
    createOscillator:()=>({frequency:{},connect:node=>node,
      start(t){this.on=t;},stop(t){this.off=t;}})
  };
  const first = clickSound(ctx,1.05,true);
  const next = clickSound(ctx,1.55,false);
  assert.ok(first.frequency.value > next.frequency.value);
  assert.equal(next.on-first.on,0.5);
  assert.ok(first.off-first.on < 0.07);
  assert.equal(clickSound(ctx,0.95,false).on,1);
});

test('a cache update removes only old versions under this scope', async () => {
  const scope = 'https://example.org/tempo/';
  const prefix = 'webapp:' + scope + ':';
  const removed = [];
  const listeners = {};
  const self = {registration:{scope},clients:{claim(){}},addEventListener(type,fn){ listeners[type] = fn; }};
  const caches = {
    async keys(){return [prefix+'v001',prefix+'manual','webapp:https://example.org/another/:v001'];},
    async delete(key){removed.push(key);}
  };
  runInNewContext(read('sw.js'), {self, caches, importScripts(){}, RELEASE:'v002'});
  let done;
  listeners.activate({waitUntil(promise){done=promise;}});
  await done;
  assert.deepEqual(removed,[prefix+'v001']);
});

test('all 19 public URLs match the language menu and sitemap', () => {
  const base = 'https://peterkuo.github.io/tempo/';
  const html = read('index.html');
  const entries = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  const expected = [['x-default', base], ...Object.keys(messages).map(code => [code, base+'?lang='+code])];
  assert.deepEqual(entries.map(match => match.slice(1)), expected);
  assert.ok(html.includes('rel="canonical" href="' + base + '"'));
  const links = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(links.map(match => match[1]), expected.map(entry => entry[1]));
  assert.doesNotMatch(read('offline.html'), /rel="canonical"|hreflang=/);
});

function website(url, online = true) {
  const scripts = [];
  const canonical = {};
  const document = {
    title: '180 BPM · 2', referrer: 'https://example.org/music?private=1',
    querySelector(selector) {
      if (selector === 'link[rel="canonical"]') return canonical;
      const lang = selector.match(/hreflang="([^"]+)"/)[1];
      return {href: 'https://peterkuo.github.io/tempo/' + (lang === 'x-default' ? '' : '?lang='+lang)};
    },
    createElement: tag => ({ tag, dataset: {} }),
    head: { appendChild: node => scripts.push(node) }
  };
  runInNewContext(read('site.js'), {
    location: new URL(url), navigator: {onLine: online}, URLSearchParams, matchLanguage, messages,
    language: { addEventListener() {} }, document
  });
  return {scripts, canonical:canonical.href};
}

test('GoatCounter counts only the webTempo page, without private parameters or button events', () => {
  const base = 'https://peterkuo.github.io/tempo/';
  for (const page of ['', 'index.html']) {
    const {scripts, canonical} = website(base+page+'?lang=ja');
    assert.equal(canonical,base+'?lang=ja');
    assert.equal(scripts.length,1);
    assert.equal(scripts[0].async,true);
    assert.equal(scripts[0].src,'https://gc.zgo.at/count.js');
    assert.equal(scripts[0].dataset.goatcounter,'https://taione.goatcounter.com/count');
    assert.deepEqual(JSON.parse(scripts[0].dataset.goatcounterSettings),
      {title:'tempo',path:'/tempo/',no_events:true,referrer:'https://example.org/music'});
  }
});

test('no counting on other projects, previews, offline copies or offline launches', () => {
  for (const url of ['https://peterkuo.github.io/webTimer/','https://peterkuo.github.io/tempo/other/',
    'http://127.0.0.1:42571/', 'https://example.org/tempo/', 'file:///tempo/index.html',
    'http://peterkuo.github.io/tempo/','https://peterkuo.github.io/tempo/offline.html']) {
    assert.equal(website(url).scripts.length,0,url);
  }
  const base = 'https://peterkuo.github.io/tempo/';
  for (const suffix of ['', ...Object.keys(messages).map(code => '?lang='+code)]) {
    assert.equal(website(base+suffix).scripts.length,1);
    assert.equal(website(base+suffix,false).scripts.length,0);
  }
  for (const query of ['?lang=ja&bpm=180','?lang=private','?secret=123','?lang=fr&lang=ja']) {
    assert.equal(website(base+query).scripts.length,0);
  }
  assert.doesNotMatch(read('sw.js'),/goatcounter|gc\.zgo\.at/);
});

test('Search Console verification stays in the website head only', () => {
  const head = read('index.html').split('</head>')[0];
  assert.equal(head.match(/name="google-site-verification"/g)?.length,1);
  assert.ok(head.includes('<meta name="google-site-verification" content="sS6SFQzbdphaP0U0rp6P0CCp102t5rl9diOV5Gc1uXQ" />'));
  assert.doesNotMatch(read('offline.html'),/google-site-verification|gc\.zgo\.at/);
});

test('display uses the device timestamp including any time since that sample', () => {
  const ctx = {currentTime:9, baseLatency:0.01, outputLatency:0.04,
    getOutputTimestamp:()=>({contextTime:8.8, performanceTime:9980})};
  assert.ok(Math.abs(outputPosition(ctx,10000) - 8.82) < 1e-9);
  ctx.getOutputTimestamp = () => ({contextTime:8.9, performanceTime:10020});
  assert.ok(Math.abs(outputPosition(ctx,10000) - 8.88) < 1e-9);
});

test('missing, stale and uninitialized timestamps fall back to available latency estimates', () => {
  for (const getOutputTimestamp of [undefined, () => { throw Error('unavailable'); },
    () => ({contextTime:0, performanceTime:0}),
    () => ({contextTime:3, performanceTime:1000}),
    () => ({contextTime:40, performanceTime:9999})]) {
    const ctx = {currentTime:10, outputLatency:0.16, baseLatency:0.01, getOutputTimestamp};
    assert.ok(Math.abs(outputPosition(ctx,10000) - 9.83) < 1e-9);
  }
  assert.equal(outputPosition({currentTime:5},5000),5);
  assert.equal(outputPosition({currentTime:5, baseLatency:-1, outputLatency:NaN},5000),5);
});

test('slow output and delayed flashes never stall the next audio beat at 300 BPM', () => {
  const display = new BeatDisplay();
  const clock = new BeatClock(300,2,0.05);
  const scheduled = [], flashes = [];
  for (let ms=0;ms<2000;ms++) {
    if (ms%24===0) {
      const event=clock.take(ms/1000);
      if (event) {
        scheduled.push(event);
        display.queue.push(event);
      }
    }
    if (ms%16===0) {
      const position = outputPosition({currentTime:ms/1000, outputLatency:0.25},ms);
      const event = display.take(position - 0.35 + 0.008);
      if (event) flashes.push([event,ms]);
    }
  }
  assert.equal(scheduled.length,11);
  assert.equal(flashes.length,7);
  flashes.forEach(([event,ms], i) => {
    assert.equal(event,scheduled[i]);
    assert.equal(event.index,i%2);
    assert.ok(Math.abs(ms - (650+i*200)) <= 8);
  });
});

test('canceling a rescheduled note preserves earlier flashes and skips missed frames', () => {
  const display = new BeatDisplay();
  const events = [1,1.2,1.4].map(time => ({time}));
  display.queue.push(...events);
  display.cancel(events[2]);
  assert.equal(display.take(0.99),undefined);
  assert.equal(display.take(1.3),events[1]);
  assert.equal(display.take(1.5),undefined);
});

// Exercise the actual start/stop and display paths with independent clocks.
// Advance the audio clock even when no animation frame is delivered.
function player() {
  let wall = 0, id = 0;
  const frames = new Map(), timers = new Map(), notes = [], flashes = [];
  const node = () => ({
    dataset:{}, children:[], options:[], add(option){this.options.push(option);},
    classList:{toggle(){},remove(){}}, addEventListener(){}, getAttribute(key){return this[key];}, setAttribute(key,value){this[key]=value;},
    querySelector:node, append(){}, replaceChildren(...items){
      this.children = items;
      this.childElementCount = items.length;
    }
  });
  const nodes = new Map();
  const sandbox = {
    document:{
      getElementById(key) {
        if (!nodes.has(key)) nodes.set(key,node());
        return nodes.get(key);
      },
      documentElement:{},querySelectorAll:()=>[],
      createElement:node, createElementNS:node, querySelector:node, addEventListener(){}
    },
    window:{addEventListener(){}}, navigator:{}, location:{search:''}, URLSearchParams,
    Option:class {}, messages, matchLanguage, detectLanguage, RELEASE:'test',
    performance:{now:()=>wall},
    requestAnimationFrame(fn){frames.set(++id,fn);return id;},
    cancelAnimationFrame(key){frames.delete(key);},
    setTimeout(fn,ms){timers.set(++id,{fn,at:wall+ms});return id;},
    clearTimeout(key){timers.delete(key);}, setInterval(){},clearInterval(){},
    audio:{get currentTime(){return wall/1000;},state:'running',outputLatency:0.05,async suspend(){}},
    recordNote(ctx,time,accent){notes.push({time,accent});return {stop(){}};},
    recordFlash(index,on){if(on)flashes.push({index,wall});}
  };
  const controls = runInNewContext(read('tempo.js')+'\n'+read('home-names.js')+'\n'+read('app.js')+`
    context=audio;
    clickSound=recordNote;
    displayBeat=recordFlash;
    playing=true;
    startBar(false);
    ({stop})
  `,sandbox);
  return {
    notes, flashes, stop:controls.stop,
    frame(ms) {
      wall=ms;
      for (const [key,fn] of [...frames]) {frames.delete(key);fn(wall);}
    },
    tick(ms) {
      wall=ms;
      for (const [key,t] of [...timers]) if(t.at<=wall){timers.delete(key);t.fn();}
    }
  };
}

test('a delayed first paint moves the downbeat and preserves its accent', () => {
  const app=player();
  app.frame(360);
  assert.equal(app.notes.length,0);
  app.frame(380);
  assert.equal(app.notes.length,1);
  assert.ok(Math.abs(app.notes[0].time-0.42)<1e-8 && app.notes[0].accent);
  app.frame(440);
  assert.equal(app.flashes.length,0);
  app.frame(469);
  app.tick(480);
  assert.deepEqual(app.flashes,[{index:0,wall:469}]);
});

test('the deadline timer covers a late frame without a duplicate flash', () => {
  const app=player();
  app.frame(10);
  app.frame(20);
  app.tick(109);
  assert.equal(app.flashes.length,0);
  app.tick(111);
  assert.deepEqual(app.flashes,[{index:0,wall:111}]);
  app.frame(160);
  assert.equal(app.flashes.length,1);
});

test('stop cancels both start frames and any pending flash', () => {
  for (const count of [0,1,2]) {
    const app=player();
    for(let i=1;i<=count;i++) app.frame(10*i);
    app.stop();
    app.frame(400);
    app.frame(420);
    app.tick(600);
    assert.equal(app.notes.length,count===2?1:0);
    assert.equal(app.flashes.length,0);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('Help offers manual installation only on the hosted page', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(offline, /data-text="fixedVersion"/);
  assert.doesNotMatch(offline, /id="update"|serviceWorker/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('R2 baseline: design tokens, reduced-motion, OG tags, error escape hatch and schemaVersion', () => {
  const html = read('index.html');
  const css = read('style.css');
  const app = read('app.js');
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:44px']) {
    assert.ok(css.includes(token), 'Missing token ' + token);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(html, /<meta property="og:type" content="website">/);
  assert.match(html, /<meta property="og:title" content="Metronome">/);
  assert.match(html, /<meta property="og:description" content="[^"]+">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/peterkuo\.github\.io\/tempo\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/peterkuo\.github\.io\/tempo\/icons\/app-512\.png">/);
  assert.match(html, /id="crashBar"[^>]*hidden/);
  assert.match(app, /window\.addEventListener\('error'/);
  assert.match(app, /window\.addEventListener\('unhandledrejection'/);
  assert.match(app, /SETTINGS_SCHEMA\s*=\s*1/);
  assert.match(app, /schemaVersion:\s*SETTINGS_SCHEMA/);
  assert.match(app, /event\.key\s*===\s*'\?'/);
  assert.match(app, /1800\);/);
  // Ensure offline build omits hosted og:url/og:image while retaining basic OG meta
  const off = read('offline.html');
  assert.match(off, /property="og:type"/);
  assert.doesNotMatch(off, /property="og:url"|property="og:image"/);
});

test('v016 REVIEW.md fixes: 44px tools, accelerated hold, BPM dialog, URL params and single-session warning', () => {
  const html = read('index.html');
  const css = read('style.css');
  const app = read('app.js');
  assert.doesNotMatch(css, /\.tool\s*\{\s*width:\s*38px/);
  assert.match(css, /\.tool\s*\{[^}]*min-width:\s*var\(--tap-min\);[^}]*min-height:\s*var\(--tap-min\)/);
  assert.match(html, /id="bpmTrigger"[^>]*aria-haspopup="dialog"/);
  assert.match(html, /id="bpmDialog"/);
  assert.match(html, /id="bpmInput"[^>]*min="20"[^>]*max="300"/);
  assert.match(app, /elapsed\s*>=\s*1000/);
  assert.match(app, /elapsed\s*>=\s*2200/);
  assert.match(app, /shareParams\.set\('bpm'/);
  assert.match(app, /shareParams\.set\('beats'/);
  assert.match(app, /urlParams\.has\('bpm'\)/);
  assert.match(app, /if\s*\(!warned\)/);
});

import '../tests/constitution.test.mjs';

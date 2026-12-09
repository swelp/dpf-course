// Regenerate the text view from this course's Storyline HTML5 export.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const scripts = path.join(root, 'html5/data/js');
function readData(file) {
  let value;
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    window: {globalProvideData: (kind, payload) => { value = JSON.parse(payload); }}
  });
  return value;
}
function walk(value, visit) {
  if (!value || typeof value !== 'object') return;
  visit(value);
  for (const item of Object.values(value)) walk(item, visit);
}
function texts(layer) {
  const seen = new Set();
  walk(layer, item => { if (item.altText?.trim()) seen.add(item.altText.trim()); });
  return [...seen];
}
const model = readData(path.join(scripts, 'data.js'));
const scene = model.scenes.find(item => item.id === model.entryPoint.split('.').pop());
const slides = scene.slides.map(slide => readData(path.join(scripts, slide.id + '.js')));
const correct = {7:'All of these',13:'Make a plan, ideally with a trained advocate or privacy professional, and save what she\'s seeing first',14:'A passkey or authenticator app',21:"Re-check every few months and opt out again if it's back",22:'False'};
const chrome = new Set(['Operation Safe Escape','Data Privacy Fundamentals','Menu','Resources','Back','Next','Start course','Finish','GETTING STARTED','WRAPPING UP','OSE LEARNING PORTAL · PUBLIC COURSE']);
const pages = slides.filter(s => s.slideNumberInScene <= 25).sort((a,b)=>a.slideNumberInScene-b.slideNumberInScene).map(slide => {
  const number = slide.slideNumberInScene;
  const layers = slide.slideLayers;
  const base = texts(layers[0]);
  const page = {number, title:slide.title};
  if (correct[number]) {
    const choices = [];
    walk(layers[0], item => {
      if (item.radioGroup === 'Multiple Choice') choices.push({y:item.yPos,text:item.data.vectorData.altText});
    });
    page.choices = choices.sort((a,b)=>a.y-b.y).map(c=>c.text);
    page.answer = page.choices.indexOf(correct[number]);
    if (page.answer < 0) throw new Error('Check the answer on slide ' + number);
    page.explanation = texts(layers[2]).find(t => !['Not quite','Continue'].includes(t));
    return page;
  }
  const panels = layers.slice(1).map(texts);
  page.text = base.filter(t => !chrome.has(t) && t !== page.title && !/^(Screen \d+ of 25|MODULE \d+|Illustration of a phone)/.test(t));
  if (number === 1) page.text = page.text.filter(t => !t.startsWith('About 25 minutes'));
  if (panels.length && number !== 25) {
    // Storyline uses a short tab on the base layer for each detail layer.
    const tabs = [];
    walk(layers[0], item => {
      if (!item.events || !item.data?.vectorData?.altText) return;
      if (JSON.stringify(item.events).includes('show_slidelayer')) tabs.push(item.data.vectorData.altText);
    });
    page.text = page.text.filter(t => !tabs.includes(t) && !/select (each|a tab|an item)/i.test(t));
    page.panels = panels.map(items=>items.join('\n'));
  }
  const ref = model.slideMap.slideRefs.find(s=>s.id.endsWith('.'+slide.id));
  const asset = ref?.assetIds.map(id=>model.assetLib.find(a=>a.id===id)).find(a=>a?.captions);
  if (asset) {
    const vtt = decodeURIComponent(readData(path.join(root,asset.captions)).data);
    const segments = vtt.split(/\r?\n\r?\n/).filter(b=>b.includes('-->'));
    page.audio = asset.url;
    page.transcript = segments.map(b=>b.split(/\r?\n/).slice(1).join(' ').trim()).join(' ');
  }
  return page;
});
const resources = [];
walk(slides.find(s=>s.slideNumberInScene===27).slideLayers[0], item=>{
  const url = item.events?.flatMap(e=>e.actions||[]).find(a=>a.kind==='open_url')?.url;
  if (url && item.data?.vectorData?.altText) {
    const [title,description] = item.data.vectorData.altText.split('\n');
    resources.push({title,description,url});
  }
});
if (pages.length !== 25 || resources.length !== 10) throw new Error('Review course structure before rebuilding.');
fs.writeFileSync(path.join(root,'course-content.js'),'window.oseCourse = '+JSON.stringify({pages,resources},null,2)+';\n');

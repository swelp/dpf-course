'use strict';
const {pages, resources} = window.oseCourse;
const sections = [4,8,15,23];
const home = document.getElementById('home');
const stage = document.getElementById('stage');
const reading = document.getElementById('reading');
const shell = document.getElementById('player-shell');
const expand = document.getElementById('expand');
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(text, href, className) {
  const node = el('a',text,className);
  node.href = href;
  return node;
}
function pageName(n) {
  if (n < 4) return 'Getting started';
  if (n === 25) return 'Wrapping up';
  const i = sections.findLastIndex(start=>n>=start);
  return 'Module '+(i+1)+' · '+pages[sections[i]-1].title;
}
for (const [i, n] of sections.entries()) {
  const item = el('li');
  const a = link('', '#read-'+n, 'module-link');
  a.append(el('span',String(i+1).padStart(2,'0'),'num'),el('span',pages[n-1].title));
  const arrow = el('span','→'); arrow.setAttribute('aria-hidden','true'); a.append(arrow);
  item.append(a); document.getElementById('module-list').append(item);
}
function heading(title, eyebrow) {
  const h = el('h1',title);
  h.tabIndex = -1;
  reading.append(link('← Course home','#home','back'),el('p',eyebrow,'eyebrow'),h);
}
function practice(page) {
  const group = el('fieldset',undefined,'check');
  group.append(el('legend','Choose one answer. You can try again or move on.'));
  for (const [i, choice] of page.choices.entries()) {
    const label = el('label');
    const input = el('input');
    input.type = 'radio'; input.name = 'answer'; input.value = String(i);
    label.append(input,document.createTextNode(choice)); group.append(label);
  }
  const submit = el('button','Check answer');
  const feedback = el('p','','feedback');
  feedback.setAttribute('role','status');
  const form = el('form');
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const answer = new FormData(form).get('answer');
    if (answer === null) feedback.textContent = 'Choose an answer first.';
    else if (Number(answer) === page.answer) feedback.textContent = "That’s right.";
    else feedback.textContent = 'Not quite. '+page.explanation+' Try again if you like.';
  });
  form.append(group,submit,feedback); reading.append(form);
}
function appendDetails(label, content) {
  const details = el('details');
  details.append(el('summary',label),content); reading.append(details);
}
function renderPage(n) {
  const page = pages[n-1];
  heading(page.title,pageName(n)+' · Screen '+n+' of 25');
  if (page.choices) practice(page);
  else {
    for (const text of page.text) reading.append(el('p',text));
    for (const text of page.panels||[]) {
      const [title,...body] = text.split('\n');
      if (body.length) appendDetails(title,el('p',body.join('\n')));
      else reading.append(el('p',title));
    }
    if (page.audio) {
      const box = el('div');
      const audio = el('audio');
      audio.controls = true; audio.preload = 'none'; audio.src = page.audio;
      audio.setAttribute('aria-label','Narration for '+page.title);
      box.append(audio,el('p',page.transcript));
      appendDetails('Listen to the introduction for this screen or read its transcript',box);
    }
  }
  if (n===25) reading.append(link('Download the privacy checkup checklist (PDF)',resources[0].url));
  const nav = el('nav',undefined,'pager'); nav.setAttribute('aria-label','Read course pages');
  if (n>1) nav.append(link('← Back','#read-'+(n-1)));
  nav.append(link('All sections','#sections'));
  nav.append(n===25 ? link('Finish course','#done','btn') : link('Next →','#read-'+(n+1),'btn'));
  reading.append(nav);
}
function renderContents() {
  heading('Course sections','Data Privacy Fundamentals');
  const starts = [1,...sections,25,26];
  for (let i=0;i<starts.length-1;i++) {
    const start=starts[i];
    reading.append(el('h2',pageName(start)));
    const list=el('ul',undefined,'toc');
    for(let n=start;n<starts[i+1];n++){
      const li=el('li'); li.append(link(pages[n-1].title,'#read-'+n)); list.append(li);
    }
    reading.append(list);
  }
}
function renderResources() {
  heading('Course resources','Data Privacy Fundamentals');
  const list = el('ul',undefined,'resource-list');
  for (const item of resources) {
    const li=el('li'), a=link(item.title,item.url);
    if (item.url.startsWith('https:')) {a.target='_blank';a.rel='noreferrer noopener';}
    li.append(a,el('div',item.description)); list.append(li);
  }
  reading.append(list);
}
function show() {
  const hash = location.hash.slice(1);
  if (hash === 'main') { document.getElementById('main').focus(); return; }
  const n = Number(/^read-(\d+)$/.exec(hash)?.[1]);
  const isRead = n>=1 && n<=pages.length;
  const isPlay = hash==='play';
  const isHome = !isRead && !['play','sections','resources','done'].includes(hash);
  home.hidden=!isHome; stage.hidden=!isPlay; reading.hidden=isHome||isPlay;
  document.body.classList.toggle('playing',isPlay);
  if (!isPlay) shell.replaceChildren();
  reading.replaceChildren();
  if (isPlay && !shell.firstChild) {
    const frame=el('iframe'); frame.title='Data Privacy Fundamentals interactive landscape course';
    frame.allowFullscreen=true; frame.allow='autoplay; fullscreen';
    frame.src='story_html5.html'; shell.append(frame);
  } else if (isRead) renderPage(n);
  else if (hash==='sections') renderContents();
  else if (hash==='resources') renderResources();
  else if (hash==='done') {
    heading("You've finished",'Data Privacy Fundamentals');
    reading.append(el('p','Thank you for taking the time to learn this. You can revisit any section whenever you like.'),link('Open course resources','#resources','btn'));
  }
  document.title=(reading.hidden?'Data Privacy Fundamentals':reading.querySelector('h1').textContent+' | Data Privacy Fundamentals')+' | Operation Safe Escape';
  window.scrollTo(0,0);
  if (hash) (reading.querySelector('h1') || document.getElementById('main')).focus({preventScroll:true});
}
expand.hidden = !document.fullscreenEnabled;
expand.addEventListener('click',async()=>{
  try { await shell.requestFullscreen(); } catch { shell.querySelector('iframe')?.focus(); }
});
window.addEventListener('hashchange',show);
show();

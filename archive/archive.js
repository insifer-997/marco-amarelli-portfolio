if (['rassegna', 'montaggio'].includes(document.body.dataset.look)) {
  const games = document.body.dataset.section === 'gaming';
  const it = document.documentElement.lang === 'it';
  const cards = [...document.querySelectorAll('#projects .window')];
  const shelf = document.createElement('section');
  shelf.className = 'archive';
  shelf.setAttribute('aria-label', it ? 'Archivio progetti' : 'Project archive');
  shelf.innerHTML = `
    <div class="rack"><div class="stage"></div></div>
    <div class="shelf-caption">
      <button aria-label="${it ? 'Precedente' : 'Previous'}">←</button>
      <button class="featured" aria-live="polite"><strong></strong><small></small></button>
      <button aria-label="${it ? 'Successivo' : 'Next'}">→</button>
    </div><div class="ruler"></div>`;
  document.querySelector('.page-hero').after(shelf);
  document.body.classList.add('has-shelf');
  const rack = shelf.querySelector('.rack');
  const [prev, featured, next] = shelf.querySelectorAll('.shelf-caption button');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const trailer = document.querySelector('.trailer-block iframe');


  function openProject(card) {
    closePreview();
    const title = card.querySelector('h3').textContent;
    const source = card.querySelector('.watch-btn');
    const media = source ? videoFrame(source, title) :
      card.id === 'eotl' && trailer ? trailer.cloneNode() : card.querySelector('.cover').cloneNode();
    if (media.tagName === 'IFRAME') {
      if (!source) media.src += '&autoplay=1';
    } else {
      media.removeAttribute('style');
      media.loading = 'eager';
    }
    const notes = document.createElement('article');
    notes.className = 'details';
    for (const item of card.querySelectorAll('h3,.role-tag,.study,.credit,.study-link,.embed')) {
      const copy = item.cloneNode(true);
      copy.hidden = false;
      notes.append(copy);
    }
    if (!card.querySelector('.study')) notes.append(card.querySelector('.body > p').cloneNode(true));
    panel.className = 'screening';
    panel.setAttribute('aria-label', title);
    content.className = 'screening-content';
    content.replaceChildren(media, notes);
    if (!games && !source) {
      const print = document.createElement('div');
      print.className = 'paper-print';
      media.replaceWith(print);
      print.append(media);
    }
    panel.showModal();
    panel.scrollTop = 0;
    if (!reduce.matches) {
      panel.animate([{clipPath: coverClip(cards.indexOf(card))}, {clipPath:'inset(0)'}], sheetTiming);
      notes.animate([{transform:'translateY(60px)'},{transform:'translateY(0)'}], {duration:650, easing:'ease-out'});
      media.animate([{clipPath:'circle(0% at 45% 55%)'},{clipPath:'circle(85% at 45% 55%)'}],
        {duration:750, delay:250, fill:'backwards', easing:'ease-out'});
    }
  }

  const stage = rack.querySelector('.stage');
  const ruler = shelf.querySelector('.ruler');
  const sheetTiming = {duration:850, easing:'cubic-bezier(.76,0,.18,1)'};
  const count = cards.length;
  const last = count - 1;
  const clamp = value => Math.max(0, Math.min(last, value));
  const inks = ['#63271b','#142f26','#174477','#392c24','#741e18','#221c19','#36271e','#591d1d','#144064'];
  const titleOf = card => card.querySelector('h3').textContent;
  let target = 0;
  let position = target;
  let active = -1;
  let height, spine, width, radius, step;
  let tilt = 0, pitch = 0, mouseX = 0, mouseY = 0;
  let drag, snapTimer, lastTime, pending, closing;
  const distances = [];
  const tapes = cards.map((card, index) => {
    const tape = document.createElement('div');
    tape.className = 'tape';
    tape.dataset.index = index;
    tape.dataset.project = card.id;
    tape.setAttribute('aria-hidden', 'true');
    tape.innerHTML = '<div class="edge"><b></b><span></span><i></i></div><div class="front"><b></b></div>';
    const edge = tape.firstChild;
    const front = tape.lastChild;
    edge.querySelector('span').textContent = titleOf(card);
    edge.querySelector('b').textContent = games ? 'PC' : 'VHS';
    front.firstChild.textContent = games ? 'PC  /  GAME' : 'VHS';
    const art = card.querySelector('.cover').cloneNode();
    art.removeAttribute('style');
    art.loading = 'eager';
    art.alt = '';
    art.draggable = false;
    tape.style.setProperty('--art', 'url("' + art.src + '")');
    if (games) {
      front.append(art);
    } else {
      front.replaceChildren(art);
      tape.style.setProperty('--ink', inks[index]);
      edge.querySelector('i').append(art.cloneNode());
    }
    stage.append(tape);
    return {tape, edge, front, index, lift:0};
  });
  const marks = cards.map((card, i) => {
    const mark = document.createElement('button');
    mark.textContent = String(i + 1).padStart(2,'0');
    mark.title = titleOf(card);
    mark.setAttribute('aria-label', mark.title);
    mark.onclick = () => go(i);
    ruler.append(mark);
    return mark;
  });

  function coverClip(index = Math.round(position)) {
    const rect = tapes[index].front.getBoundingClientRect();
    return 'inset(' + [rect.top, innerWidth-rect.right, innerHeight-rect.bottom, rect.left].join('px ') + 'px round 3px)';
  }
  function dismiss(event) {
    if (!panel.classList.contains('screening') || reduce.matches) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (closing) return;
    closing = panel.animate([{clipPath:'inset(0)'},{clipPath:coverClip()}], sheetTiming);
    closing.onfinish = () => { panel.close(); closing = null; };
  }
  panel.addEventListener('cancel', dismiss);
  panel.querySelector('button').addEventListener('click', dismiss, true);

  function measure() {
    height = stage.clientHeight;
    spine = height * (games ? .125 : .169);
    width = height * (games ? .74 : .61);
    step = spine + height * .035;
    radius = height * (innerWidth < 768 ? 1.05 : 1.3);
    stage.style.setProperty('--edge', spine + 'px');
    rack.style.setProperty('--cover', width + 'px');
    distances.length = 0;
    let x = 0;
    for (let u = 0; u <= radius * 2.1; u++) {
      distances.push(x);
      x += 1 / (1 + (u / radius) ** 1.6);
    }
    wake();
  }
  function caption(index) {
    const direction = Math.sign(position - target) || -1;
    active = index;
    const card = cards[active];
    featured.firstChild.textContent = titleOf(card);
    featured.lastChild.textContent = card.querySelector(it ? '.role-tag .it' : '.role-tag .en').textContent;
    marks.forEach((mark,i) => mark.setAttribute('aria-current', String(i === active)));
    if (!reduce.matches) {
      for (const line of featured.children) {
        line.animate([{transform:'translateY(' + (-direction * 100) + '%)', clipPath:'inset(0 0 100%)'},
          {transform:'translateY(0)',clipPath:'inset(0)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    }
  }
  function wake() {
    if (!pending) pending = requestAnimationFrame(draw);
  }
  function draw(now) {
    pending = null;
    const dt = Math.min(.05,(now - (lastTime || now - 16)) / 1000);
    lastTime = now;
    const ease = speed => reduce.matches ? 1 : 1 - Math.exp(-speed * dt);
    position += (target - position) * ease(drag ? 18 : 5.2);
    if (Math.abs(target-position) < .0001) position = target;
    const index = Math.round(position);
    if (active !== index) caption(index);
    const marker = position;
    prev.disabled = target <= 0;
    next.disabled = target >= last;
    ruler.style.setProperty('--fraction', marker / (count - 1));
    const onCover = Math.abs(mouseX) < width * .55 && Math.abs(mouseY) < height * .55;
    const yaw = reduce.matches ? 0 : onCover ? mouseX / width * 15 : mouseX / innerWidth * 4;
    const roll = reduce.matches || !onCover ? 0 : -mouseY / height * 10;
    tilt += (yaw - tilt) * ease(7);
    pitch += (roll - pitch) * ease(7);
    let moving = position !== target || Math.abs(yaw-tilt)+Math.abs(roll-pitch) > .01;
    for (const item of tapes) {
      const {tape,edge,front} = item;
      const r = item.index - position;
      tape.classList.toggle('is-current', item.index === active);
      const spread = Math.abs(r) < 1 ? (r + Math.sin(Math.PI*r)/Math.PI)/2 : Math.sign(r)/2;
      const u = r*step + (width-spine + .049*height)*spread;
      tape.hidden = Math.abs(u) > radius*1.95;
      if (tape.hidden) continue;
      const lift = Number(!drag && Math.abs(r) > .5 && tape.matches(':hover'));
      item.lift += (lift-item.lift)*ease(12);
      if (Math.abs(lift-item.lift) > .001) moving = true;
      const t = Math.max(0,1-Math.abs(r));
      const open = t*t*(3-2*t);
      const k = 1 + (Math.abs(u)/radius)**1.6;
      const scale = 1/k;
      const x = Math.sign(u)*distances[Math.round(Math.abs(u))]*k;
      const y = height*(.21*(1-scale)+.012*open-.05*item.lift)*k;
      const z = 1400*(1-k)+open*height*.1;
      const angle = Math.sign(u)*Math.min(1,Math.abs(u)/radius)*26*(1-open) + (tilt-90)*open;
      tape.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${pitch*open}deg) rotateY(${angle}deg)`;
      edge.style.setProperty('--shade', Math.min(.6,open*.55+(1-scale)*.32));
      front.style.setProperty('--shade',(1-open)*.82);
      if (games) {
        // The highlight travels with the surface normal as the case turns.
        const yawRadians = (angle + 90) * Math.PI / 180;
        front.style.setProperty('--glint', (42 + 350 * Math.sin(2 * yawRadians)) + '%');
        front.style.setProperty('--slope', (114 + pitch * open * 2) + 'deg');
        front.style.setProperty('--light-y', (30 - pitch * open * 7) + '%');
        edge.style.setProperty('--glint', (50 + 1.8 * angle) + '%');
      }
    }
    if (moving) wake();
  }
  function go(destination) {
    clearTimeout(snapTimer);
    target = clamp(destination);
    wake();
  }
  function openCurrent(index = Math.round(position)) {
    if (panel.open) return;
    go(index);
    openProject(cards[index]);
  }
  prev.onclick = () => go(Math.round(target)-1);
  next.onclick = () => go(Math.round(target)+1);
  featured.onclick = () => openCurrent();
  window.addEventListener('keydown', event => {
    if (panel.open || event.altKey || event.ctrlKey || event.metaKey || shelf.getBoundingClientRect().bottom < 0) return;
    if (event.key === 'ArrowLeft') prev.click();
    else if (event.key === 'ArrowRight') next.click();
    else if (event.key === 'Enter' && event.target === document.body) openCurrent();
    else return;
    event.preventDefault();
  });
  function tapeAt(event) {
    const directHit = event.target.closest('.tape');
    if (directHit) return directHit;
    // Some browsers omit a projected face from hit testing at grazing angles.
    const containsPointer = face => {
      const bounds = face.getBoundingClientRect();
      return event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    };
    if (active >= 0 && containsPointer(tapes[active].front)) return tapes[active].tape;
    return tapes.find(({tape,edge}) => !tape.hidden && containsPointer(edge))?.tape;
  }

  rack.onpointerdown = event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    clearTimeout(snapTimer);
    drag = {x:event.clientX, start:target, tape:tapeAt(event), moved:false};
    rack.setPointerCapture(event.pointerId);
  };
  rack.onpointermove = event => {
    const rect = rack.getBoundingClientRect();
    mouseX = event.clientX - rect.left - rect.width/2;
    mouseY = event.clientY - rect.top - rect.height/2;
    if (drag) {
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (drag.moved) target = clamp(drag.start - dx/step);
    }
    wake();
  };
  rack.onpointerleave = () => { mouseX = mouseY = 0; wake(); };
  rack.onpointerup = () => {
    if (!drag) return;
    const {moved,tape} = drag;
    drag = null;
    if (moved || !tape) return go(Math.round(target));
    const index = Number(tape.dataset.index);
    if (index === Math.round(target)) openCurrent(index);
    else go(index);
  };
  rack.onpointercancel = () => { drag = null; go(Math.round(target)); };
  rack.addEventListener('wheel', event => {
    if (event.ctrlKey || panel.open || drag) return;
    const delta = Math.abs(event.deltaX)>Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if ((target <= 0 && delta < 0) || (target >= last && delta > 0)) return;
    event.preventDefault();
    go(target + delta*(event.deltaMode ? 30 : 1)*.5/step);
    snapTimer = setTimeout(() => go(Math.round(target)),160);
  },{passive:false});
  window.addEventListener('resize',measure);
  measure();
}

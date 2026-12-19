const panel = document.createElement('dialog');
panel.innerHTML = '<button type="button" autofocus><span class="it">Chiudi</span><span class="en">Close</span> ×</button><div></div>';
document.body.append(panel);
const content = panel.lastElementChild;
panel.querySelector('button').onclick = () => panel.close();
panel.addEventListener('click', event => {
  if (event.target === panel) panel.close();
});
panel.addEventListener('close', () => content.replaceChildren());

const floatingPreview = document.createElement('div');
floatingPreview.className = 'floating-preview';
floatingPreview.setAttribute('aria-hidden', 'true');
floatingPreview.inert = true;
document.body.append(floatingPreview);

let previewTimer;

function closePreview() {
  clearTimeout(previewTimer);
  floatingPreview.classList.remove('visible');
  floatingPreview.replaceChildren();
}

function videoFrame(button, title, muted = false) {
  const frame = document.createElement('iframe');
  const params = new URLSearchParams({ autoplay: '1' });
  if (button.dataset.si) params.set('si', button.dataset.si);
  if (muted) {
    params.set('mute', '1');
    params.set('controls', '0');
    params.set('playsinline', '1');
    frame.tabIndex = -1;
  }
  frame.title = title;
  frame.src = 'https://www.youtube.com/embed/' + button.dataset.yt + '?' + params;
  frame.allow = muted ? 'autoplay; encrypted-media' : 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  return frame;
}

function attachPreview(trigger, type, render) {
  trigger.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    closePreview();
    previewTimer = setTimeout(() => {
      if (panel.open) return;
      floatingPreview.className = 'floating-preview ' + type;
      render(floatingPreview);
      const anchor = trigger.getBoundingClientRect();
      const width = floatingPreview.offsetWidth;
      const height = floatingPreview.offsetHeight;
      const margin = 12;
      const right = anchor.right + margin;
      const left = anchor.left - width - margin;
      const centered = anchor.left + (anchor.width - width) / 2;
      const x = type === 'project-preview' && right + width + margin <= innerWidth ? right :
        type === 'project-preview' && left >= margin ? left : centered;
      const y = type === 'video-preview' ?
        (anchor.top >= height + 2 * margin ? anchor.top - height - margin : anchor.bottom + margin) :
        event.clientY - height / 2;
      floatingPreview.style.left = Math.max(margin, Math.min(x, innerWidth - width - margin)) + 'px';
      floatingPreview.style.top = Math.max(margin, Math.min(y, innerHeight - height - margin)) + 'px';
      floatingPreview.classList.add('visible');
    }, type === 'video-preview' ? 350 : 180);
  });
  trigger.addEventListener('pointerleave', closePreview);
}

window.addEventListener('scroll', closePreview, { passive: true });
window.addEventListener('resize', closePreview);
window.addEventListener('blur', closePreview);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closePreview();
});

for (const project of document.querySelectorAll('.window')) {
  const poster = project.querySelector('.poster');
  const title = project.querySelector('h3').textContent;
  const role = project.querySelector('.role-tag');
  const synopsis = project.querySelector('.study p') || project.querySelector('.body > p');

  attachPreview(poster, 'project-preview', preview => {
    const heading = document.createElement('strong');
    heading.textContent = title;
    preview.append(heading, role.cloneNode(true), synopsis.cloneNode(true));
    const action = document.createElement('small');
    action.innerHTML = '<span class="it">Apri la scheda</span><span class="en">Open project</span> ↗';
    preview.append(action);
  });
  poster.onclick = () => {
    closePreview();
    panel.className = '';
    panel.setAttribute('aria-label', title);
    content.className = 'details';
    for (const item of project.querySelectorAll('h3,.body > .role-tag,.body > p,.credit,.study,.study-link')) {
      const copy = item.cloneNode(true);
      copy.hidden = false;
      content.append(copy);
    }
    panel.showModal();
  };
  const play = project.querySelector('.watch-btn');
  if (!play) continue;
  attachPreview(play, 'video-preview', preview => {
    const heading = document.createElement('strong');
    heading.textContent = title;
    const action = document.createElement('small');
    action.innerHTML = '<span class="it">Anteprima silenziosa · Clic per la modalità teatro</span><span class="en">Muted preview · Click for theatre mode</span>';
    preview.append(heading, videoFrame(play, title, true), action);
  });
  play.onclick = () => {
    closePreview();
    const frame = videoFrame(play, title);
    panel.className = 'theatre';
    panel.setAttribute('aria-label', title);
    content.className = '';
    content.replaceChildren(frame);
    panel.showModal();
  };
}

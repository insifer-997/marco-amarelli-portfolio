{
  const contact = document.querySelector('.project-contact');
  const contactPanel = document.querySelector('.project-contact-dialog');
  contact.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    contactPanel.showModal();
  });
  contactPanel.addEventListener('click', event => {
    if (event.target === contactPanel) contactPanel.close();
  });
  const cookieBar = document.querySelector('.cookiebar');
  if (cookieBar && typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      contact.style.setProperty('--contact-cookie-height', cookieBar.offsetHeight + 'px');
    }).observe(cookieBar);
  }
}

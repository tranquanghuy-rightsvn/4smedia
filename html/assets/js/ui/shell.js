// Behaviours of the shared xoilac shell (header, footer, bottom bar). Delegated on document so
// they survive re-renders of #shell.
let done = false;
// Mobile menu is an off-canvas drawer (#navbarNavMobile.x-drawer) sliding in from the left.
function setMenu(open) {
  document.querySelectorAll('.navbar-collapse.show').forEach(c => { if (!open) c.classList.remove('show'); });
  const t = document.getElementById('navbarNavMobile');
  if (open) t?.classList.add('show');
  document.documentElement.classList.toggle('x-menu-open', open);
  document.querySelectorAll('.navbar-toggler').forEach(b => { b.setAttribute('aria-expanded', open); b.classList.toggle('collapsed', !open); });
  if (open) t?.querySelector('.x-drawer-x')?.focus();
}
export function initShell() {
  if (done) return; done = true;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.documentElement.classList.contains('x-menu-open')) setMenu(false); });
  document.addEventListener('click', e => {
    const tog = e.target.closest('.navbar-toggler');
    if (tog) { setMenu(!document.getElementById('navbarNavMobile')?.classList.contains('show')); return; }
    if (e.target.closest('[data-drawer-close]')) { setMenu(false); return; }
    const dd = e.target.closest('.x-dd-btn');
    if (dd) { const li = dd.parentElement, open = !li.classList.contains('is-open'); document.querySelectorAll('.x-dd.is-open').forEach(x => x.classList.remove('is-open')); li.classList.toggle('is-open', open); dd.setAttribute('aria-expanded', open); return; }
    if (!e.target.closest('.x-dd')) document.querySelectorAll('.x-dd.is-open').forEach(x => x.classList.remove('is-open'));
    const tab = e.target.closest('.sports-bars button.nav-link[data-slug]');
    if (tab && !document.getElementById('matches')) { location.assign(`/the-thao/${tab.dataset.slug}`); return; }
    if (!e.target.closest('.navbar-collapse') && document.querySelector('.navbar-collapse.show')) setMenu(false);
    if (e.target.closest('.scrollTo')) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const toc = e.target.closest('.toc_toggle a');
    if (toc) {
      e.preventDefault(); const l = document.querySelector('.toc_list'), hide = l.style.display !== 'none';
      l.style.display = hide ? 'none' : ''; toc.textContent = hide ? 'show' : 'hide'; return;
    }
    if (e.target.closest('.cbb')) { document.querySelector('.banner_ads-bdn-cofr').style.display = 'block'; return; }
    if (e.target.closest('[data-ad-yes]')) { document.getElementById('wap_bottombanner_content')?.remove(); return; }
    if (e.target.closest('[data-ad-no]')) document.querySelector('.banner_ads-bdn-cofr').style.display = 'none';
  });
}

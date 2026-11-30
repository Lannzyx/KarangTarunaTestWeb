(() => {
  document.documentElement.classList.add('js');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.getElementById('site-header');

  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.getElementById('nav-toggle') || document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu') || document.querySelector('.nav-menu');
  if (toggle && menu) {
    const closeMenu = () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Buka menu navigasi');
    };
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    });
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 920) closeMenu(); });
  }

  // Tabs
  const tabButtons = document.querySelectorAll('.tab-btn[data-tab]');
  const tabPanels = document.querySelectorAll('.tab-panel[data-panel]');
  if (tabButtons.length && tabPanels.length) {
    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        tabButtons.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1; });
        tabPanels.forEach((p) => { p.classList.remove('active'); p.hidden = true; });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        btn.tabIndex = 0;
        const panel = document.querySelector('.tab-panel[data-panel="' + CSS.escape(target) + '"]');
        if (panel) { panel.classList.add('active'); panel.hidden = false; }
      });
      if (!btn.classList.contains('active')) btn.tabIndex = -1;
    });
    tabPanels.forEach((p) => { p.hidden = !p.classList.contains('active'); });
  }

  // WA popup
  const waBtn = document.getElementById('wa-float');
  const waPopup = document.getElementById('wa-popup');
  const waClose = document.getElementById('wa-close');
  const closeWa = () => {
    if (!waPopup) return;
    waPopup.classList.remove('open');
    waPopup.setAttribute('aria-hidden', 'true');
    if (waBtn) waBtn.setAttribute('aria-expanded', 'false');
  };
  const openWa = () => {
    if (!waPopup) return;
    waPopup.classList.add('open');
    waPopup.setAttribute('aria-hidden', 'false');
    if (waBtn) waBtn.setAttribute('aria-expanded', 'true');
  };
  if (waBtn && waPopup) {
    waBtn.addEventListener('click', (e) => {
      e.preventDefault();
      waPopup.classList.contains('open') ? closeWa() : openWa();
    });
  }
  if (waClose) waClose.addEventListener('click', closeWa);
  document.addEventListener('click', (e) => {
    if (waPopup && waPopup.classList.contains('open') && !waPopup.contains(e.target) && !(waBtn && waBtn.contains(e.target))) closeWa();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWa(); });

  // Page transition
  const main = document.querySelector('.page-main');
  if (!prefersReduced && main) {
    document.body.classList.add('page-enter');
    window.addEventListener('pageshow', () => { document.body.classList.remove('page-leave'); });

    document.querySelectorAll('a[href]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.defaultPrevented) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (a.target && a.target !== '_self') return;
        if (a.hasAttribute('download')) return;
        const href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return;
        e.preventDefault();
        document.body.classList.add('page-leave');
        setTimeout(() => { window.location.href = url.href; }, 220);
      });
    });
  }

  // Reveal on scroll
  const revealEls = document.querySelectorAll('.reveal');
  if (!prefersReduced && revealEls.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();

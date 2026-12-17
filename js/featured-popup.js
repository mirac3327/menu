/**
 * Hançer Konağı karşılama popup'ı.
 * Kapatmak için enabled değerini false yapın.
 * Görsel hazır olunca yolu imageUrl alanına yazın; boşsa görsel alanı çizilmez.
 * Fiyat, itemId ile mevcut CSV anahtarından okunur (hancer-konagi).
 */
const FEATURED_POPUP = {
  enabled: true,
  badge: 'Yeni Lezzet',
  title: 'Hançer Konağı',
  headline: 'Yeni lezzetimizi denemek ister misiniz?',
  description: 'Porsiyon 3 adet verilmektedir',
  imageUrl: '',
  itemId: 'hancer-konagi',
  categoryId: 'baklava'
};

(function () {
  const STORAGE_KEY = 'featured-popup-seen';
  const OPEN_DELAY = 600;
  const CLOSE_MS = 300;
  const HIGHLIGHT_MS = 1800;

  if (!FEATURED_POPUP || FEATURED_POPUP.enabled !== true) return;
  if (alreadySeen()) return;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let savedY = 0;
  let locked = false;
  let closing = false;
  let opened = false;
  let priceTimer = 0;
  let focusBack = null;
  let root = null;
  let priceEl = null;

  function alreadySeen() {
    try { return sessionStorage.getItem(STORAGE_KEY) === '1'; }
    catch (err) { return false; }
  }

  function markSeen() {
    try { sessionStorage.setItem(STORAGE_KEY, '1'); }
    catch (err) { /* private mode */ }
  }

  function imageSource() {
    if (FEATURED_POPUP.imageUrl == null) return '';
    return String(FEATURED_POPUP.imageUrl).trim();
  }

  function usablePrice(value) {
    if (value == null) return '';
    const text = String(value).trim();
    if (!text || text === '—' || text === 'undefined' || text.toLowerCase() === 'nan') return '';
    return text;
  }

  function readPrice() {
    try {
      if (typeof state === 'undefined' || !state.pricesReady) return { status: 'pending' };
      const item = typeof findItem === 'function' ? findItem(FEATURED_POPUP.itemId) : null;
      const value = typeof priceText === 'function'
        ? priceText(FEATURED_POPUP.itemId, item)
        : (state.prices && state.prices.get(FEATURED_POPUP.itemId));
      const text = usablePrice(value);
      return text ? { status: 'ok', text } : { status: 'missing' };
    } catch (err) {
      return { status: 'missing' };
    }
  }

  function watchPrice() {
    const step = () => {
      priceTimer = 0;
      if (!priceEl || closing) return;
      const result = readPrice();
      if (result.status === 'ok') {
        priceEl.textContent = result.text;
        priceEl.hidden = false;
        return;
      }
      priceEl.hidden = true;
      priceEl.textContent = '';
      if (result.status === 'pending') priceTimer = window.setTimeout(step, 120);
    };
    step();
  }

  function lockPage() {
    if (locked) return;
    savedY = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.style.top = `-${savedY}px`;
    document.documentElement.classList.add('featured-popup-lock');
    document.body.classList.add('featured-popup-lock');
    locked = true;
  }

  function unlockPage() {
    if (!locked) return;
    document.documentElement.classList.remove('featured-popup-lock');
    document.body.classList.remove('featured-popup-lock');
    document.body.style.top = '';
    locked = false;
    const rootStyle = document.documentElement.style;
    const previous = rootStyle.scrollBehavior;
    rootStyle.scrollBehavior = 'auto';
    window.scrollTo(0, savedY || 0);
    rootStyle.scrollBehavior = previous;
  }

  function onKey(event) {
    if (!opened || closing || !root || root.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const nodes = [...root.querySelectorAll('button, a[href]')]
      .filter((node) => !node.hidden && node.getAttribute('aria-hidden') !== 'true');
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function build() {
    root = document.createElement('div');
    root.className = 'featured-popup-root';
    root.hidden = true;

    const backdrop = document.createElement('div');
    backdrop.className = 'featured-popup-backdrop';
    backdrop.addEventListener('click', () => close());

    const card = document.createElement('div');
    card.className = 'featured-popup-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'featured-popup-title');
    card.tabIndex = -1;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'featured-popup-close';
    closeBtn.setAttribute('aria-label', 'Kapat');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"></path></svg>';
    closeBtn.addEventListener('click', () => close());

    const scroll = document.createElement('div');
    scroll.className = 'featured-popup-scroll';

    const src = imageSource();
    if (src) {
      const media = document.createElement('div');
      media.className = 'featured-popup-media';
      media.hidden = true;
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      const showMedia = () => { media.hidden = false; };
      const dropMedia = () => {
        media.remove();
        card.classList.remove('featured-popup-card-has-media');
      };
      img.addEventListener('load', showMedia);
      img.addEventListener('error', dropMedia);
      img.src = src;
      media.appendChild(img);
      scroll.appendChild(media);
      card.classList.add('featured-popup-card-has-media');
      if (img.complete) {
        if (img.naturalWidth > 0) showMedia();
        else dropMedia();
      }
    }

    const body = document.createElement('div');
    body.className = 'featured-popup-body';

    const badge = document.createElement('p');
    badge.className = 'featured-popup-badge';
    badge.textContent = FEATURED_POPUP.badge || '';

    const title = document.createElement('h2');
    title.className = 'featured-popup-title';
    title.id = 'featured-popup-title';
    title.textContent = FEATURED_POPUP.title || '';

    const headline = document.createElement('p');
    headline.className = 'featured-popup-headline';
    headline.textContent = FEATURED_POPUP.headline || '';

    const description = document.createElement('p');
    description.className = 'featured-popup-desc';
    description.textContent = FEATURED_POPUP.description || '';

    const rule = document.createElement('div');
    rule.className = 'featured-popup-rule';
    rule.setAttribute('aria-hidden', 'true');

    priceEl = document.createElement('p');
    priceEl.className = 'featured-popup-price';
    priceEl.hidden = true;

    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'featured-popup-cta';
    cta.textContent = 'Ürünü İncele';
    cta.addEventListener('click', () => close(revealProduct));

    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'featured-popup-skip';
    skip.textContent = 'Menüye Geç';
    skip.addEventListener('click', () => close());

    if (badge.textContent) body.appendChild(badge);
    body.appendChild(title);
    if (headline.textContent) body.appendChild(headline);
    if (description.textContent) body.appendChild(description);
    body.appendChild(rule);
    body.appendChild(priceEl);
    body.appendChild(cta);
    body.appendChild(skip);
    scroll.appendChild(body);
    card.appendChild(closeBtn);
    card.appendChild(scroll);
    root.appendChild(backdrop);
    root.appendChild(card);
    document.body.appendChild(root);
    return card;
  }

  function open() {
    if (opened || alreadySeen()) return;
    opened = true;
    markSeen();
    focusBack = document.activeElement;
    const card = build();
    lockPage();
    root.hidden = false;
    document.addEventListener('keydown', onKey, true);
    root.getBoundingClientRect();
    window.requestAnimationFrame(() => {
      if (!root || closing) return;
      root.classList.add('is-in');
      card.focus({ preventScroll: true });
    });
    watchPrice();
  }

  function close(after) {
    if (!opened || closing) return;
    closing = true;
    if (priceTimer) window.clearTimeout(priceTimer);
    priceTimer = 0;
    if (root) root.classList.remove('is-in');
    window.setTimeout(() => {
      if (root) root.hidden = true;
      document.removeEventListener('keydown', onKey, true);
      unlockPage();
      if (focusBack && typeof focusBack.focus === 'function') {
        try { focusBack.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
      if (typeof after === 'function') after();
    }, reduceMotion() ? 0 : CLOSE_MS);
  }

  function revealProduct() {
    const catId = FEATURED_POPUP.categoryId;
    const itemId = FEATURED_POPUP.itemId;
    const search = document.getElementById('q');
    if (search) search.blur();
    if (typeof isFiltered === 'function' && isFiltered()) {
      state.filter = 'all';
      if (typeof clearQuery === 'function') clearQuery();
      if (typeof renderFilters === 'function') renderFilters();
      if (typeof renderMenu === 'function') renderMenu();
    }
    if (typeof setActiveCat === 'function' && catId) setActiveCat(catId);

    const escape = (value) => (window.CSS && CSS.escape ? CSS.escape(value) : String(value).replace(/"/g, ''));
    const card = document.querySelector(`#${escape(catId)} [data-open="${escape(itemId)}"]`);
    if (!card) {
      if (typeof scrollToId === 'function' && catId) scrollToId(catId);
      return;
    }

    const sticky = typeof stickyH === 'function' ? stickyH() : 0;
    const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - sticky - 10);
    const delta = Math.abs(top - (window.scrollY || 0));
    const instant = reduceMotion() || delta < 8;
    let highlighted = false;
    const arm = () => {
      if (highlighted || !card.isConnected) return;
      highlighted = true;
      card.classList.add('featured-popup-highlight');
      window.setTimeout(() => card.classList.remove('featured-popup-highlight'), HIGHLIGHT_MS);
    };
    const releaseSpy = () => {
      if (typeof state === 'undefined' || !state.spyLock) return;
      state.spyLock = false;
      if (typeof updateActive === 'function') updateActive();
    };

    if (typeof state !== 'undefined') state.spyLock = true;
    if (instant) {
      if (delta >= 8) window.scrollTo({ top, behavior: 'auto' });
      releaseSpy();
      arm();
      return;
    }
    window.scrollTo({ top, behavior: 'smooth' });
    const timer = window.setTimeout(() => {
      releaseSpy();
      arm();
    }, 1100);
    window.addEventListener('scrollend', () => {
      window.clearTimeout(timer);
      releaseSpy();
      arm();
    }, { once: true });
  }

  const boot = () => window.setTimeout(open, reduceMotion() ? 0 : OPEN_DELAY);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

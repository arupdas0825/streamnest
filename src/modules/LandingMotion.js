const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function splitIntoWords(element) {
  const words = [];
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            fragment.append(part);
          } else {
            const span = document.createElement('span');
            span.className = 'sn-word';
            span.textContent = part;
            fragment.append(span);
            words.push(span);
          }
        }
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };
  walk(element);
  return words;
}

export function initLandingMotion() {
  const root = document.getElementById('landing-screen');
  if (!root) return;

  const mast = root.querySelector('.sn-mast');
  const intro = root.querySelector('.sn-intro');
  const stage = root.querySelector('.sn-stage');
  const lobby = root.querySelector('.sn-booth');
  const manifesto = root.querySelector('[data-scroll-words]');
  const reveals = root.querySelectorAll('[data-reveal], [data-reveal-group]');

  root.querySelectorAll('[data-reveal-group]').forEach((group) => {
    [...group.children].forEach((child, index) => child.style.setProperty('--i', index));
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
    root.addEventListener('scroll', () => mast?.classList.toggle('is-scrolled', root.scrollTop > 12), { passive: true });
    return;
  }

  root.classList.add('sn-motion');
  const words = manifesto ? splitIntoWords(manifesto) : [];

  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    }
  }, { root, threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((el) => revealObserver.observe(el));

  // 0 when the element's top meets the viewport bottom, 1 when its bottom leaves the top.
  const viewProgress = (el) => {
    const rect = el.getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    const viewport = root.clientHeight;
    return clamp((rootRect.top + viewport - rect.top) / (viewport + rect.height));
  };

  let litCount = -1;
  let frame = 0;
  const update = () => {
    frame = 0;
    const scrollTop = root.scrollTop;
    mast?.classList.toggle('is-scrolled', scrollTop > 12);

    if (intro) root.style.setProperty('--sn-hero', clamp(scrollTop / (intro.offsetHeight + 160)).toFixed(3));

    if (stage) {
      const progress = viewProgress(stage);
      stage.style.setProperty('--p', progress.toFixed(3));
      stage.style.setProperty('--enter', clamp((progress - 0.12) / 0.3).toFixed(3));
    }

    if (lobby) lobby.style.setProperty('--p', viewProgress(lobby).toFixed(3));

    if (manifesto && words.length) {
      const rect = manifesto.getBoundingClientRect();
      const rootTop = root.getBoundingClientRect().top;
      const viewport = root.clientHeight;
      const start = rootTop + viewport * 0.85;
      const end = rootTop + viewport * 0.35 - rect.height;
      const progress = clamp((start - rect.top) / (start - end));
      const nextCount = Math.round(progress * words.length);
      if (nextCount !== litCount) {
        words.forEach((word, index) => word.classList.toggle('is-lit', index < nextCount));
        litCount = nextCount;
      }
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  root.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
}

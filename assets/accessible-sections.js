/* Adds the slider and the arrows. Every link and answer works without this file. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const define = (name, setup) => {
  if (customElements.get(name)) return;
  customElements.define(name, class extends HTMLElement {
    connectedCallback() {
      if (this.ready) return;
      this.ready = true;
      setup(this);
    }
  });
};

define('acs-size-slider', (el) => {
  const slider = el.querySelector('input[type="range"]');
  const number = el.querySelector('[data-number]');
  const sizes = [...el.querySelectorAll('[data-size]')];
  if (!sizes.length) return;
  const show = () => {
    const value = Number(slider.value);
    const at = Math.max(0, sizes.findLastIndex((size) => value >= Number(size.dataset.from)));
    number.textContent = value;
    // Screen readers read this as the slider moves, so no separate announcement is needed
    slider.setAttribute('aria-valuetext', `${value} ${el.dataset.unit}, ${sizes[at].dataset.name}`);
    sizes.forEach((size, i) => { size.hidden = i !== at; });
  };
  el.querySelector('[data-tool]').hidden = false;
  slider.addEventListener('input', show);
  // The Back button can restore an old slider position
  addEventListener('pageshow', show);
  show();
});

define('acs-photo-strip', (el) => {
  const row = el.querySelector('[data-row]');
  const nav = el.querySelector('[data-nav]');
  const [back, next] = nav.querySelectorAll('button');
  const mark = () => {
    const max = row.scrollWidth - row.clientWidth;
    nav.hidden = max < 4;
    // aria-disabled, not disabled: a disabled button would drop keyboard focus at each end
    back.setAttribute('aria-disabled', row.scrollLeft < 4);
    next.setAttribute('aria-disabled', row.scrollLeft > max - 4);
  };
  nav.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    row.scrollBy({ left: Number(button.dataset.step) * row.clientWidth * 0.8, behavior: calm.matches ? 'instant' : 'smooth' });
  });
  row.addEventListener('scroll', mark, { passive: true });
  new ResizeObserver(mark).observe(row);
  mark();
});

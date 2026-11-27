const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation-links');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.querySelector('.header').addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    let stagger = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (target.classList.contains('motion-item')) {
        target.style.setProperty('--reveal-delay', Math.min(stagger++, 4) * 75 + 'ms');
      }
      target.classList.add('is-visible');
      observer.unobserve(target);
    }
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal, .motion-item').forEach(section => observer.observe(section));
}

const galleryDialog = document.querySelector('.gallery-dialog');
if (galleryDialog && typeof galleryDialog.showModal === 'function') {
  const images = [...document.querySelectorAll('[data-gallery-image]')];
  const enlarged = galleryDialog.querySelector('img');
  const position = galleryDialog.querySelector('[data-gallery-position]');
  const previous = galleryDialog.querySelector('[data-gallery-previous]');
  const next = galleryDialog.querySelector('[data-gallery-next]');
  let current = 0;
  let opener;

  function showImage(index) {
    current = (index + images.length) % images.length;
    const image = images[current];
    enlarged.alt = image.querySelector('img').alt;
    enlarged.src = image.href;
    position.textContent = (current + 1) + ' of ' + images.length;
  }

  images.forEach((image, index) => {
    image.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = image;
      showImage(index);
      galleryDialog.showModal();
    });
  });
  previous.hidden = next.hidden = images.length < 2;
  previous.addEventListener('click', () => showImage(current - 1));
  next.addEventListener('click', () => showImage(current + 1));
  galleryDialog.querySelector('[data-gallery-close]').addEventListener('click', () => galleryDialog.close());
  galleryDialog.addEventListener('close', () => opener?.focus());
  galleryDialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showImage(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
}

const filmMotion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !filmMotion.matches) {
  const pausedOffscreen = new WeakSet();
  const started = new WeakSet();
  const filmObserver = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= 0.25) {
        // Leave a film alone if the visitor paused it themselves.
        if (filmMotion.matches || (started.has(target) && !pausedOffscreen.has(target))) continue;
        started.add(target);
        pausedOffscreen.delete(target);
        target.muted = true;
        target.play().catch(() => started.delete(target));
      } else if (!target.paused) {
        pausedOffscreen.add(target);
        target.pause();
      }
    }
  }, { threshold: [0, 0.25] });
  document.querySelectorAll('[data-film-autoplay]').forEach(video => filmObserver.observe(video));
}

// Keep the footage clean: swap the native control bar for a play/pause button.
document.querySelectorAll('.film-card').forEach(card => {
  const video = card.querySelector('video');
  const toggle = card.querySelector('.film-toggle');
  const name = card.querySelector('h3').textContent;
  function update() {
    const action = video.paused ? 'Play' : 'Pause';
    toggle.textContent = action + ' film';
    toggle.setAttribute('aria-label', action + ' ' + name + ' video');
  }
  function playOrPause() {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }
  const progress = document.createElement('div');
  progress.className = 'film-progress';
  progress.setAttribute('aria-hidden', 'true');
  card.querySelector('.film-stage').after(progress);
  video.addEventListener('timeupdate', () => {
    if (video.duration) progress.style.setProperty('--played', video.currentTime / video.duration);
  });
  video.controls = false;
  toggle.hidden = false;
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  video.addEventListener('click', playOrPause);
  toggle.addEventListener('click', playOrPause);
  update();
});

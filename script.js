/* =========================================================
   Shourya Sinha — Vibe Coder
   Theme, navigation, glass interactions and form handling
   ========================================================= */
'use strict';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   1. Theme
   --------------------------------------------------------- */
const themeToggle = document.querySelector('[data-theme-toggle]');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);

  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#0b0b10' : '#f8f4ec');
  }
  if (themeToggle) {
    themeToggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
  }
}

applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

themeToggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem('theme', next);
  } catch (error) {
    /* Storage can be unavailable; the theme still works for this session. */
  }
});

/* ---------------------------------------------------------
   2. Clickable portrait stack
   --------------------------------------------------------- */
const photoCards = [...document.querySelectorAll('[data-photo-card]')];
const photoPositions = ['card-back', 'card-middle', 'card-front'];
let photoStackOrder = [...photoCards];
let selectedPhoto = null;

function updatePhotoStack() {
  photoStackOrder.forEach((card, index) => {
    card.classList.remove(...photoPositions);
    card.classList.add(photoPositions[index]);
    const isSelected = card === selectedPhoto;
    card.classList.toggle('is-picked', isSelected);
    card.setAttribute('aria-pressed', String(isSelected));
  });
}

photoCards.forEach((card) => {
  card.addEventListener('click', () => {
    if (card === selectedPhoto) {
      selectedPhoto = null;
    } else {
      photoStackOrder = photoStackOrder.filter((photo) => photo !== card);
      photoStackOrder.push(card);
      selectedPhoto = card;
    }
    updatePhotoStack();
  });
});

/* ---------------------------------------------------------
   3. Mobile navigation
   --------------------------------------------------------- */
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');

function closeNav() {
  if (!navToggle || !navLinks) return;
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Open menu');
  navLinks.classList.remove('open');
  document.body.style.overflow = '';
}

navToggle?.addEventListener('click', () => {
  const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!isOpen));
  navToggle.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
  navLinks.classList.toggle('open', !isOpen);
  document.body.style.overflow = isOpen ? '' : 'hidden';
});

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeNav);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNav();
});

document.addEventListener('click', (event) => {
  if (!navLinks || !navToggle) return;
  if (!navLinks.classList.contains('open')) return;
  if (!navLinks.contains(event.target) && !navToggle.contains(event.target)) {
    closeNav();
  }
});

window.matchMedia('(min-width: 761px)').addEventListener('change', (event) => {
  if (event.matches) closeNav();
});

/* ---------------------------------------------------------
   4. Header state + back to top
   --------------------------------------------------------- */
const header = document.getElementById('site-header');
const toTop = document.getElementById('to-top');
let ticking = false;

function onScroll() {
  const y = window.scrollY;
  header?.classList.toggle('scrolled', y > 8);
  toTop?.classList.toggle('show', y > 600);
  ticking = false;
}

window.addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true }
);

onScroll();

toTop?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
});

/* ---------------------------------------------------------
   5. Reveal on scroll
   --------------------------------------------------------- */
const revealItems = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('visible'));
}

/* ---------------------------------------------------------
   6. Active navigation link
   --------------------------------------------------------- */
const sections = document.querySelectorAll('main section[id]');
const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');

function setActiveLink(id) {
  navAnchors.forEach((link) => {
    link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
  });
}

if ('IntersectionObserver' in window && sections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    },
    { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
  );

  sections.forEach((section) => sectionObserver.observe(section));
}

/* ---------------------------------------------------------
   7. Toast + copy email
   --------------------------------------------------------- */
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }

  return new Promise((resolve, reject) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand('copy');
      resolve();
    } catch (error) {
      reject(error);
    } finally {
      document.body.removeChild(textarea);
    }
  });
}

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await copyText(button.dataset.copy);
      showToast('Email copied to clipboard');
    } catch (error) {
      showToast('Could not copy — please copy it manually');
    }
  });
});

/* ---------------------------------------------------------
   8. Contact form
   The site is static, so submitting opens the visitor's email
   client with the message pre-filled. Swap this for a fetch()
   call to Formspree / your API when you have a backend.
   --------------------------------------------------------- */
const form = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getErrorElement(field) {
  let error = field.querySelector('.field-error');
  if (!error) {
    error = document.createElement('span');
    error.className = 'field-error';
    field.appendChild(error);
  }
  return error;
}

function setFieldError(input, message) {
  const field = input.closest('.field');
  if (!field) return;
  const error = getErrorElement(field);

  field.classList.toggle('invalid', Boolean(message));
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  error.textContent = message || '';
}

function validateForm() {
  const name = form.elements.name;
  const email = form.elements.email;
  const message = form.elements.message;
  let firstInvalid = null;

  const checks = [
    [name, name.value.trim().length >= 2, 'Please enter your name.'],
    [email, emailPattern.test(email.value.trim()), 'Please enter a valid email address.'],
    [message, message.value.trim().length >= 10, 'Please write at least 10 characters.']
  ];

  checks.forEach(([input, valid, errorText]) => {
    setFieldError(input, valid ? '' : errorText);
    if (!valid && !firstInvalid) firstInvalid = input;
  });

  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

form?.querySelectorAll('input, textarea').forEach((input) => {
  input.addEventListener('input', () => setFieldError(input, ''));
});

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!formStatus) return;

  formStatus.classList.remove('ok', 'err');

  if (!validateForm()) {
    formStatus.textContent = 'Please fix the highlighted fields and try again.';
    formStatus.classList.add('err');
    return;
  }

  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const message = form.elements.message.value.trim();

  const body = `Hi Shourya,\n\n${message}\n\n— ${name}\n${email}`;
  const mailto = `mailto:shouryasinha.ai@gmail.com?subject=${encodeURIComponent('A project for you')}&body=${encodeURIComponent(body)}`;

  formStatus.classList.add('ok');
  formStatus.textContent = 'Opening your email app… If nothing happens, email shouryasinha.ai@gmail.com directly.';

  window.location.href = mailto;
  form.reset();
});

/* ---------------------------------------------------------
   9. Subtle orb parallax
   --------------------------------------------------------- */
const hero = document.getElementById('home');
const orbStage = document.getElementById('orb-stage');
const finePointer = window.matchMedia('(pointer: fine)').matches;

if (hero && orbStage && !reduceMotion && finePointer) {
  let frame = null;

  hero.addEventListener('pointermove', (event) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      orbStage.style.setProperty('--tx', `${(x * 16).toFixed(2)}px`);
      orbStage.style.setProperty('--ty', `${(y * 16).toFixed(2)}px`);
      frame = null;
    });
  });

  hero.addEventListener('pointerleave', () => {
    orbStage.style.setProperty('--tx', '0px');
    orbStage.style.setProperty('--ty', '0px');
  });
}

/* ---------------------------------------------------------
   10. Footer year
   --------------------------------------------------------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* ---------------------------------------------------------
   11. Live watery background — blobs + spotlight follow cursor
   --------------------------------------------------------- */
document.addEventListener('mousemove', (event) => {
  const x = (event.clientX / Math.max(window.innerWidth, 1)) * 100;
  const y = (event.clientY / Math.max(window.innerHeight, 1)) * 100;
  root.style.setProperty('--mx', `${x}%`);
  root.style.setProperty('--my', `${y}%`);
});

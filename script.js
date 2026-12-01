'use strict';

/* Mobile navigation */
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');

function closeNav() {
  if (!navToggle || !navLinks) return;
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Open menu');
  navLinks.classList.remove('open');
}

navToggle?.addEventListener('click', () => {
  const open = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!open));
  navToggle.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
  navLinks?.classList.toggle('open', !open);
});

navLinks?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNav();
});
document.addEventListener('click', (event) => {
  if (navLinks?.classList.contains('open') && !navLinks.contains(event.target) && !navToggle?.contains(event.target)) closeNav();
});
window.matchMedia('(min-width: 851px)').addEventListener('change', (event) => {
  if (event.matches) closeNav();
});

/* Active section indicator and gentle entrance motion */
const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
const sections = document.querySelectorAll('main section[id]');
function setActiveLink(id) {
  navAnchors.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
}

if ('IntersectionObserver' in window && sections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveLink(entry.target.id);
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  sections.forEach((section) => sectionObserver.observe(section));

  const revealItems = document.querySelectorAll('.section-heading, .about-grid, .interest-item, .work-panel, .contact-panel');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
  revealItems.forEach((item) => {
    item.classList.add('reveal');
    revealObserver.observe(item);
  });
}

/* Footer year */
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

/* Copy email address */
const toast = document.getElementById('toast');
let toastTimer;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

async function copyEmail() {
  const email = 'shouryasinha.ai@gmail.com';
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
    } else {
      const field = document.createElement('textarea');
      field.value = email;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    showToast('Email copied to clipboard');
  } catch (error) {
    showToast('Please copy shouryasinha.ai@gmail.com');
  }
}

document.querySelectorAll('[data-copy-email]').forEach((button) => button.addEventListener('click', copyEmail));

/* Install the website as a web app where supported; keep instructions available elsewhere. */
let installPrompt = null;
const installButton = document.querySelector('[data-install]');
const installDialog = document.getElementById('install-dialog');
const installHelp = document.querySelector('[data-install-help]');
const installStateKey = 'cadencea-installed';
const standaloneMode = window.matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)');
let installedInThisSession = false;

function isStandaloneApp() {
  return standaloneMode.matches || window.navigator.standalone === true;
}

function hasSavedInstallState() {
  try {
    return window.localStorage.getItem(installStateKey) === 'true';
  } catch (error) {
    return false;
  }
}

function updateInstallButton() {
  if (installButton) installButton.hidden = isStandaloneApp() || installedInThisSession || hasSavedInstallState();
}

updateInstallButton();
if (typeof standaloneMode.addEventListener === 'function') {
  standaloneMode.addEventListener('change', updateInstallButton);
} else {
  standaloneMode.addListener?.(updateInstallButton);
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  installedInThisSession = false;
  try {
    window.localStorage.removeItem(installStateKey);
  } catch (error) {
    /* Keep installation available when browser storage is disabled. */
  }
  updateInstallButton();
});

installButton?.addEventListener('click', async () => {
  if (isStandaloneApp() || hasSavedInstallState()) {
    updateInstallButton();
    showToast('Cadencea is already installed on this device');
    return;
  }

  if (installPrompt) {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') showToast('Cadencea is being installed');
    installPrompt = null;
    return;
  }

  if (installHelp && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    installHelp.textContent = 'On iPhone or iPad, tap Share, then choose “Add to Home Screen” to save Cadencea.';
  } else {
    installHelp.textContent = 'Open your browser menu and choose “Install Cadencea” or “Add to Home Screen” to save the site on this device.';
  }
  installDialog?.showModal();
});

document.querySelectorAll('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => installDialog?.close());
});
installDialog?.addEventListener('click', (event) => {
  if (event.target === installDialog) installDialog.close();
});
window.addEventListener('appinstalled', () => {
  installedInThisSession = true;
  try {
    window.localStorage.setItem(installStateKey, 'true');
  } catch (error) {
    /* Standalone mode detection still hides the button in the installed app. */
  }
  updateInstallButton();
  showToast('Cadencea is ready to use offline');
});

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {
      /* The page stays usable if offline installation is unavailable. */
    });
  });
}

'use strict';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReducedMotion = () => reducedMotionQuery.matches;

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
  if (navLinks?.classList.contains('open') && !navLinks.contains(event.target) && !navToggle?.contains(event.target)) {
    closeNav();
  }
});
window.matchMedia('(min-width: 851px)').addEventListener('change', (event) => {
  if (event.matches) closeNav();
});

/* GPU-composited sliding indicator for primary nav */
const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
const navIndicator = document.querySelector('.nav-indicator');
const sections = document.querySelectorAll('main section[id]');

function positionIndicator(indicator, target) {
  if (!indicator) return;
  if (!target) {
    indicator.classList.remove('is-visible');
    return;
  }
  const x = target.offsetLeft;
  const w = target.offsetWidth;
  indicator.style.transform = `translateX(${x}px) scaleX(${w})`;
  indicator.classList.add('is-visible');
}

function getActiveAnchor() {
  return navAnchors.find((link) => link.classList.contains('is-active')) || null;
}

function setActiveLink(id) {
  navAnchors.forEach((link) => {
    link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
  });
  positionIndicator(navIndicator, getActiveAnchor());
}

if (navLinks && navIndicator) {
  navAnchors.forEach((link) => {
    link.addEventListener('mouseenter', () => positionIndicator(navIndicator, link));
    link.addEventListener('focus', () => positionIndicator(navIndicator, link));
  });
  navLinks.addEventListener('mouseleave', () => positionIndicator(navIndicator, getActiveAnchor()));
  window.addEventListener('resize', () => positionIndicator(navIndicator, getActiveAnchor()), { passive: true });
}

if ('IntersectionObserver' in window && sections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveLink(entry.target.id);
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  sections.forEach((section) => sectionObserver.observe(section));
}

/* One-time scroll reveals */
const revealItems = document.querySelectorAll('.reveal');
if (revealItems.length) {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  }
}

/* Cadei interactive mode preview */
const modeData = {
  writing: {
    user: 'I want my portfolio to feel calmer. Where should I start?',
    intro: 'Start with hierarchy before decoration. Three changes make the biggest difference:',
    items: [
      'One clear statement at the top',
      'Generous spacing between sections',
      'A single, obvious primary action'
    ],
    followup: 'That gives me a clear starting point.'
  },
  coding: {
    user: 'Why is this sticky header flickering when scrolling on mobile?',
    intro: 'Check for non-composited animations or nested overflow containers. Usually it comes down to:',
    items: [
      'Animating top/left/height instead of transform',
      'overflow-x: hidden on html instead of body',
      'Missing will-change or heavy blur over large areas'
    ],
    followup: 'Switched to transform and it is smooth now.'
  },
  reasoning: {
    user: 'Should we store guest chats locally or clear them on refresh?',
    intro: 'Weigh predictability against convenience. Clearing on refresh is better when:',
    items: [
      'Users expect guest sessions to leave no trace',
      'Shared devices might expose prior prompts',
      'Signed-in accounts already handle synced history'
    ],
    followup: 'Makes sense — keep guest mode temporary.'
  }
};

const modeTabs = Array.from(document.querySelectorAll('[data-mode]'));
const tabIndicator = document.querySelector('.cadei-tab-indicator');
const previewThread = document.querySelector('[data-preview-thread]');
const previewUser = document.querySelector('[data-preview-user]');
const previewIntro = document.querySelector('[data-preview-reply-intro]');
const previewList = document.querySelector('[data-preview-list]');
const previewFollowup = document.querySelector('[data-preview-followup]');

function updateTabIndicator() {
  const activeTab = modeTabs.find((tab) => tab.classList.contains('is-active'));
  if (!tabIndicator || !activeTab) return;
  tabIndicator.style.transform = `translateX(${activeTab.offsetLeft}px) scaleX(${activeTab.offsetWidth})`;
}

function applyModeContent(mode) {
  const data = modeData[mode];
  if (!data || !previewUser || !previewIntro || !previewList || !previewFollowup) return;
  previewUser.textContent = data.user;
  previewIntro.textContent = data.intro;
  previewList.textContent = '';
  data.items.forEach((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    previewList.appendChild(li);
  });
  previewFollowup.textContent = data.followup;
}

if (modeTabs.length && previewThread) {
  updateTabIndicator();
  window.addEventListener('resize', updateTabIndicator, { passive: true });
  let swapTimer;

  modeTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-mode');
      if (!mode || tab.classList.contains('is-active')) return;

      modeTabs.forEach((btn) => {
        const isCurrent = btn === tab;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });
      updateTabIndicator();

      clearTimeout(swapTimer);
      if (prefersReducedMotion()) {
        applyModeContent(mode);
        return;
      }

      previewThread.classList.add('is-updating');
      swapTimer = setTimeout(() => {
        applyModeContent(mode);
        requestAnimationFrame(() => previewThread.classList.remove('is-updating'));
      }, 130);
    });

    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = modeTabs[(index + delta + modeTabs.length) % modeTabs.length];
      next.focus();
      next.click();
    });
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
  } else if (installHelp) {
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

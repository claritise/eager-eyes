import { createElement, Minus, Plus, Pause, Play } from 'lucide';

const intervalNumber = document.getElementById('interval-number');
const statusEl = document.getElementById('status');
const countdownEl = document.getElementById('countdown');
const btnMinus = document.getElementById('btn-minus');
const btnPlus = document.getElementById('btn-plus');
const btnToggle = document.getElementById('btn-toggle');

let currentInterval = 20;
let isRunning = true;
let countdownTimer = null;

function renderToggleIcon() {
  btnToggle.innerHTML = '';
  const icon = createElement(isRunning ? Pause : Play);
  btnToggle.appendChild(icon);
}

function formatSeconds(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

async function updateCountdown() {
  const remaining = await window.eagerEyes.getRemainingSeconds();
  countdownEl.textContent = isRunning ? formatSeconds(remaining) : '';
}

function startCountdownPolling() {
  stopCountdownPolling();
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);
}

function stopCountdownPolling() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function renderAll() {
  intervalNumber.textContent = currentInterval;
  statusEl.textContent = isRunning ? 'RUNNING' : 'PAUSED';
  renderToggleIcon();
  if (isRunning) {
    startCountdownPolling();
  } else {
    stopCountdownPolling();
    countdownEl.textContent = '';
  }
}

// Populate button icons
btnMinus.appendChild(createElement(Minus));
btnPlus.appendChild(createElement(Plus));
renderToggleIcon();

// --- Event handlers ---

btnMinus.addEventListener('click', async () => {
  currentInterval = await window.eagerEyes.setInterval(currentInterval - 1);
  renderAll();
});

btnPlus.addEventListener('click', async () => {
  currentInterval = await window.eagerEyes.setInterval(currentInterval + 1);
  renderAll();
});

btnToggle.addEventListener('click', async () => {
  isRunning = await window.eagerEyes.toggleTimer();
  renderAll();
});

// --- Init: sync state from main process ---

async function init() {
  currentInterval = await window.eagerEyes.getInterval();
  isRunning = await window.eagerEyes.getTimerStatus();
  renderAll();
}

init();

// Re-sync every time the window becomes visible, stop polling when hidden
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    init();
  } else {
    stopCountdownPolling();
  }
});

// NicoStop Core Logic

// Constants
const BASE_GOAL_MINUTES = 60;
const STORAGE_KEY = 'nicostop_data';

// State
let appState = {
    startDate: Date.now(), // When the user first started using the app
    smokeHistory: [],      // Array of timestamps
};

// DOM Elements
const timerDisplay = document.getElementById('timer-display');
const progressCircle = document.getElementById('progress-circle');
const goalDisplay = document.getElementById('goal-display');
const countDisplay = document.getElementById('count-display');
const smokeBtn = document.getElementById('smoke-btn');
const historyList = document.getElementById('history-list');
const currentDateEl = document.getElementById('current-date');

// Progress Ring Setup
const radius = progressCircle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
progressCircle.style.strokeDashoffset = circumference;

// Initialization
function init() {
    loadState();
    setupDate();
    updateUI();

    // Start Timer Loop
    setInterval(updateTimer, 1000);

    // Event Listeners
    smokeBtn.addEventListener('click', handleSmoke);
}

function loadState() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        appState = JSON.parse(stored);
    } else {
        saveState();
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function setupDate() {
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('nl-NL', options);
    // Capitalize first letter
    currentDateEl.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
}

function getDailyGoalMinutes() {
    const now = Date.now();
    const daysSinceStart = Math.floor((now - appState.startDate) / (1000 * 60 * 60 * 24));
    return BASE_GOAL_MINUTES + daysSinceStart;
}

function getLastSmokeTime() {
    if (appState.smokeHistory.length === 0) return appState.startDate;
    return appState.smokeHistory[appState.smokeHistory.length - 1];
}

function handleSmoke() {
    const now = Date.now();
    appState.smokeHistory.push(now);
    saveState();
    updateUI();

    // Button Feedback Animation
    smokeBtn.classList.add('clicked');
    setTimeout(() => smokeBtn.classList.remove('clicked'), 200);
}

function updateTimer() {
    const lastSmoke = getLastSmokeTime();
    const now = Date.now();
    const diff = now - lastSmoke;

    // Format Time
    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);

    const formatted =
        `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    timerDisplay.textContent = formatted;

    // Update Progress Ring
    updateProgressRing(diff);

    // Update Realtime Clock
    const clockDate = new Date();
    const clockStr = clockDate.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('realtime-clock').textContent = clockStr;
}

function updateProgressRing(currentDiffMs) {
    const goalMinutes = getDailyGoalMinutes();
    const goalMs = goalMinutes * 60 * 1000;

    // Calculate percentage (capped at 100%)
    let percent = currentDiffMs / goalMs;
    if (percent > 1) percent = 1;

    const offset = circumference - (percent * circumference);
    progressCircle.style.strokeDashoffset = offset;

    // Color Logic: Red if < 50%, Orange if < 80%, Green if >= 100%
    if (percent >= 1) {
        progressCircle.style.stroke = '#00f260'; // Neon Green
    } else if (percent > 0.5) {
        progressCircle.style.stroke = '#f59e0b'; // Orange
    } else {
        progressCircle.style.stroke = '#ef4444'; // Red
    }
}

function updateUI() {
    // Update Stats
    const goal = getDailyGoalMinutes();
    goalDisplay.textContent = `${goal} min`;
    countDisplay.textContent = appState.smokeHistory.length;

    // Update History List
    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = '';

    // Show last 5 entries in reverse order
    const recent = [...appState.smokeHistory].reverse().slice(0, 5);

    if (recent.length === 0) {
        historyList.innerHTML = '<li class="empty-state">Nog geen data... begin nu!</li>';
        return;
    }

    const now = Date.now();

    recent.forEach((timestamp, index) => {
        const li = document.createElement('li');
        const date = new Date(timestamp);
        const timeStr = date.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });

        // Calculate interval from previous smoke (if available)
        // Note: 'recent' is reversed, so 'index + 1' in recent corresponds to previous in time
        // Actually, let's look at the full array for accurate intervals
        const realIndex = appState.smokeHistory.indexOf(timestamp);
        let intervalText = '';

        if (realIndex > 0) {
            const prevTime = appState.smokeHistory[realIndex - 1];
            const diffMin = Math.round((timestamp - prevTime) / (1000 * 60));
            intervalText = `(${diffMin}m gewacht)`;
        } else {
            intervalText = '(Eerste data)';
        }

        li.innerHTML = `<span>${timeStr}</span> <span style="color: #94a3b8; font-size: 0.8em;">${intervalText}</span>`;
        historyList.appendChild(li);
    });
}

// Start App
init();

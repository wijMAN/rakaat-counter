const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const countEl = document.getElementById('count');
const statusEl = document.getElementById('status');

const panel = document.getElementById('panel');
const gear = document.getElementById('gear');
const thresholdInput = document.getElementById('threshold');
const hysteresisInput = document.getElementById('hysteresis');
const thresholdVal = document.getElementById('thresholdVal');
const hysteresisVal = document.getElementById('hysteresisVal');

const recStartBtn = document.getElementById('recStart');
const recEndBtn = document.getElementById('recEnd');
const recBadge = document.getElementById('recBadge');
const countdownEl = document.getElementById('countdown');
const summary = document.getElementById('summary');
const appCountOut = document.getElementById('appCountOut');
const actualInput = document.getElementById('actualCount');
const resultEl = document.getElementById('result');
const historyEl = document.getElementById('history');

const DEFAULTS = { threshold: 150, hysteresis: 15 };
const STORAGE_KEY = 'rakaatSettings';
const SESSIONS_KEY = 'rakaatSessions';

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.threshold === 'number' && typeof saved.hysteresis === 'number') {
      return saved;
    }
  } catch (e) {}
  return { ...DEFAULTS };
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {}
}

function loadSessions() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSIONS_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (e) {}
  return [];
}

function saveSessions() {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (e) {}
}

const settings = loadSettings();
const sessions = loadSessions();
let state = 'STANDING';
let count = 0;
let manualRukuCount = 0;

// रिकॉर्ड मोड की स्थिति
let recording = false;
let recordStartCount = 0;
let lastSessionCount = 0;

function syncPanelUI() {
  thresholdInput.value = settings.threshold;
  hysteresisInput.value = settings.hysteresis;
  thresholdVal.textContent = settings.threshold;
  hysteresisVal.textContent = settings.hysteresis;
}
syncPanelUI();

gear.addEventListener('click', () => { panel.style.display = 'block'; });
document.getElementById('closePanel').addEventListener('click', () => { panel.style.display = 'none'; });

thresholdInput.addEventListener('input', () => {
  settings.threshold = Number(thresholdInput.value);
  thresholdVal.textContent = settings.threshold;
  saveSettings();
});

hysteresisInput.addEventListener('input', () => {
  settings.hysteresis = Number(hysteresisInput.value);
  hysteresisVal.textContent = settings.hysteresis;
  saveSettings();
});

document.getElementById('markRuku').addEventListener('click', () => {
  manualRukuCount++;
  statusEl.textContent = `आपकी गिनती (हाथ से): ${manualRukuCount} | ऐप की गिनती: ${count}`;
});

document.getElementById('resetCount').addEventListener('click', () => {
  if (recording) {
    statusEl.textContent = 'रिकॉर्डिंग के दौरान गिनती रीसेट नहीं होगी';
    return;
  }
  count = 0;
  manualRukuCount = 0;
  state = 'STANDING';
  countEl.textContent = 'रकात: 0';
});

document.getElementById('resetDefaults').addEventListener('click', () => {
  Object.assign(settings, DEFAULTS);
  syncPanelUI();
  saveSettings();
});

// रिकॉर्ड शुरू: 5 सेकंड की उलटी गिनती, फिर कैप्चर
recStartBtn.addEventListener('click', () => {
  if (recording || countdownEl.style.display === 'flex') return;
  let left = 5;
  countdownEl.style.display = 'flex';
  countdownEl.textContent = left;
  const timer = setInterval(() => {
    left--;
    if (left > 0) {
      countdownEl.textContent = left;
    } else {
      clearInterval(timer);
      countdownEl.style.display = 'none';
      recording = true;
      recordStartCount = count;
      recStartBtn.style.display = 'none';
      recEndBtn.style.display = 'block';
      recBadge.style.display = 'block';
      statusEl.textContent = 'रिकॉर्डिंग चालू है';
    }
  }, 1000);
});

// नमाज़ खत्म: सारांश दिखाएँ
recEndBtn.addEventListener('click', () => {
  recording = false;
  lastSessionCount = count - recordStartCount;
  recEndBtn.style.display = 'none';
  recBadge.style.display = 'none';
  recStartBtn.style.display = 'block';

  appCountOut.textContent = lastSessionCount;
  actualInput.value = '';
  resultEl.textContent = '';
  renderHistory();
  summary.style.display = 'block';
});

document.getElementById('closeSummary').addEventListener('click', () => {
  summary.style.display = 'none';
});

document.getElementById('saveSession').addEventListener('click', () => {
  const actual = Number(actualInput.value);
  if (!actual || actual < 1) {
    resultEl.textContent = 'असल रकात की संख्या लिखें';
    return;
  }

  const diff = lastSessionCount - actual;
  const sign = diff > 0 ? `+${diff}` : `${diff}`;
  sessions.push({
    date: new Date().toLocaleString('hi-IN'),
    app: lastSessionCount,
    actual: actual,
    diff: diff,
    threshold: settings.threshold,
    hysteresis: settings.hysteresis
  });
  saveSessions();

  let tip = '';
  if (diff === 0) {
    tip = 'गिनती बिल्कुल सही रही।';
  } else if (diff > 0) {
    tip = 'ऐप ज़्यादा गिन रहा है। रुकू कोण थोड़ा कम करके देखें।';
  } else {
    tip = 'ऐप कम गिन रहा है। रुकू कोण थोड़ा बढ़ाकर देखें।';
  }

  resultEl.textContent = `ऐप ने ${lastSessionCount} गिने, असल ${actual}, अंतर ${sign}। ${tip}`;
  renderHistory();
  actualInput.value = '';
});

function renderHistory() {
  if (sessions.length === 0) {
    historyEl.textContent = 'अभी कोई सेव नमाज़ नहीं है।';
    return;
  }
  const last = sessions.slice(-5).reverse();
  historyEl.innerHTML = '<b>पिछली नमाज़ें:</b><br>' + last.map(s =>
    `${s.date}: ऐप ${s.app}, असल ${s.actual}, अंतर ${s.diff > 0 ? '+' : ''}${s.diff} (सीमा ${s.threshold}°, हिस्टेरिसिस ${s.hysteresis}°)`
  ).join('<br>');
}

function angle(a, b, c) {
  const abx = a.x - b.x, aby = a.y - b.y;
  const cbx = c.x - b.x, cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby) + 1e-6;
  return Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180 / Math.PI;
}

const pose = new Pose({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
});

pose.setOptions({
  modelComplexity: 1,
  smoothLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

pose.onResults((results) => {
  if (canvas.width !== video.videoWidth) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

  if (results.poseLandmarks) {
    drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, { color: '#00FF00', lineWidth: 3 });
    drawLandmarks(ctx, results.poseLandmarks, { color: '#FF0000', radius: 4 });

    const lm = results.poseLandmarks;
    const visible = lm[12].visibility > 0.5 && lm[24].visibility > 0.5 && lm[26].visibility > 0.5;

    if (visible) {
      const ang = angle(lm[12], lm[24], lm[26]);

      if (state === 'STANDING' && ang < settings.threshold) {
        state = 'RUKU';
      } else if (state === 'RUKU' && ang > settings.threshold + settings.hysteresis) {
        state = 'STANDING';
        count++;
        countEl.textContent = `रकात: ${count}`;
      }

      if (recording) {
        statusEl.textContent = `रिकॉर्ड: ${count - recordStartCount} रुकू | कोण: ${Math.round(ang)}°`;
      } else {
        statusEl.textContent = `कोण: ${Math.round(ang)}° | सीमा: ${settings.threshold}° | ${state === 'RUKU' ? 'रुकू' : 'खड़े'}`;
      }
    } else {
      statusEl.textContent = 'शरीर पूरा दिखने दें (साइड से खड़े हों)';
    }
  }

  ctx.restore();
});

const camera = new Camera(video, {
  onFrame: async () => {
    await pose.send({ image: video });
  },
  width: 640,
  height: 480
});

camera.start()
  .then(() => { statusEl.textContent = 'तैयार है, नमाज़ शुरू करें'; })
  .catch(() => { statusEl.textContent = 'कैमरा की अनुमति दें'; });
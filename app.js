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

const DEFAULTS = { threshold: 150, hysteresis: 15 };
const STORAGE_KEY = 'rakaatSettings';

// सेव की हुई सेटिंग्स पढ़ें, न हों तो डिफ़ॉल्ट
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

const settings = loadSettings();
let state = 'STANDING';
let count = 0;

// स्लाइडर को मौजूदा वैल्यू दिखाएँ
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

document.getElementById('resetCount').addEventListener('click', () => {
  count = 0;
  state = 'STANDING';
  countEl.textContent = 'रकात: 0';
});

document.getElementById('resetDefaults').addEventListener('click', () => {
  Object.assign(settings, DEFAULTS);
  syncPanelUI();
  saveSettings();
});

// तीन बिंदुओं (a, b, c) के बीच b पर बना कोण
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

    // दायाँ पक्ष: shoulder(12), hip(24), knee(26)
    const lm = results.poseLandmarks;
    const visible = lm[12].visibility > 0.5 && lm[24].visibility > 0.5 && lm[26].visibility > 0.5;

    if (visible) {
      const ang = angle(lm[12], lm[24], lm[26]);

      // हर फ़्रेम पर ताज़ा सेटिंग्स इस्तेमाल होती हैं
      if (state === 'STANDING' && ang < settings.threshold) {
        state = 'RUKU';
      } else if (state === 'RUKU' && ang > settings.threshold + settings.hysteresis) {
        state = 'STANDING';
        count++;
        countEl.textContent = `रकात: ${count}`;
      }

      statusEl.textContent = `कोण: ${Math.round(ang)}° | सीमा: ${settings.threshold}° | ${state === 'RUKU' ? 'रुकू' : 'खड़े'}`;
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
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const countEl = document.getElementById('count');
const statusEl = document.getElementById('status');

const RUKU_THRESHOLD = 150; // इसे अपने कैमरे के हिसाब से टेस्ट करके बदलें
const HYSTERESIS = 15;
let state = 'STANDING';
let count = 0;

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

      if (state === 'STANDING' && ang < RUKU_THRESHOLD) {
        state = 'RUKU';
      } else if (state === 'RUKU' && ang > RUKU_THRESHOLD + HYSTERESIS) {
        state = 'STANDING';
        count++;
        countEl.textContent = `रकात: ${count}`;
      }

      statusEl.textContent = `कोण: ${Math.round(ang)}° | स्थिति: ${state === 'RUKU' ? 'रुकू' : 'खड़े'}`;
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
  .catch(() => { statusEl.textContent = 'कैमरा की अनुमति दें'; });ṇ
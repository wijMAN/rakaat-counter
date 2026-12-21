# Rakaat Counter

A simple web app that uses your camera to detect ruku during prayer and counts one rakaat each time you stand up from ruku.

## How it works

- The camera detects your shoulder, hip, and knee joints using MediaPipe Pose.
- The app calculates the angle at your hip from these three joints.
- When the angle drops below the threshold, the state becomes "RUKU". When you stand upright again, the counter goes up by one.
- All processing happens in your browser. No video or images are sent anywhere.

## How to run

1. The camera needs HTTPS, so open the app from a GitHub Pages link (or another HTTPS host).
2. For local testing, open a terminal in the project folder and run `python -m http.server 8000`, then open `http://localhost:8000`.
3. Allow camera access when the browser asks.
4. Place the camera to the side of your body. Ruku is not detected reliably from the front.

## Files

- `index.html`: page layout and MediaPipe scripts
- `app.js`: angle calculation and rakaat counting

## Limitations

- The app only counts ruku. Any other bending movement can cause a wrong count.
- Adjust `RUKU_THRESHOLD` in `app.js` by testing with your own camera and setup.
- For the accurate count, rely on your own awareness of the prayer.# rakaat-counter

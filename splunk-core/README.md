# Peax Academy · Splunk Core

Static learning site (Hebrew and English). No build step and no server code.

- `course/` the content, SPL simulator and recordings
- `brand.js` colors and logo
- `core/` the Academy engine

Check: `node tools/check.mjs`
Record English read-aloud: `python tools/build_audio.py --lang en`
Hebrew read-aloud uses the voice of the learner's device. To replace it with recordings, add mp3 files to
`course/audio/he/` and list them in `manifest.js` by section hash. A recorded section always wins over the device voice.

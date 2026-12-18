# T6 – AI-powered feature, testing and production release build

AI-Powered Student Productivity App · App Development internship at Megsyra Solution

**Task:** AI-powered feature, testing and production release build  
**Outcome:** Release-ready application

This repository builds on the previous task: it contains everything from T1–T5 plus the files listed below.

## Files for this task

- assistant.html + js/assistant.js – student AI study assistant (rule-based; AI_ENDPOINT is empty until a backend is connected)
- mentor-ai.html + js/mentor-ai.js – mentor assistant that analyses a student by name
- tests/smoke.js – automated smoke tests (API, merging, file-reference and security checks)
- build.js – production release build into dist/

## Run

`node server.js` then open http://localhost:3000

Student: register on the landing page, then log in. Mentor: choose the Mentor role (demo mentor login is on the landing page).

## Testing and release build

```
npm test        # runs tests/smoke.js (no dependencies)
npm run build   # creates dist/ with only the files needed to deploy
npm run release # test, then build
```

## Notes

The assistants are rule-based: AI_ENDPOINT in js/assistant.js and js/mentor-ai.js is empty, so no live external AI model is connected. Login is demo-level (base64 passwords). The result is a web/PWA release build, not a native Android/iOS app.

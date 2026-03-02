# Futurense Detector: AI-Powered Attention Tracking for LMS
**Project Documentation & Technical Overview**

## 1. Introduction
Futurense Detector is a sophisticated Google Chrome Extension designed to enhance the integrity and focus of online learning on the Futurense LMS platform. It leverages browser-based Artificial Intelligence (AI) to ensure that students remain actively engaged with course videos.

## 2. Core Objective
The primary goal of this project is to create a "Smart Learning Environment" where video playback is directly linked to the student's presence.
- **Auto-Play:** Resumes video when the student is present and attentive.
- **Auto-Pause:** Pauses video immediately if the student leaves the frame or looks away.
- **Posture Validation:** Ensures the student is sitting at an appropriate distance for an optimal learning posture.

## 3. Technology Stack
- **Frontend:** HTML5, CSS3, JavaScript (ES6+).
- **Core AI Engine:** [face-api.js](https://github.com/justadudewhohacks/face-api.js/) (built on TensorFlow.js).
- **AI Model:** Tiny Face Detector (Optimized for real-time browser performance).
- **Extension Architecture:** Chrome Extension Manifest V3.

## 4. Key Features & Logic
### A. AI Face & Posture Detection
Unlike basic presence detectors, this tool uses biomechanical ratios to validate posture:
- **Presence Check:** Is a human face detected in the camera frame?
- **Distance Logic:** Calculates the face-to-frame ratio. If the student is too close (covering >45% of the frame), it prompts them to sit back for better visibility of the upper body.
- **Alignment Check:** Ensures the face is positioned in the upper/middle part of the frame to guarantee a professional learning stance.

### B. Intelligent Grace Period (Graceful Handling)
To avoid annoying interruptions, the AI includes a **4-second grace period**. If a student momentarily looks away to take notes or shifts their position, the video continues to play while displaying a "Looking away? 🤨" countdown.

### C. Cross-Frame Control (Iframe Integration)
The extension is engineered to penetrate nested Iframes (like **EdPuzzle** boards), ensuring total control over the video element regardless of how it is embedded in the LMS.

### D. Security & Privacy
- **Local Processing:** 100% of the AI processing happens on the user's local machine.
- **No Data Storage:** Camera feeds are never recorded, stored, or sent to any server.
- **Site Locking:** The extension logic is strictly restricted to authorized educational domains (`futurense.com`).

## 5. Technical Implementation Workflow
1. **Initialization:** The extension injects a content script into the LMS page.
2. **Model Loading:** AI models move from the extension package to the browser memory.
3. **Webcam Handshake:** Requests secure camera access upon user confirmation.
4. **The AI Loop:** Every 800ms, the AI scans the frame, calculates coordinates, and broadcasts a `PLAY` or `PAUSE` signal to all video elements in the DOM.

---
**Developed by:** Arun
**Project Vision:** Improving online education accountability through Edge AI.

// content.js
(() => {
    // SECURITY LIMITATION: Only run camera & UI on iitjodhpurbsc.futurense.com
    // For iframes (like Edpuzzle), we let the code attach listeners so they can receive parent messages.
    if (window === window.top && !window.location.href.includes("futurense.com")) {
        console.log("Futurense Detector: Disabled for this site.");
        return;
    }

    console.log("Futurense Detector Content Script Loaded");

    let modelsLoaded = false;
    let webcamStream = null;
    let lastFaceDetected = true;
    let currentStatus = { msg: "⏳ Waiting for AI...", color: "yellow", icon: "⏳" };
    let isFaceDetected = true;

    const initUI = () => {
        if (window !== window.top) return;
        updateUI("Loading AI models...", "yellow", "⏳");
        initFaceDetection();
    };

    const updateUI = (msg, color = 'white', icon = '') => {
        if (window !== window.top) return;
        currentStatus = { msg, color, icon };

        // Send state to extension popup ONLY if extension is still active
        if (chrome.runtime?.id) {
            chrome.runtime.sendMessage({ type: "STATUS_UPDATE", status: currentStatus }).catch(() => { });
        }
    };

    // Listen for requests from the extension popup
    if (window === window.top) {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.type === "GET_STATUS") {
                sendResponse({ status: currentStatus });
            }
        });
    }

    const initFaceDetection = async () => {
        try {
            const modelUrl = chrome.runtime.getURL('models');
            console.log("Loading face-api models from: " + modelUrl);
            await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
            modelsLoaded = true;
            console.log("Models loaded successfully!");
            updateUI("Models loaded. Starting camera...", "yellow", "⏳");
            startWebcam();
        } catch (err) {
            console.error("Error loading models:", err);
            updateUI("Error loading AI. Check Console.", "red", "❌");
        }
    };

    const startWebcam = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            webcamStream = stream;

            const webcam = document.createElement("video");
            webcam.id = "face-control-hidden-webcam";
            webcam.muted = true;
            webcam.playsInline = true;
            webcam.srcObject = stream;

            webcam.setAttribute('style', 'position: fixed; top: -9999px; opacity: 0; pointer-events: none;');
            document.body.appendChild(webcam);

            webcam.addEventListener('loadedmetadata', () => {
                webcam.play();
                updateUI("Camera active. Scanning...", "lime", "📹");
            });

            let consecutiveMissingFrames = 0;
            const MAX_MISSING_FRAMES = 5; // 5 * 800ms = 4 seconds grace period

            const detectionInterval = setInterval(async () => {
                // If extension is reloaded/updated, stop this loop
                if (!chrome.runtime?.id) {
                    clearInterval(detectionInterval);
                    return;
                }
                if (!modelsLoaded || webcam.paused) return;

                try {
                    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
                    const detections = await faceapi.detectAllFaces(webcam, options);

                    let currentFrameValid = false;
                    let statusMsg = "No Face - PAUSED & BLOCKED ⏸";
                    let statusColor = "#F44336";
                    let statusIcon = "🛑";

                    if (detections.length > 0) {
                        const box = detections[0].box;
                        const videoW = webcam.videoWidth || 640;
                        const videoH = webcam.videoHeight || 480;

                        // Calculating proportions to ensure UPPER BODY is visible
                        // 1. Face should not be too big (If > 40%, user is too close, body isn't visible)
                        const faceTooClose = (box.width / videoW > 0.45) || (box.height / videoH > 0.45);

                        // 2. Face must be in the upper/middle part of the camera to leave room for the upper body below
                        // If box.y (top of face) is greater than 50% of screen height, face is at the bottom, so upper body is cut off.
                        const faceTooLow = (box.y > videoH * 0.5);

                        if (faceTooClose) {
                            statusMsg = "Too Close! Show Upper Body 🧍‍♂️";
                            statusColor = "orange";
                            statusIcon = "⚠️";
                        } else if (faceTooLow) {
                            statusMsg = "Sit up! Upper Body not visible 🪑";
                            statusColor = "orange";
                            statusIcon = "⚠️";
                        } else {
                            currentFrameValid = true;
                            statusMsg = "Face & Upper Body Detected ▶";
                            statusColor = "#4CAF50";
                            statusIcon = "✅";
                        }
                    }

                    let faceDetected = false;

                    if (currentFrameValid) {
                        consecutiveMissingFrames = 0; // Reset counter
                        faceDetected = true;
                    } else {
                        consecutiveMissingFrames++;
                        // If within grace period, keep faceDetected true to avoid pause
                        if (consecutiveMissingFrames <= MAX_MISSING_FRAMES && lastFaceDetected) {
                            faceDetected = true;
                            let remaining = MAX_MISSING_FRAMES - consecutiveMissingFrames + 1;
                            statusMsg = `Looking away? 🤨 (${remaining})`;
                            statusColor = "yellow";
                            statusIcon = "👀";
                        } else {
                            faceDetected = false;
                        }
                    }

                    updateUI(statusMsg, statusColor, statusIcon);

                    if (faceDetected !== lastFaceDetected) {
                        lastFaceDetected = faceDetected;

                        window.postMessage({ type: "FACE_ACTION_LOCAL", detected: faceDetected }, "*");

                        document.querySelectorAll('iframe').forEach(f => {
                            if (f.contentWindow) {
                                try { f.contentWindow.postMessage({ type: "FACE_ACTION_LOCAL", detected: faceDetected }, "*"); } catch (e) { }
                            }
                        });
                    }
                } catch (e) {
                    console.error("Detection error:", e);
                    updateUI("Detection error", "red", "⚠️");
                }
            }, 800);

        } catch (err) {
            console.error("Camera access denied or error:", err);
            updateUI("Camera Error! Please grant permission. 🔴", "red", "📷");
        }
    };

    const enforceStrictPlayControl = () => {
        const videos = document.querySelectorAll("video");
        videos.forEach(v => {
            if (v.id === "face-control-hidden-webcam") return;

            if (!v.dataset.faceControlAttached) {
                v.dataset.faceControlAttached = "true";

                v.addEventListener('play', (e) => {
                    if (!isFaceDetected) {
                        console.log("[Strict Control] Blocked manual play. No face detected.");
                        v.pause();

                        if (window === window.top) {
                            updateUI("Blocked! Please come in front of camera 🚨", "orange", "🛑");
                        }
                    }
                });
            }
        });
    };

    setInterval(enforceStrictPlayControl, 1000);

    if (window === window.top) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initUI);
        } else {
            initUI();
        }
    }

    window.addEventListener("message", (event) => {
        if (event.data && event.data.type === "FACE_ACTION_LOCAL") {

            if (window !== window.top) {
                document.querySelectorAll('iframe').forEach(f => {
                    if (f.contentWindow) {
                        try { f.contentWindow.postMessage(event.data, "*"); } catch (e) { }
                    }
                });
            }

            isFaceDetected = event.data.detected;

            const request = event.data;
            const videos = document.querySelectorAll("video");
            videos.forEach(v => {
                if (v.id === "face-control-hidden-webcam") return;

                if (request.detected) {
                    if (v.paused) {
                        const playPromise = v.play();
                        if (playPromise !== undefined) {
                            playPromise.catch(e => console.log("Auto-play prevented.", e));
                        }
                    }
                } else {
                    if (!v.paused) {
                        v.pause();
                    }
                }
            });
        }
    });

})();

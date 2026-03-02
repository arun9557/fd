// popup.js
document.addEventListener('DOMContentLoaded', () => {
    const statusMsg = document.getElementById('status-msg');

    // Function to update the popup UI
    const updateUI = (msg, color, icon) => {
        statusMsg.innerHTML = `${icon} ${msg}`;
        statusMsg.style.color = color;
    };

    // Ask the active tab for the current status
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, { type: "GET_STATUS" }, (response) => {
                if (chrome.runtime.lastError) {
                    updateUI("Extension not active on this page. ⚠️", "gray", "🛑");
                    return;
                }
                if (response && response.status) {
                    updateUI(response.status.msg, response.status.color, response.status.icon);
                }
            });
        }
    });

    // Listen for live updates from the content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.type === "STATUS_UPDATE") {
            updateUI(request.status.msg, request.status.color, request.status.icon);
        }
    });
});

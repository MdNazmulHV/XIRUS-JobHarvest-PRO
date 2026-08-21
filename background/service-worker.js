/**
 * XIRUS-JobHarvest-PRO - Background Service Worker (Manifest V3)
 * Architecture: Zero-Telemetry Client-Side Automation & State Engine
 */

const DEFAULT_CONFIG = {
  jitterMinMs: 800,
  jitterMaxMs: 2400,
  autoMatchEnabled: true,
  exportFormat: "csv",
  hudTheme: "cyberpunk",
  hudVisible: true,
  maxHarvestLimit: 100,
  atsThreshold: 75
};

const DEFAULT_STATE = {
  isHarvesting: false,
  harvestCount: 0,
  currentPlatform: null,
  activeJobId: null,
  cachedCV: null,
  cachedJobs: []
};

// Lifecycle Event: Installation & Setup
chrome.runtime.onInstalled.addListener(async (details) => {
  console.info(`[XIRUS-PRO] Extension initialized. Reason: ${details.reason}`);
  
  const existingConfig = await chrome.storage.local.get(["xirus_config", "xirus_state"]);
  
  if (!existingConfig.xirus_config) {
    await chrome.storage.local.set({ xirus_config: DEFAULT_CONFIG });
  }
  
  if (!existingConfig.xirus_state) {
    await chrome.storage.local.set({ xirus_state: DEFAULT_STATE });
  }

  await updateBadge("", "#050505");
});

// Extension Action Click: Toggle Cyberpunk HUD on Current Tab
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;

  const supportedUrls = ["linkedin.com", "indeed.com", "wellfound.com"];
  const isSupported = supportedUrls.some(domain => tab.url.includes(domain));

  if (!isSupported) {
    console.warn(`[XIRUS-PRO] Active domain not supported for HUD injection: ${tab.url}`);
    await updateBadge("OFF", "#FE007F");
    setTimeout(() => updateBadge("", "#050505"), 2000);
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "XIRUS_TOGGLE_HUD",
      payload: { timestamp: Date.now() }
    });
  } catch (error) {
    console.warn(`[XIRUS-PRO] Content script not reachable, injecting fallback: ${error.message}`);
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: [
          "lib/csv-engine.js",
          "content/parser/dom-heuristics.js",
          "content/parser/gap-analyzer.js",
          "content/synthesis/outreach-engine.js",
          "content/adapters/linkedin-adapter.js",
          "content/adapters/indeed-adapter.js",
          "content/hud-styles.js",
          "content/hud-overlay.js",
          "content/scraper-core.js"
        ]
      });
    } catch (injectionErr) {
      console.error(`[XIRUS-PRO] Injection failed: ${injectionErr.message}`);
    }
  }
});

// Centralized Message Router
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  (async () => {
    try {
      switch (message.type) {
        case "XIRUS_GET_STATE": {
          const data = await chrome.storage.local.get(["xirus_state", "xirus_config"]);
          sendResponse({
            success: true,
            state: data.xirus_state || DEFAULT_STATE,
            config: data.xirus_config || DEFAULT_CONFIG
          });
          break;
        }

        case "XIRUS_UPDATE_STATE": {
          const { xirus_state: currentState } = await chrome.storage.local.get("xirus_state");
          const newState = { ...(currentState || DEFAULT_STATE), ...(message.payload || {}) };
          await chrome.storage.local.set({ xirus_state: newState });
          
          if (typeof newState.harvestCount === "number" && newState.harvestCount > 0) {
            await updateBadge(String(newState.harvestCount), "#00F2FE");
          } else {
            await updateBadge("", "#050505");
          }

          sendResponse({ success: true, state: newState });
          break;
        }

        case "XIRUS_UPDATE_CONFIG": {
          const { xirus_config: currentConfig } = await chrome.storage.local.get("xirus_config");
          const newConfig = { ...(currentConfig || DEFAULT_CONFIG), ...(message.payload || {}) };
          await chrome.storage.local.set({ xirus_config: newConfig });
          sendResponse({ success: true, config: newConfig });
          break;
        }

        case "XIRUS_EXPORT_CSV": {
          const { csvContent, filename } = message.payload;
          if (!csvContent) {
            throw new Error("CSV export payload missing content string.");
          }

          const targetFilename = filename || `xirus_harvest_${new Date().toISOString().slice(0, 10)}.csv`;
          const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
          const dataUri = `data:text/csv;charset=utf-8;base64,${base64Data}`;

          const downloadId = await chrome.downloads.download({
            url: dataUri,
            filename: targetFilename,
            saveAs: true
          });

          sendResponse({ success: true, downloadId, filename: targetFilename });
          break;
        }

        case "XIRUS_SET_BADGE": {
          const { text, color } = message.payload || {};
          await updateBadge(text || "", color || "#00F2FE");
          sendResponse({ success: true });
          break;
        }

        default:
          console.warn(`[XIRUS-PRO] Unhandled message type: ${message.type}`);
          sendResponse({ success: false, error: `Unknown message type: ${message.type}` });
          break;
      }
    } catch (err) {
      console.error(`[XIRUS-PRO] Message handler error [${message.type}]:`, err);
      sendResponse({ success: false, error: err.message });
    }
  })();

  return true;
});

// Helper: Badge Status Manager
async function updateBadge(text, backgroundColor) {
  try {
    await chrome.action.setBadgeText({ text: text || "" });
    if (backgroundColor) {
      await chrome.action.setBadgeBackgroundColor({ color: backgroundColor });
    }
  } catch (err) {
    console.debug("[XIRUS-PRO] Badge update suppressed:", err.message);
  }
}

// Service worker: owns all communication with UFRGS content scripts and
// local storage. No network calls to any third-party origin happen here yet.
// See ARCHITECTURE.md before wiring up sync-to-backend or externally_connectable.

chrome.runtime.onInstalled.addListener(() => {
  console.log("UFRGS Connect installed.");
});

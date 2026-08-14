// Content script injected only on the authenticated Portal do Aluno pages
// (see manifest.json "matches"). Runs in an isolated world: page scripts on
// ufrgs.br cannot read this script's variables or call into it directly.
//
// Nothing here should ever call fetch()/XHR to a non-ufrgs.br origin. Data
// leaves this context only via chrome.runtime.sendMessage to our own
// background service worker.

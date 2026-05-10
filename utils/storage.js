// utils/storage.js
// Thin wrappers around chrome.storage.sync

export async function getSettings() {
  return new Promise(resolve => {
    chrome.storage.sync.get(
      { apiKey: "", tone: "positive", variance: true },
      resolve
    );
  });
}

export async function saveSettings(settings) {
  return new Promise(resolve => {
    chrome.storage.sync.set(settings, resolve);
  });
}

// Temporarily store generated answers so popup can read them
export async function setSessionAnswers(answers) {
  return new Promise(resolve => {
    chrome.storage.session.set({ pendingAnswers: answers }, resolve);
  });
}

export async function getSessionAnswers() {
  return new Promise(resolve => {
    chrome.storage.session.get({ pendingAnswers: null }, r => resolve(r.pendingAnswers));
  });
}

export async function clearSessionAnswers() {
  return new Promise(resolve => {
    chrome.storage.session.remove("pendingAnswers", resolve);
  });
}

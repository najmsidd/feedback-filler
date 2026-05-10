// popup/popup.js
// Controls popup UI — check form → generate → preview → fill

const main = document.getElementById("main-content");
const formTitleEl = document.getElementById("form-title");

let currentTab = null;
let currentFormData = null;
let currentAnswers = null;

// ── Init ─────────────────────────────────────────────────────────────────────
document.getElementById("open-settings").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  currentTab = tab;
  checkPage();
});

// ── Page check ───────────────────────────────────────────────────────────────
function checkPage() {
  showState("loading", "Scanning page...");

  chrome.tabs.sendMessage(currentTab.id, { type: "CHECK_FORM" }, response => {
    if (chrome.runtime.lastError || !response) {
      showState("no-form", "Can't connect to page. Try refreshing.");
      return;
    }

    if (!response.hasForm) {
      showState("no-form", "No feedback form detected on this page.");
      formTitleEl.textContent = "No form found";
      return;
    }

    formTitleEl.textContent = truncate(response.formTitle, 40);
    showDetectPrompt(response.questionCount);
  });
}

// ── States ───────────────────────────────────────────────────────────────────
function showState(type, message) {
  const icons = { loading: "⟳", "no-form": "🔍", error: "✕" };
  main.innerHTML = `
    <div class="state">
      ${type === "loading"
        ? `<div class="spinner"></div>`
        : `<div class="state-icon">${icons[type] || "•"}</div>`}
      <div class="state-title">${message}</div>
    </div>
  `;
}

function showDetectPrompt(count) {
  main.innerHTML = `
    <div class="state" style="padding-bottom: 0">
      <div class="state-icon">📋</div>
      <div class="state-title">${count} question${count !== 1 ? "s" : ""} detected</div>
      <div class="state-sub">Gemini will generate answers.<br>You can review before filling.</div>
    </div>
    <button class="btn-detect" id="btn-generate">Generate answers ↗</button>
  `;
  document.getElementById("btn-generate").addEventListener("click", generate);
}

function showGenerating() {
  main.innerHTML = `
    <div class="state">
      <div class="spinner"></div>
      <div class="state-title" style="margin-top: 8px">Generating answers...</div>
      <div class="state-sub">Asking Gemini to fill your form</div>
    </div>
  `;
}

function showPreview(formData, answers) {
  currentFormData = formData;
  currentAnswers = { ...answers };

  const items = formData.questions.map(q => {
    const answer = answers[q.id] || "";
    const isText = q.type === "text" || q.type === "textarea";

    return `
      <div class="answer-item" data-id="${q.id}">
        <div class="q-text">${escHtml(q.text)}</div>
        <div class="q-answer">
          ${isText
            ? `<input type="text" value="${escHtml(answer)}" data-qid="${q.id}">`
            : `<span class="answer-badge">${escHtml(answer)}</span>`
          }
        </div>
      </div>
    `;
  }).join("");

  main.innerHTML = `
    <div class="preview-header">Review answers</div>
    <div class="answer-list">${items}</div>
    <div class="action-bar">
      <button class="btn-regen" id="btn-regen">↺ Regenerate</button>
      <button class="btn-fill" id="btn-fill">Fill form →</button>
    </div>
  `;

  // Sync editable text inputs back to currentAnswers
  main.querySelectorAll("input[data-qid]").forEach(input => {
    input.addEventListener("input", e => {
      currentAnswers[e.target.dataset.qid] = e.target.value;
    });
  });

  document.getElementById("btn-regen").addEventListener("click", generate);
  document.getElementById("btn-fill").addEventListener("click", fill);
}

function showResult(filled, skipped) {
  main.innerHTML = `
    <div class="state">
      <div class="state-icon">✓</div>
      <div class="state-title">Form filled!</div>
      <div class="state-sub">${filled} field${filled !== 1 ? "s" : ""} filled${skipped > 0 ? `, ${skipped} skipped` : ""}.</div>
    </div>
  `;
}

// ── Actions ──────────────────────────────────────────────────────────────────
function generate() {
  showGenerating();

  chrome.tabs.sendMessage(currentTab.id, { type: "START_FILL" }, response => {
    if (chrome.runtime.lastError || !response) {
      showState("error", "Could not reach the page. Refresh and try again.");
      return;
    }

    if (!response.success) {
      main.innerHTML = `
        <div class="state">
          <div class="state-icon">✕</div>
          <div class="state-title">Error</div>
          <div class="state-sub">${escHtml(response.error)}</div>
        </div>
        <button class="btn-detect" id="btn-retry">Try again</button>
      `;
      document.getElementById("btn-retry").addEventListener("click", checkPage);
      return;
    }

    showPreview(response.formData, response.answers);
  });
}

function fill() {
  chrome.tabs.sendMessage(
    currentTab.id,
    { type: "DO_FILL", answers: currentAnswers },
    response => {
      if (!response || !response.success) {
        showState("error", "Fill failed. Try refreshing the page.");
        return;
      }
      showResult(response.filled, response.skipped);
    }
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + "…" : str;
}

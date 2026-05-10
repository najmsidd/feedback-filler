// content/filler.js
// Takes the normalized formData + Gemini answers and actually fills the DOM

export function fillForm(formData, answers) {
  let filled = 0;
  let skipped = 0;

  formData.questions.forEach(q => {
    const answer = answers[q.id];
    if (!answer) { skipped++; return; }

    try {
      switch (q.type) {
        case "linear_scale":
        case "radio":
          fillRadio(q, answer);
          break;
        case "checkbox":
          fillCheckbox(q, answer);
          break;
        case "dropdown":
          fillDropdown(q, answer);
          break;
        case "text":
        case "textarea":
          fillText(q.element, answer);
          break;
      }
      highlightFilled(q.container);
      filled++;
    } catch (e) {
      console.warn(`[FeedbackFiller] Failed to fill "${q.text}":`, e.message);
      skipped++;
    }
  });

  return { filled, skipped };
}

// ── Fillers ─────────────────────────────────────────────────────────────────

function fillRadio(q, answer) {
  // _radioItems or _scaleItems are direct references stored by detector
  const items = q._radioItems || q._scaleItems ||
    q.container.querySelectorAll("[role='radio'], input[type='radio']");

  const target = Array.from(items).find(el => {
    const val = el.getAttribute("data-value") || el.value || el.textContent.trim();
    return val === answer || val === String(answer);
  });

  if (!target) throw new Error(`Option "${answer}" not found in radio group`);

  target.click();
  target.dispatchEvent(new Event("change", { bubbles: true }));
}

function fillCheckbox(q, answer) {
  // For checkboxes, answer might be a single value or comma-separated
  const answers = String(answer).split(",").map(a => a.trim());
  const items = q._checkboxItems ||
    q.container.querySelectorAll("[role='checkbox'], input[type='checkbox']");

  Array.from(items).forEach(el => {
    const label = el.textContent.trim() || el.value;
    if (answers.includes(label)) {
      if (!el.getAttribute("aria-checked") === "true" && !el.checked) {
        el.click();
      }
    }
  });
}

function fillDropdown(q, answer) {
  const el = q.element;

  if (el.tagName === "SELECT") {
    const opt = Array.from(el.options).find(o =>
      o.text.trim() === answer || o.value === answer
    );
    if (!opt) throw new Error(`Option "${answer}" not found in dropdown`);
    el.value = opt.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }

  // Custom listbox (Google Forms style)
  el.click(); // open it
  setTimeout(() => {
    const option = document.querySelector(`[role='option'][data-value='${answer}']`) ||
      Array.from(document.querySelectorAll("[role='option']"))
        .find(o => o.textContent.trim() === answer);
    if (option) option.click();
  }, 150);
}

function fillText(el, answer) {
  el.focus();
  el.value = answer;
  // React/Vue/Angular forms need these events to register the value
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.blur();
}

// ── Visual feedback ──────────────────────────────────────────────────────────

function highlightFilled(container) {
  if (!container) return;
  container.classList.add("ff-filled");
  setTimeout(() => container.classList.remove("ff-filled"), 2500);
}

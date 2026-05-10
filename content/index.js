// content/index.js — fully bundled, no ES module imports

// ═══════════════════════════════════════════════════════════
// GOOGLE FORMS DETECTOR
// ═══════════════════════════════════════════════════════════

function isGoogleForm() {
  return window.location.hostname === "docs.google.com" &&
    window.location.pathname.includes("/forms/");
}

function detectGoogleForm() {
  const formTitle =
    document.querySelector(".freebirdFormviewerViewHeaderTitle")?.textContent?.trim() ||
    document.title || "Google Form";

  const raw = [];
  document.querySelectorAll("[role='listitem']").forEach(block => {
    const text = block.querySelector("span.M7eMe")?.textContent?.trim();
    if (!text) return;

    const required = !!block.querySelector("[aria-label='Required question']");

    const scaleItems = block.querySelectorAll("[role='radio'][data-value]");
    if (scaleItems.length > 0) {
      raw.push({
        text, type: "linear_scale", element: scaleItems[0], container: block,
        options: Array.from(scaleItems).map(el => el.getAttribute("data-value") || el.textContent.trim()),
        required, _radioItems: scaleItems
      });
      return;
    }

    const radioItems = block.querySelectorAll("[role='radio']");
    if (radioItems.length > 0) {
      raw.push({
        text, type: "radio", element: radioItems[0], container: block,
        options: Array.from(radioItems).map(el =>
          el.querySelector("span.M7eMe")?.textContent?.trim() || el.textContent.trim()),
        required, _radioItems: radioItems
      });
      return;
    }

    const checkboxItems = block.querySelectorAll("[role='checkbox']");
    if (checkboxItems.length > 0) {
      raw.push({
        text, type: "checkbox", element: checkboxItems[0], container: block,
        options: Array.from(checkboxItems).map(el =>
          el.querySelector("span.M7eMe")?.textContent?.trim() || el.textContent.trim()),
        required, _checkboxItems: checkboxItems
      });
      return;
    }

    const listbox = block.querySelector("[role='listbox']");
    const select = block.querySelector("select");

    if (listbox) {
      const opts = Array.from(listbox.querySelectorAll("[role='option']"))
        .map(o => o.getAttribute("data-value") || o.querySelector(".vRMGwf")?.textContent?.trim())
        .filter(t => t && t !== "" && t !== "Choose");
      raw.push({ text, type: "dropdown", element: listbox, container: block, options: opts, required });
      return;
    }

    if (select) {
      const opts = Array.from(select.options).map(o => o.text).filter(t => t && t !== "Choose");
      raw.push({ text, type: "dropdown", element: select, container: block, options: opts, required });
      return;
    }

    const textarea = block.querySelector("textarea");
    const input = block.querySelector("input[type='text']");
    if (textarea) raw.push({ text, type: "textarea", element: textarea, container: block, options: null, required });
    else if (input) raw.push({ text, type: "text", element: input, container: block, options: null, required });
  });

  return { formTitle, raw };
}

// ═══════════════════════════════════════════════════════════
// FCRIT PORTAL DETECTOR
// ═══════════════════════════════════════════════════════════

function isFCRIT() {
  return window.location.hostname.includes("fcrit.ac.in") ||
    window.location.hostname.includes("apms2.fcrit");
}

function detectFCRIT() {
  const iframe = document.querySelector("iframe[name='displaycourse_iframe']");
  if (!iframe || !iframe.contentDocument) return { formTitle: "FCRIT Feedback", raw: [] };

  const doc = iframe.contentDocument;
  const raw = [];

  doc.querySelectorAll("tr").forEach(row => {
    const tds = row.querySelectorAll("td");
    if (tds.length < 3) return;

    const questionText = tds[2]?.textContent?.trim();
    if (!questionText || questionText.length < 5) return;

    const radios = row.querySelectorAll("input[type='radio']");
    if (radios.length === 0) return;

    const options = Array.from(radios).map(r => r.value).filter(Boolean);

    raw.push({
      text: questionText,
      type: "linear_scale",
      element: radios[0],
      container: row,
      options,
      required: true,
      _radioItems: radios
    });
  });

  return { formTitle: "FCRIT Teacher Feedback", raw };
}

// ═══════════════════════════════════════════════════════════
// COLLEGE PORTAL DETECTOR (generic fallback)
// ═══════════════════════════════════════════════════════════

const PORTAL_CONFIG = {
  questionContainer: ".question, fieldset, .form-group, tr.feedback-row",
  questionText: "legend, label.question-label, .question-text, th, td:first-child",
  radioInput: "input[type='radio']",
  textInput: "input[type='text'], input[type='email']",
  textareaInput: "textarea",
  selectInput: "select",
  formTitle: "h1, h2, .form-title, .page-header"
};

function isCollegePortal() {
  const h = window.location.hostname;
  return h.includes("moodle") || h.includes("erp") || h.includes("college") ||
    h.includes("campus") || h.includes("university") || h.includes("edu.in") || h.includes(".ac.in");
}

function detectCollegePortal() {
  const formTitle = document.querySelector(PORTAL_CONFIG.formTitle)?.textContent?.trim() || document.title || "Feedback Form";
  const raw = [];

  document.querySelectorAll(PORTAL_CONFIG.questionContainer).forEach(block => {
    const text = block.querySelector(PORTAL_CONFIG.questionText)?.textContent?.trim();
    if (!text || text.length < 3) return;
    const required = !!block.querySelector("[required], .required, .mandatory");

    const radios = block.querySelectorAll(PORTAL_CONFIG.radioInput);
    if (radios.length > 0) {
      const options = Array.from(radios).map(r =>
        r.value || r.nextSibling?.textContent?.trim() || r.labels?.[0]?.textContent?.trim()
      ).filter(Boolean);
      raw.push({
        text, type: options.every(o => !isNaN(o)) ? "linear_scale" : "radio",
        element: radios[0], container: block, options, required, _radioItems: radios
      });
      return;
    }

    const select = block.querySelector(PORTAL_CONFIG.selectInput);
    if (select) {
      const opts = Array.from(select.options).map(o => o.text.trim()).filter(t => t && t.toLowerCase() !== "select" && t !== "--");
      raw.push({ text, type: "dropdown", element: select, container: block, options: opts, required });
      return;
    }

    const textarea = block.querySelector(PORTAL_CONFIG.textareaInput);
    if (textarea) { raw.push({ text, type: "textarea", element: textarea, container: block, options: null, required }); return; }

    const input = block.querySelector(PORTAL_CONFIG.textInput);
    if (input) raw.push({ text, type: "text", element: input, container: block, options: null, required });
  });

  return { formTitle, raw };
}

// ═══════════════════════════════════════════════════════════
// NORMALIZER
// ═══════════════════════════════════════════════════════════

function normalize(rawQuestions, formTitle) {
  return {
    formTitle: formTitle || "Feedback Form",
    questions: rawQuestions
      .filter(q => q.text && q.text.trim().length > 0)
      .map((q, i) => ({
        id: `q${i}`, element: q.element, container: q.container || q.element,
        text: q.text.trim(), type: q.type, options: q.options || null,
        required: q.required || false,
        _radioItems: q._radioItems || null, _checkboxItems: q._checkboxItems || null
      }))
  };
}

// ═══════════════════════════════════════════════════════════
// FILLER
// ═══════════════════════════════════════════════════════════

function fillForm(formData, answers) {
  let filled = 0, skipped = 0;
  formData.questions.forEach(q => {
    const answer = answers[q.id];
    if (!answer) { skipped++; return; }
    try {
      if (q.type === "linear_scale" || q.type === "radio") fillRadio(q, answer);
      else if (q.type === "checkbox") fillCheckbox(q, answer);
      else if (q.type === "dropdown") fillDropdown(q, answer);
      else if (q.type === "text" || q.type === "textarea") fillText(q.element, answer);
      highlightFilled(q.container);
      filled++;
    } catch (e) {
      console.warn(`[FeedbackFiller] Failed "${q.text}":`, e.message);
      skipped++;
    }
  });
  return { filled, skipped };
}

function fillRadio(q, answer) {
  const items = q._radioItems || q.container.querySelectorAll("input[type='radio'], [role='radio']");
  const target = Array.from(items).find(el => {
    const val = el.getAttribute("data-value") || el.value || el.textContent.trim();
    return val === answer || val === String(answer);
  });
  if (!target) throw new Error(`Option "${answer}" not found`);
  target.click();
  target.dispatchEvent(new Event("change", { bubbles: true }));
}

function fillCheckbox(q, answer) {
  const answers = String(answer).split(",").map(a => a.trim());
  const items = q._checkboxItems || q.container.querySelectorAll("[role='checkbox'], input[type='checkbox']");
  Array.from(items).forEach(el => {
    if (answers.includes(el.textContent.trim() || el.value) && !el.checked) el.click();
  });
}

function fillDropdown(q, answer) {
  const el = q.element;

  if (el.tagName === "SELECT") {
    const opt = Array.from(el.options).find(o => o.text.trim() === answer || o.value === answer);
    if (!opt) throw new Error(`Option "${answer}" not found`);
    el.value = opt.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }

  const option = Array.from(el.querySelectorAll("[role='option']")).find(o =>
    o.getAttribute("data-value") === answer ||
    o.querySelector(".vRMGwf")?.textContent?.trim() === answer
  );

  if (!option) return;

  el.setAttribute("aria-expanded", "true");
  option.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, cancelable: true }));

  setTimeout(() => {
    option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    setTimeout(() => {
      option.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
      option.click();
    }, 50);
  }, 50);
}

function fillText(el, answer) {
  el.focus();
  el.value = answer;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.blur();
}

function highlightFilled(container) {
  if (!container) return;
  container.classList.add("ff-filled");
  setTimeout(() => container.classList.remove("ff-filled"), 2500);
}

// ═══════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════

let formData = null;

function detectForm() {
  let raw = null;
  if (isGoogleForm()) raw = detectGoogleForm();
  else if (isFCRIT()) raw = detectFCRIT();
  else if (isCollegePortal()) raw = detectCollegePortal();
  if (!raw || raw.raw.length === 0) return null;
  formData = normalize(raw.raw, raw.formTitle);
  console.log(`[FeedbackFiller] ${formData.questions.length} questions: "${formData.formTitle}"`);
  return formData;
}

function serializeFormData(fd) {
  return {
    formTitle: fd.formTitle,
    questions: fd.questions.map(q => ({ id: q.id, text: q.text, type: q.type, options: q.options, required: q.required }))
  };
}

formData = detectForm();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CHECK_FORM") {
    formData = detectForm();
    sendResponse({
      hasForm: !!(formData && formData.questions.length > 0),
      questionCount: formData?.questions?.length || 0, formTitle: formData?.formTitle || ""
    });
    return true;
  }

  if (message.type === "START_FILL") {
    formData = detectForm();
    if (!formData || formData.questions.length === 0) {
      sendResponse({ success: false, error: "No form detected on this page." });
      return true;
    }
    chrome.runtime.sendMessage({ type: "GENERATE_ANSWERS", formData: serializeFormData(formData) }, response => {
      if (response && response.success) {
        sendResponse({ success: true, formData: serializeFormData(formData), answers: response.answers });
      } else {
        sendResponse({ success: false, error: response?.error || "Unknown error" });
      }
    });
    return true;
  }

  if (message.type === "DO_FILL") {
    if (!formData) { sendResponse({ success: false, error: "Form data lost. Re-detect." }); return true; }

    const result = fillForm(formData, message.answers);
    sendResponse({ success: true, ...result });

    // Click Next if exists (Google Forms multi-page)
    setTimeout(() => {
      const nextBtn = Array.from(document.querySelectorAll("[role='button']"))
        .find(b => b.classList.contains("zo8FOc") && b.textContent.trim() === "Next");
      if (nextBtn) {
        console.log("[FeedbackFiller] Clicking next...");
        nextBtn.click();
      }
    }, 500);

    return true;
  }
});
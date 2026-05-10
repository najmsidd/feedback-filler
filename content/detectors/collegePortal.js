// content/detectors/collegePortal.js
// Generic detector for college portal forms (Moodle, ERP, custom portals)
//
// HOW TO CUSTOMIZE FOR YOUR PORTAL:
// 1. Open your college feedback form
// 2. Right-click a question → Inspect Element
// 3. Find the pattern — what wraps each question? (div.question? tr? fieldset?)
// 4. Update PORTAL_CONFIG below to match your portal's selectors
// 5. Add your portal's domain to the `isCollegePortal()` check

// ─── Configure this for your specific portal ────────────────────────────────
const PORTAL_CONFIG = {
  // CSS selector that wraps each individual question
  questionContainer: ".question, fieldset, .form-group, tr.feedback-row",

  // Where to find the question text inside the container
  questionText: "legend, label.question-label, .question-text, th, td:first-child",

  // Radio inputs (most common for ratings)
  radioInput: "input[type='radio']",

  // Text inputs
  textInput: "input[type='text'], input[type='email']",
  textareaInput: "textarea",

  // Dropdown
  selectInput: "select",

  // Where to find the form title
  formTitle: "h1, h2, .form-title, .page-header"
};
// ────────────────────────────────────────────────────────────────────────────

export function isCollegePortal() {
  const hostname = window.location.hostname;
  // Add your college portal domains here:
  // e.g. return hostname.includes("moodlecloud.com") || hostname.includes("yourcollegeerp.in");
  return (
    hostname.includes("moodle") ||
    hostname.includes("erp") ||
    hostname.includes("college") ||
    hostname.includes("campus") ||
    hostname.includes("university") ||
    hostname.includes("edu.in") ||
    hostname.includes(".ac.in")
  );
}

export function detect() {
  const formTitleEl = document.querySelector(PORTAL_CONFIG.formTitle);
  const formTitle = formTitleEl?.textContent?.trim() || document.title || "Feedback Form";

  const containers = document.querySelectorAll(PORTAL_CONFIG.questionContainer);
  const raw = [];

  containers.forEach(block => {
    const textEl = block.querySelector(PORTAL_CONFIG.questionText);
    const text = textEl?.textContent?.trim();
    if (!text || text.length < 3) return;

    const required = !!block.querySelector("[required], .required, .mandatory");

    // Radio buttons (ratings)
    const radios = block.querySelectorAll(PORTAL_CONFIG.radioInput);
    if (radios.length > 0) {
      const options = Array.from(radios).map(r =>
        r.value || r.nextSibling?.textContent?.trim() || r.labels?.[0]?.textContent?.trim()
      ).filter(Boolean);

      raw.push({
        text,
        type: options.every(o => !isNaN(o)) ? "linear_scale" : "radio",
        element: radios[0],
        container: block,
        options,
        required,
        _radioItems: radios
      });
      return;
    }

    // Dropdown
    const select = block.querySelector(PORTAL_CONFIG.selectInput);
    if (select) {
      const opts = Array.from(select.options)
        .map(o => o.text.trim())
        .filter(t => t && t.toLowerCase() !== "select" && t !== "--");
      raw.push({ text, type: "dropdown", element: select, container: block, options: opts, required });
      return;
    }

    // Textarea
    const textarea = block.querySelector(PORTAL_CONFIG.textareaInput);
    if (textarea) {
      raw.push({ text, type: "textarea", element: textarea, container: block, options: null, required });
      return;
    }

    // Text input
    const input = block.querySelector(PORTAL_CONFIG.textInput);
    if (input) {
      raw.push({ text, type: "text", element: input, container: block, options: null, required });
    }
  });

  return { formTitle, raw };
}

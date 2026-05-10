// content/detectors/googleForms.js
// Google Forms uses consistent data-params and role attributes — very reliable to parse

export function isGoogleForm() {
  return (
    window.location.hostname === "docs.google.com" &&
    window.location.pathname.includes("/forms/")
  );
}

export function detect() {
  const formTitle =
    document.querySelector(".freebirdFormviewerViewHeaderTitle")?.textContent?.trim() ||
    document.title ||
    "Google Form";

  // Each question block has role="listitem"
  const questionBlocks = document.querySelectorAll("[role='listitem']");
  const raw = [];

  questionBlocks.forEach(block => {
    const questionText = block.querySelector(
      "[data-params], .freebirdFormviewerComponentsQuestionBaseHeader"
    );
    const text =
      block.querySelector(".freebirdFormviewerComponentsQuestionBaseTitle")
        ?.textContent?.trim() ||
      block.querySelector("[role='heading']")?.textContent?.trim();

    if (!text) return;

    const required = !!block.querySelector("[aria-required='true'], .freebirdFormviewerComponentsQuestionBaseRequiredAsterisk");

    // Linear scale (1–5 style)
    const scaleItems = block.querySelectorAll("[role='radio'][data-value]");
    if (scaleItems.length > 0) {
      raw.push({
        text,
        type: "linear_scale",
        element: scaleItems[0], // we store first; filler will find the right one
        container: block,
        options: Array.from(scaleItems).map(el => el.getAttribute("data-value") || el.textContent.trim()),
        required,
        _scaleItems: scaleItems // filler needs direct access
      });
      return;
    }

    // Multiple choice / radio
    const radioItems = block.querySelectorAll("[role='radio']");
    if (radioItems.length > 0) {
      raw.push({
        text,
        type: "radio",
        element: radioItems[0],
        container: block,
        options: Array.from(radioItems).map(el =>
          el.querySelector(".freebirdFormviewerComponentsQuestionRadioChoiceLabel")?.textContent?.trim() ||
          el.textContent.trim()
        ),
        required,
        _radioItems: radioItems
      });
      return;
    }

    // Checkboxes
    const checkboxItems = block.querySelectorAll("[role='checkbox']");
    if (checkboxItems.length > 0) {
      raw.push({
        text,
        type: "checkbox",
        element: checkboxItems[0],
        container: block,
        options: Array.from(checkboxItems).map(el =>
          el.querySelector(".freebirdFormviewerComponentsQuestionCheckboxLabel")?.textContent?.trim() ||
          el.textContent.trim()
        ),
        required,
        _checkboxItems: checkboxItems
      });
      return;
    }

    // Dropdown
    const select = block.querySelector("select, [role='listbox']");
    if (select) {
      const opts = select.tagName === "SELECT"
        ? Array.from(select.options).map(o => o.text).filter(t => t && t !== "Choose")
        : Array.from(block.querySelectorAll("[role='option']")).map(o => o.textContent.trim());
      raw.push({
        text,
        type: "dropdown",
        element: select,
        container: block,
        options: opts,
        required
      });
      return;
    }

    // Short text / paragraph
    const textarea = block.querySelector("textarea");
    const input = block.querySelector("input[type='text']");
    if (textarea) {
      raw.push({ text, type: "textarea", element: textarea, container: block, options: null, required });
    } else if (input) {
      raw.push({ text, type: "text", element: input, container: block, options: null, required });
    }
  });

  return { formTitle, raw };
}

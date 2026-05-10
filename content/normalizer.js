// content/normalizer.js
// Both detectors output raw question data — this converts it to a clean unified schema
// that the rest of the pipeline (Gemini prompt, filler) can work with regardless of source

/**
 * Unified question schema:
 * {
 *   id: string,           — unique ID we assign (q0, q1, q2...)
 *   element: Element,     — actual DOM element to fill (input, select, etc.)
 *   container: Element,   — parent question block (for highlighting)
 *   text: string,         — question text shown to user
 *   type: string,         — "radio" | "checkbox" | "dropdown" | "text" | "textarea" | "linear_scale"
 *   options: string[],    — for choice-based questions, the available options
 *   required: boolean
 * }
 */

export function normalize(rawQuestions, formTitle) {
  const questions = rawQuestions
    .filter(q => q.text && q.text.trim().length > 0)
    .map((q, i) => ({
      id: `q${i}`,
      element: q.element,
      container: q.container || q.element,
      text: q.text.trim(),
      type: q.type,
      options: q.options || null,
      required: q.required || false
    }));

  return {
    formTitle: formTitle || "Feedback Form",
    questions
  };
}

// background/service-worker.js — fully bundled, no imports

// ═══════════════════════════════════════════════════════════
// GEMINI
// ═══════════════════════════════════════════════════════════

async function generateAnswers(formData, settings) {
  const { tone = "neutral", variance = true, apiKey, profile = {}, quizMode = false } = settings;

  if (!apiKey) throw new Error("No Gemini API key set. Go to extension options to add one.");

  const questionList = formData.questions.map(q => `
ID: ${q.id}
Question: ${q.text}
Type: ${q.type}
${q.options ? `Options: ${q.options.join(" | ")}` : "Answer: free text"}
  `.trim()).join("\n\n");

  let prompt;

  if (quizMode) {
    prompt = `You are an expert answering a quiz/test on Google Forms. 
    
For each question, think carefully and pick the most correct answer.

Questions:
${questionList}

Rules:
- For MCQ/radio: return EXACTLY one of the listed options — the correct one
- For text: write a accurate, concise answer
- Never guess randomly — reason through each question
- Never return null or empty string

Return ONLY valid JSON like: { "q0": "Newton", "q1": "The process of photosynthesis..." }`;

  } else {
    const profileInfo = Object.keys(profile).filter(k => profile[k]).length > 0 ? `
User's real information (use this for personal fields):
- Full Name: ${profile.name || "not provided"}
- Roll No: ${profile.rollno || "not provided"}
- Email: ${profile.email || "not provided"}
- Division: ${profile.division || "not provided"}
- Year: ${profile.year || "not provided"}
- Department: ${profile.dept || "not provided"}
` : "";

    prompt = `You are a college student filling out a feedback form.

${profileInfo}

Tone: ${tone === "positive" ? "Generally positive but realistic" : "Balanced and neutral"}
Variance: ${variance ? "Vary ratings naturally, mix 3s 4s and 5s" : "Be consistent"}

Form title: "${formData.formTitle}"

Questions:
${questionList}

Rules:
- For personal fields (name, roll no, email, division, year, dept): use the user's real info above
- For scale/radio/dropdown: return EXACTLY one of the listed options
- For text feedback: write 1-2 short natural sentences
- Never return null or empty string

Return ONLY valid JSON like: { "q0": "Najmuddin", "q1": "4" }`;
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: quizMode ? 0.1 : 0.7, responseMimeType: "application/json" }
      })
    }
  );

  if (!response.ok) {
    const err = await response.json();
    throw new Error(`Gemini API error: ${err.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned an empty response");

  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  }
}
// ═══════════════════════════════════════════════════════════
// STORAGE
// ═══════════════════════════════════════════════════════════

async function getSettings() {
  return new Promise(resolve => {
    chrome.storage.sync.get(
      { apiKey: "", tone: "positive", variance: true, profile: {}, quizMode: false },
      resolve
    );
  });
}

// ═══════════════════════════════════════════════════════════
// MESSAGE HANDLER
// ═══════════════════════════════════════════════════════════

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GENERATE_ANSWERS") {
    handleGenerate(message.formData, sender.tab.id)
      .then(result => sendResponse({ success: true, ...result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleGenerate(formData, tabId) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    throw new Error("No API key. Open extension options and add your Gemini key.");
  }
  const answers = await generateAnswers(formData, settings);
  return { answers, formData };
}
// utils/gemini.js
// Gemini 1.5 Flash — free tier, fast, good enough for form filling

export async function generateAnswers(formData, settings) {
  const { tone = "neutral", variance = true, apiKey } = settings;

  if (!apiKey) throw new Error("No Gemini API key set. Go to extension options to add one.");

  const questionList = formData.questions
    .map(q => `
ID: ${q.id}
Question: ${q.text}
Type: ${q.type}
${q.options ? `Options (pick exactly one): ${q.options.join(" | ")}` : "Answer: free text, 1-2 sentences"}
Required: ${q.required}
    `.trim())
    .join("\n\n");

  const prompt = `You are a college student quickly filling out a feedback form.

Tone: ${tone === "positive" ? "Generally positive but realistic, not over the top" : "Balanced and neutral, mix of mild praise and mild critique"}
Variance: ${variance ? "Vary your ratings naturally — don't give the same score to every question. Mix 3s, 4s, and 5s for a positive tone, or 2s, 3s, and 4s for neutral." : "Be consistent across all questions"}

Form title: "${formData.formTitle}"

Questions:
${questionList}

Rules:
- For scale/radio/dropdown questions: return EXACTLY one of the listed options, nothing else
- For text questions: write 1-2 short, natural sentences a student would actually write
- Never return null or empty string
- Sound human, not robotic

Return ONLY a valid JSON object like:
{
  "q1": "4",
  "q2": "The teaching style was clear and easy to follow.",
  "q3": "3"
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: tone === "positive" ? 0.6 : 0.8,
          responseMimeType: "application/json"
        }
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
    // Strip markdown fences if Gemini ignored responseMimeType
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  }
}

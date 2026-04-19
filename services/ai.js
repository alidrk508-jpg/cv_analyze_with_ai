// services/ai.js
// Handles all AI interactions via the Hugging Face Inference API
// Model: mistralai/Mistral-7B-Instruct-v0.3

const HF_TOKEN = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
const HF_MODEL =
  process.env.HUGGINGFACE_MODEL || "openai/gpt-oss-120b:fastest";
const HF_API_URL = "https://router.huggingface.co/v1/chat/completions";

/**
 * Analyzes CV text using Hugging Face chat completions and returns structured JSON.
 * @param {string} cvText - Extracted and cleaned text from the CV PDF
 * @returns {Promise<Object>} Structured analysis object
 */
async function callAI(cvText) {
  if (!HF_TOKEN) {
    throw new Error(
      "Missing HF_TOKEN or HUGGINGFACE_API_KEY in environment variables."
    );
  }

  const systemPrompt = `You are a professional CV reviewer and career coach with 15+ years of experience. Respond ONLY with a valid JSON object, no markdown, no code fences.`;
  const userPrompt = `Analyze the following CV text carefully and return ONLY valid JSON with no extra text, no markdown, no code blocks.\n\nReturn exactly this structure:\n{\n  "score": <number 0-100 reflecting overall CV quality>,\n  "score_label": <short label like \"Excellent\", \"Good\", \"Needs Work\", \"Poor\">,\n  "score_message": <one concise sentence about the score>,\n  "skills": [<list of technical skills found>],\n  "soft_skills": [<list of soft/interpersonal skills found or inferred>],\n  "strengths": [<3-5 specific strengths observed in this CV>],\n  "weaknesses": [<3-5 specific weaknesses or issues>],\n  "recommendations": [<4-6 concrete, actionable improvement recommendations>],\n  "missing_sections": [<sections that should be added, e.g. \"LinkedIn URL\", \"Portfolio\", \"Certifications\">],\n  "job_suggestions": [<5-7 job titles this candidate would be well-suited for>],\n  "experience_level": <\"Junior\" | \"Mid-Level\" | \"Senior\" | \"Executive\">,\n  "top_strength": <single most impressive thing about this CV>\n}\n\nRules:\n- Be honest and specific, not generic\n- Score should reflect real quality (average CV = 55-65, great CV = 80+)\n- Keep list items concise (max 12 words each)\n- Return ONLY the JSON object\n\nCV TEXT:\n${cvText}`;

  const response = await fetch(HF_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${HF_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: HF_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 2500,
      temperature: 0,
      top_p: 1,
      frequency_penalty: 0,
      presence_penalty: 0,
      stream: false,
      n: 1,
    }),
  });

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`Hugging Face API error ${response.status}: ${responseText}`);
  }

  let data;
  try {
    data = JSON.parse(responseText);
  } catch (e) {
    throw new Error(`Invalid JSON response from Hugging Face: ${responseText}`);
  }

  const rawText = data?.choices?.[0]?.message?.content || "";
  if (!rawText) {
    throw new Error("Empty response from Hugging Face API");
  }

  console.log("DEBUG: Raw AI response (first 500 chars):", rawText.substring(0, 500));
  console.log("DEBUG: Raw AI response length:", rawText.length);

  const cleaned = rawText
    .replace(/```(?:json)?\s*/gi, "")
    .replace(/```\s*/g, "")
    .replace(/\r/g, "")
    .trim();

  const extractJson = (text) => {
    const start = text.indexOf("{");
    if (start === -1) return null;

    let depth = 0;
    for (let i = start; i < text.length; i += 1) {
      const char = text[i];
      if (char === "{") depth += 1;
      else if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          return text.slice(start, i + 1);
        }
      }
    }
    return null;
  };

  const jsonText = extractJson(cleaned);
  if (!jsonText) {
    console.error("DEBUG: Could not extract JSON from cleaned text");
    console.error("DEBUG: Cleaned text (first 500 chars):", cleaned.substring(0, 500));
    throw new Error(`No valid JSON found in AI response: ${cleaned.substring(0, 200)}`);
  }

  console.log("DEBUG: Extracted JSON (first 500 chars):", jsonText.substring(0, 500));

  const parseJson = (text) => {
    try {
      return JSON.parse(text);
    } catch (firstError) {
      console.log("DEBUG: First JSON parse failed, trying fallback cleanup");
      const cleanedFallback = text
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");
      return JSON.parse(cleanedFallback);
    }
  };

  const parsed = parseJson(jsonText);

  const required = [
    "score",
    "score_label",
    "score_message",
    "skills",
    "soft_skills",
    "strengths",
    "weaknesses",
    "recommendations",
    "missing_sections",
    "job_suggestions",
    "experience_level",
    "top_strength",
  ];
  for (const field of required) {
    if (!(field in parsed)) {
      throw new Error(`AI response missing required field: ${field}`);
    }
  }

  return parsed;
}

module.exports = { callAI };
// Shared Gemini helper used by the new features.
// Forces JSON output and parses it safely, so a slightly messy AI reply
// never crashes a request.
const { GoogleGenAI } = require("@google/genai");

let client = null;

function getClient() {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing in server/.env");
    }
    if (!client) {
        client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return client;
}

function parseJSON(text) {
    const cleaned = (text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
    try {
        return JSON.parse(cleaned);
    } catch {
        // Fall back to the first {...} or [...] block in the reply
        const start = cleaned.search(/[[{]/);
        const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
        if (start >= 0 && end > start) {
            return JSON.parse(cleaned.slice(start, end + 1));
        }
        throw new Error("AI returned invalid JSON");
    }
}

/**
 * Ask Gemini for a JSON answer. Retries once if the first reply can't be parsed.
 */
async function askGeminiJSON(prompt, { temperature = 0.7 } = {}) {
    const ai = getClient();
    let lastError;

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await ai.models.generateContent({
                model: process.env.GEMINI_MODEL || "gemini-flash-latest",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    temperature,
                },
            });
            return parseJSON(response.text);
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError;
}

module.exports = { askGeminiJSON, parseJSON };

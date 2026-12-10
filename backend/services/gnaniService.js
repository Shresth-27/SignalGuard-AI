const GNANI_API_URL =
  "https://api.vachana.ai/v1/chat/completions";

const GNANI_MODEL = "evon-v3.5";

async function generateGnaniResponse(systemPrompt, context) {
  const apiKey = process.env.GNANI_API_KEY;

  if (!apiKey) {
    const error = new Error("Gnani API key is not configured.");
    error.code = "GNANI_NOT_CONFIGURED";
    error.status = 503;
    throw error;
  }

  const response = await fetch(GNANI_API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "X-API-Key-ID": apiKey,
    },

    body: JSON.stringify({
      model: GNANI_MODEL,

      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content:
            typeof context === "string"
              ? context
              : JSON.stringify(context),
        },
      ],

      reasoning_effort: "none",
      temperature: 0.3,
      max_tokens: 2048,
    }),

    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const error = new Error(
      `Gnani API request failed: ${response.status}`
    );

    error.code = "GNANI_API_ERROR";
    error.status = 502;
    throw error;
  }

  const data = await response.json();

  const content = data.choices?.[0]?.message?.content;

  if (!content || !content.trim()) {
    throw new Error("Gnani returned an empty response.");
  }

  return content;
}

module.exports = {
  generateGnaniResponse,
  GNANI_MODEL,
};
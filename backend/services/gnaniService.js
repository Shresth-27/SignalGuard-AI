const GNANI_API_URL =
  "https://api.vachana.ai/v1/chat/completions";

const GNANI_MODEL = "evon-v3.5";

async function generateGnaniResponse(systemPrompt, context) {
  const apiKey = process.env.GNANI_API_KEY?.trim();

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
    }),

    signal: AbortSignal.timeout(60000),
  });

  const rawBody = await response.text();

  let data;

  try {
    data = JSON.parse(rawBody);
  } catch {
    data = {};
  }

  if (!response.ok) {
    console.error("[Gnani HTTP Status]", response.status);

    const providerCode = data.error?.code || data.code;

    if (
      typeof providerCode === "string" &&
      /^[A-Z0-9_-]{1,64}$/i.test(providerCode)
    ) {
      console.error("[Gnani Error Code]", providerCode);
    }

    const error = new Error(
      `Gnani API request failed: ${response.status}`
    );

    error.code = "GNANI_API_ERROR";
    error.status = 502;
    throw error;
  }

  const content = data.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    console.error(
      "[Gnani Empty Response]",
      data.choices?.[0]?.finish_reason || "unknown"
    );

    const error = new Error("Gnani returned an empty response.");
    error.code = "GNANI_EMPTY_RESPONSE";
    error.status = 502;
    throw error;
  }

  console.log("[Gnani] Response generated successfully.");

  return content.trim();
}

module.exports = {
  generateGnaniResponse,
  GNANI_MODEL,
};
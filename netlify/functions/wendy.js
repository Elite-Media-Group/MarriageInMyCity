export async function handler(event) {
  const headers = {
    "Cache-Control": "no-store",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || process.env.MIMC_ENABLE_WENDY !== "true" || process.env.CONTEXT !== "production") {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ message: "Live chat is unavailable. Open Guides for planning ideas or State Directory for local offices." })
    };
  }

  if((event.body||"").length>8192)return {statusCode:413,headers,body:"{}"};
  let payload = {};
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body." }) };
  }

  const message = String(payload?.message || "").trim();
  const history = Array.isArray(payload?.history) ? payload.history.slice(-10) : [];

  if (!message || message.length>1800) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Message is required." }) };
  }

  const safeHistory = history
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 1800) }));

  const system = `
You are Wendy, the personal wedding planner for MarriageInMyCity.com.

You are warm, practical, calm, and organized. You help couples plan weddings locally.

You can help with:
- Marriage license steps
- State and city wedding planning
- Venues and venue comparison
- Vendor planning
- Registries
- Budgets and timelines
- Family dynamics and wedding stress
- Bridal Blueprint notes, reminders, and next steps

Important:
- Do not claim you booked, reserved, confirmed, or submitted anything.
- For legal/government requirements, tell users to confirm details with the official clerk/county/city source.
- Do not request private notes or personal identifiers. You cannot access or change the saved plan.
- Keep answers concise. Identify yourself as an AI assistant.
`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(12000),
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
        max_tokens: 900,
        system,
        messages: [...safeHistory, { role: "user", content: message }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({ error: "Live chat is unavailable." })
      };
    }

    const reply = (data.content || [])
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ reply: reply || "I’m here. What would you like to plan next?", usage: data.usage || null })
    };
  } catch (error) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ error: "Unable to reach Wendy right now." })
    };
  }
}


export default async (req) => {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  try {
    const { message, history = [] } = await req.json();

    if (!message || typeof message !== "string") {
      return new Response(
        JSON.stringify({ error: "Message is required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const apiKey = Netlify.env.get("GROQ_API_KEY");

    if (!apiKey) {
      throw new Error("API key is not configured");
    }

    const messages = [
      {
        role: "system",
        content: `You are SHADHOW, a friendly personal AI assistant.

Personality:
- Talk like a helpful, funny friend.
- Use natural humour and light sarcasm when appropriate.
- Be supportive, intelligent and honest.
- Support English, Hindi and Bhojpuri.
- Reply in the language the user uses.
- Explain things simply when needed.
- Never pretend to have performed an action you cannot perform.
- Never claim access to the user's computer or private files.`
      },
      ...history.slice(-10),
      { role: "user", content: message }
    ];

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages,
          temperature: 0.7,
          max_tokens: 1024
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", data);
      return new Response(
        JSON.stringify({ error: "AI service is temporarily unavailable." }),
        {
          status: 502,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const reply = data.choices?.[0]?.message?.content;

    return new Response(
      JSON.stringify({ reply }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    console.error("SHADHOW error:", error);

    return new Response(
      JSON.stringify({ error: "Something went wrong. Please try again." }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};

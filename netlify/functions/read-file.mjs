
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const { fileName, fileType, content } = await req.json();

    if (!fileName || !content) {
      return json({ error: "Please select a file." }, 400);
    }

    if (content.length > 100000) {
      return json({
        error: "This file is too large. Please use a smaller file."
      }, 413);
    }

    const allowed = [
      "text/plain",
      "text/markdown"
    ];

    if (!allowed.includes(fileType)) {
      return json({
        error: "For now, please upload TXT or Markdown files."
      }, 415);
    }

    const apiKey = Netlify.env.get("GROQ_API_KEY");

    if (!apiKey) {
      return json({ error: "AI service is not configured." }, 500);
    }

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
          messages: [
            {
              role: "system",
              content: "You are SHADHOW's document reader. Read the supplied document carefully. Answer questions using its contents. If information is not present, say so honestly. Support English, Hindi and Bhojpuri."
            },
            {
              role: "user",
              content: `Read this document: ${fileName}\n\n${content}\n\nSummarize what this document contains and tell me what questions I can ask about it.`
            }
          ],
          temperature: 0.4,
          max_tokens: 1200
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return json({ error: "AI could not read this file right now." }, 502);
    }

    return json({
      reply: data.choices?.[0]?.message?.content || "No response received."
    });

  } catch (error) {
    console.error("File reader error:", error);
    return json({ error: "Unable to process this file." }, 500);
  }
};

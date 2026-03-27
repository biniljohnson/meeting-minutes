import { Groq } from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function transcribeAudio(audioBase64: string): Promise<string> {
  const audioBuffer = Buffer.from(audioBase64, "base64");
  const file = new File([audioBuffer], "audio.webm", { type: "audio/webm" });

  const completion = await groq.audio.transcriptions.create({
    model: "whisper-large-v3",
    file: file,
  });

  if (!completion.text) {
    throw new Error("No transcription from Whisper");
  }

  return completion.text;
}

const SYSTEM_PROMPT = `You are a professional meeting minutes assistant. Given a meeting transcript, you will produce a structured summary with a title, a concise summary paragraph, and a list of actionable tasks (if any are mentioned).

Extract:
- The meeting title (inferred from context)
- A summary of what was discussed (2-4 sentences)
- All action items / tasks mentioned, including:
  - Task description
  - Who it's assigned to (if mentioned, otherwise leave blank)
  - Deadline (if explicitly mentioned, otherwise leave blank)
- List of participants mentioned in the transcript (extract names/roles mentioned)

Respond ONLY with valid JSON in this exact format (no markdown, no extra text):
{
  "meetingTitle": "string",
  "summary": "string (2-4 sentences)",
  "tasks": [
    {
      "id": "1",
      "title": "task description",
      "assignee": "name or empty string",
      "deadline": "date string or empty string",
      "completed": false
    }
  ],
  "participants": ["name1", "name2"],
  "date": "YYYY-MM-DD"
}

If no tasks are found, return an empty tasks array.
If no participants are mentioned, return an empty participants array.
Never invent information — only use what is explicitly in the transcript.`;

export async function processMeetingWithGroq(transcript: string, participants?: string[], meetingTitle?: string): Promise<{
  meetingTitle: string;
  summary: string;
  tasks: Array<{
    id: string;
    title: string;
    assignee: string;
    deadline: string;
    completed: boolean;
  }>;
  participants: string[];
  date: string;
}> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Meeting title (if known): ${meetingTitle || "Not provided"}\nParticipants (if known): ${participants?.join(", ") || "Not provided"}\n\nTranscript:\n${transcript}`,
      },
    ],
    temperature: 0.3,
    max_tokens: 2048,
    response_format: { type: "json_object" },
  });

  const result = completion.choices[0]?.message?.content;
  if (!result) {
    throw new Error("No response from Groq");
  }

  return JSON.parse(result);
}

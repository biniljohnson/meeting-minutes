import { NextRequest, NextResponse } from "next/server";
import { processMeetingWithGroq, transcribeAudio } from "@/lib/groq";
import { z } from "zod";

const RequestSchema = z.object({
  transcript: z.string().optional(),
  audioBase64: z.string().optional(),
  participants: z.array(z.string()).optional(),
  meetingTitle: z.string().optional(),
}).refine((data) => data.transcript || data.audioBase64, {
  message: "Either transcript or audioBase64 is required",
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors },
        { status: 400 }
      );
    }

    const { transcript, audioBase64, participants, meetingTitle } = parsed.data;

    let finalTranscript = transcript;

    if (audioBase64) {
      finalTranscript = await transcribeAudio(audioBase64);
    }

    if (!finalTranscript?.trim()) {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 }
      );
    }

    const result = await processMeetingWithGroq(
      finalTranscript,
      participants,
      meetingTitle
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error processing meeting:", error);
    return NextResponse.json(
      { error: "Failed to process meeting transcript" },
      { status: 500 }
    );
  }
}

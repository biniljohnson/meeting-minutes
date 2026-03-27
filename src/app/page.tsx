"use client";

import { useState } from "react";
import type { MeetingMinutes, ProcessMeetingRequest } from "@/lib/types";

export default function Home() {
  const [meetingTitle, setMeetingTitle] = useState("");
  const [participants, setParticipants] = useState("");
  const [transcript, setTranscript] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioName, setAudioName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MeetingMinutes | null>(null);

  // Email state
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  async function handleProcess(e: React.FormEvent) {
    e.preventDefault();
    if (!transcript.trim() && !audioFile) {
      setError("Please enter a transcript or upload an audio file");
      return;
    }

    setIsProcessing(true);
    setError("");
    setResult(null);
    setEmailSent(false);

    let audioBase64: string | undefined;
    if (audioFile) {
      const buffer = await audioFile.arrayBuffer();
      audioBase64 = btoa(
        new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );
    }

    const payload: ProcessMeetingRequest = {
      transcript: transcript.trim() || undefined,
      audioBase64,
      participants: participants
        ? participants.split(",").map((p) => p.trim()).filter(Boolean)
        : undefined,
      meetingTitle: meetingTitle.trim() || undefined,
    };

    try {
      const res = await fetch("/api/process-meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to process meeting");
      }

      const data = await res.json();
      setResult(data);
      setEmailSubject(`Meeting Minutes: ${data.meetingTitle || "Meeting"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!emailTo.trim() || !result) {
      setEmailError("Please enter at least one recipient");
      return;
    }

    setIsSendingEmail(true);
    setEmailError("");

    const toEmails = emailTo.split(",").map((e) => e.trim()).filter(Boolean);

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: toEmails,
          subject: emailSubject || `Meeting Minutes: ${result.meetingTitle}`,
          meetingMinutes: result,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send email");
      }

      setEmailSent(true);
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSendingEmail(false);
    }
  }

  function toggleTaskCompletion(taskId: string) {
    if (!result) return;
    setResult({
      ...result,
      tasks: result.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    });
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          📋 Meeting Minutes
        </h1>
        <p className="text-slate-500">
          Upload audio or paste a transcript, get a summary with action items — then email it
        </p>
      </div>

      {/* INPUT FORM */}
      <form
        onSubmit={handleProcess}
        className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Meeting Title{" "}
            <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={meetingTitle}
            onChange={(e) => setMeetingTitle(e.target.value)}
            placeholder="e.g. Q1 Planning Review"
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Participants{" "}
            <span className="text-slate-400 font-normal">
              (optional, comma-separated)
            </span>
          </label>
          <input
            type="text"
            value={participants}
            onChange={(e) => setParticipants(e.target.value)}
            placeholder="e.g. Alice, Bob, Charlie"
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Audio File{" "}
            <span className="text-slate-400 font-normal">(optional — takes precedence over text)</span>
          </label>
          <div className="flex items-center gap-3">
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setAudioFile(file);
                setAudioName(file?.name || "");
              }}
              className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {audioName && (
              <span className="text-sm text-slate-500 truncate max-w-[200px]">{audioName}</span>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Transcript{" "}
            <span className="text-slate-400 font-normal">(optional — used if no audio)</span>
          </label>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste your meeting transcript here..."
            rows={10}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-y font-mono text-sm leading-relaxed"
          />
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isProcessing}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-6 rounded-lg transition disabled:cursor-not-allowed"
        >
          {isProcessing ? "Processing..." : "Generate Meeting Minutes"}
        </button>
      </form>

      {/* RESULTS */}
      {result && (
        <>
          {/* Summary Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {result.meetingTitle || "Meeting Summary"}
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  {result.date}
                  {result.participants.length > 0 &&
                    ` · ${result.participants.join(", ")}`}
                </p>
              </div>
              {result.participants.length > 0 && (
                <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                  {result.participants.length} participant
                  {result.participants.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">
              Summary
            </h3>
            <p className="text-slate-800 leading-relaxed bg-slate-50 rounded-lg p-4 mb-0">
              {result.summary}
            </p>
          </div>

          {/* Tasks Card */}
          {result.tasks.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
              <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                Action Items
              </h3>
              <div className="space-y-2">
                {result.tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border transition ${
                      task.completed
                        ? "bg-slate-50 border-slate-100"
                        : "bg-white border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <button
                      onClick={() => toggleTaskCompletion(task.id)}
                      className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${
                        task.completed
                          ? "bg-green-500 border-green-500 text-white"
                          : "border-slate-300 hover:border-blue-500"
                      }`}
                    >
                      {task.completed && (
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm ${
                          task.completed
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex gap-4 mt-1">
                        {task.assignee && (
                          <span className="text-xs text-slate-500">
                            👤 {task.assignee}
                          </span>
                        )}
                        {task.deadline && (
                          <span className="text-xs text-amber-600">
                            📅 {task.deadline}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Email Form */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
              Send to Participants
            </h3>

            {emailSent ? (
              <div className="bg-green-50 text-green-700 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
                <svg
                  className="w-5 h-5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                Email sent successfully!
              </div>
            ) : (
              <form onSubmit={handleSendEmail} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Recipients{" "}
                    <span className="text-slate-400 font-normal">
                      (comma-separated emails)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="alice@example.com, bob@example.com"
                    className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>

                {emailError && (
                  <div className="bg-red-50 text-red-600 rounded-lg px-4 py-3 text-sm">
                    {emailError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold py-3 px-6 rounded-lg transition disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSendingEmail ? (
                    "Sending..."
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                      Send via Email
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </main>
  );
}

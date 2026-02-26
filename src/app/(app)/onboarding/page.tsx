"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createFireProfile } from "@/app/actions/onboarding";
import { AGE_MIN, AGE_MAX } from "@/lib/config/fire";
import type { FireType } from "@/types/portfolio";

type Message = { role: "ai" | "user"; text: string };
type Answers = Partial<{
  current_age: number;
  target_retirement_age: number;
  annual_income: number;
  monthly_expenses: number;
  fire_type: FireType;
}>;

const FIRE_OPTIONS: { value: FireType; label: string; desc: string }[] = [
  { value: "lean",    label: "Lean",    desc: "Minimal lifestyle" },
  { value: "regular", label: "Regular", desc: "Current lifestyle" },
  { value: "fat",     label: "Fat",     desc: "Comfortable with extras" },
  { value: "coast",   label: "Coast",   desc: "Just cover expenses" },
  { value: "barista", label: "Barista", desc: "Part-time covers the gap" },
];

type Question = {
  key: keyof Answers;
  prompt: string;
  type: "number" | "select";
  validate: (v: string, answers: Answers) => string | null;
  parse: (v: string) => number | FireType;
};

const QUESTIONS: Question[] = [
  {
    key: "current_age",
    prompt: "How old are you?",
    type: "number",
    validate: (v) => {
      const n = parseInt(v);
      return isNaN(n) || n < AGE_MIN || n > AGE_MAX ? `Enter a valid age (${AGE_MIN}–${AGE_MAX})` : null;
    },
    parse: (v) => parseInt(v),
  },
  {
    key: "target_retirement_age",
    prompt: "What age are you aiming to retire?",
    type: "number",
    validate: (v, answers) => {
      const n = parseInt(v);
      if (isNaN(n)) return "Enter a valid age";
      if (answers.current_age && n <= answers.current_age)
        return `Must be greater than ${answers.current_age}`;
      return null;
    },
    parse: (v) => parseInt(v),
  },
  {
    key: "annual_income",
    prompt: "What's your annual income? (e.g. 120000)",
    type: "number",
    validate: (v) => {
      const n = parseFloat(v.replace(/,/g, ""));
      return !isFinite(n) || n < 0 ? "Enter a valid amount" : null;
    },
    parse: (v) => parseFloat(v.replace(/,/g, "")),
  },
  {
    key: "monthly_expenses",
    prompt: "What are your monthly expenses? (e.g. 4000)",
    type: "number",
    validate: (v) => {
      const n = parseFloat(v.replace(/,/g, ""));
      return !isFinite(n) || n < 0 ? "Enter a valid amount" : null;
    },
    parse: (v) => parseFloat(v.replace(/,/g, "")),
  },
  {
    key: "fire_type",
    prompt: "Which FIRE type fits you best?",
    type: "select",
    validate: () => null,
    parse: (v) => v as FireType,
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    { role: "ai", text: QUESTIONS[0].prompt },
  ]);
  const [input, setInput] = useState("");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    if (!isPending) inputRef.current?.focus();
  }, [messages, isPending]);

  function submit(userText: string, parsed: number | FireType) {
    const next = currentQ + 1;
    const newAnswers = { ...answers, [QUESTIONS[currentQ].key]: parsed };
    setAnswers(newAnswers);

    const newMessages: Message[] = [
      ...messages,
      { role: "user", text: userText },
    ];

    if (next < QUESTIONS.length) {
      newMessages.push({ role: "ai", text: QUESTIONS[next].prompt });
      setMessages(newMessages);
      setCurrentQ(next);
    } else {
      newMessages.push({ role: "ai", text: "Great, calculating your FIRE number..." });
      setMessages(newMessages);
      startTransition(async () => {
        const err = await createFireProfile(newAnswers as Required<Answers>);
        if (err) {
          setMessages((prev) => [...prev, { role: "ai", text: `Something went wrong: ${err}` }]);
        } else {
          router.push("/onboarding/assets");
        }
      });
    }

    setInput("");
    setErrorMsg("");
  }

  function handleSend() {
    const q = QUESTIONS[currentQ];
    if (q.type === "select") return;
    const trimmed = input.trim();
    if (!trimmed) return;
    const err = q.validate(trimmed, answers);
    if (err) { setErrorMsg(err); return; }
    submit(trimmed, q.parse(trimmed));
  }

  const isSelect = QUESTIONS[currentQ]?.type === "select";
  const isDone = isPending || currentQ >= QUESTIONS.length;

  return (
    <main className="flex h-screen flex-col bg-[var(--color-surface-900)]">
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--color-surface-600)] px-6 py-4">
        <h1 className="text-base font-semibold text-white">FIRE Profile</h1>
        <p className="text-xs text-slate-500">
          Step {Math.min(currentQ + 1, QUESTIONS.length)} of {QUESTIONS.length}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-lg space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "ai"
                    ? "bg-[var(--color-surface-600)] text-white"
                    : "bg-[var(--color-accent)] text-black font-medium"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {/* FIRE type chips */}
          {isSelect && !isDone && (
            <div className="flex flex-wrap gap-2 pt-1">
              {FIRE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => submit(opt.label, opt.value)}
                  className="rounded-xl border border-[var(--color-surface-600)] px-4 py-2 text-sm text-slate-300 transition hover:border-[var(--color-accent)] hover:text-white"
                >
                  <span className="font-medium">{opt.label}</span>
                  <span className="ml-1.5 text-slate-500">— {opt.desc}</span>
                </button>
              ))}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input bar */}
      {!isSelect && !isDone && (
        <div className="shrink-0 border-t border-[var(--color-surface-600)] px-6 py-4">
          <div className="mx-auto max-w-lg">
            {errorMsg && <p className="mb-2 text-xs text-red-400">{errorMsg}</p>}
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); setErrorMsg(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type your answer..."
                className="flex-1 rounded-xl border border-[var(--color-surface-600)] bg-[var(--color-surface-900)] px-4 py-2.5 text-sm text-white placeholder-slate-600 outline-none focus:border-[var(--color-accent)]"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

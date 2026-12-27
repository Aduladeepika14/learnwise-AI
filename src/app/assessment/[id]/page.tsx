"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function AssessmentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/assessments/${id}/start`, { method: "POST" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (data?.mode !== "student" || !data?.attempt?.endsAt || result) return;

    const tick = () => {
      const left = Math.max(
        0,
        Math.floor(
          (new Date(data.attempt.endsAt).getTime() - Date.now()) / 1000,
        ),
      );

      setSeconds(left);

      if (left === 0) submit();
    };

    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [data?.attempt?.endsAt, result]);

  async function submit() {
    if (!data || busy || result || data.mode !== "student") return;

    setBusy(true);

    const r = await fetch(`/api/assessments/${id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: data.attempt.id,
        answers: Object.entries(answers).map(([questionId, selected]) => ({
          questionId,
          selected,
        })),
      }),
    });

    const d = await r.json();
    setBusy(false);

    if (!r.ok) {
      setError(d.error);
      return;
    }

    setResult(d);
  }

  if (error) {
    return (
      <main className="max-w-xl mx-auto p-8">
        <div className="panel p-6">
          <h1 className="font-bold text-xl">Assessment unavailable</h1>
          <p className="my-3 text-red-600">{error}</p>
          <button className="btn" onClick={() => router.push("/dashboard")}>
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  if (!data) return <p className="p-10">Loading assessment…</p>;

  if (result) {
    return (
      <main className="max-w-xl mx-auto p-8">
        <div className="panel p-8 text-center">
          <div className="text-3xl mb-3">🎉</div>
          <h1 className="text-2xl font-bold">Assessment submitted</h1>
          <p className="text-5xl font-bold text-violet-700 my-5">
            {result.percentage}%
          </p>
          <p>
            {result.score} marks · {result.passed ? "Passed" : "Not passed yet"}
          </p>
          <p className="text-sm text-gray-500 mt-4">
            Correct answers are withheld until the instructor releases results.
          </p>
          <button
            className="btn mt-6"
            onClick={() => router.push("/dashboard")}
          >
            Return to dashboard
          </button>
        </div>
      </main>
    );
  }

  const isPreview = data.mode === "preview";

  return (
    <main className="max-w-3xl mx-auto p-5 md:p-8">
      <header className="flex justify-between items-center mb-6 gap-3">
        <div>
          <p className="text-sm text-gray-500">
            {isPreview ? "Instructor Preview" : "Assessment"}
          </p>
          <h1 className="text-2xl font-bold">{data.assessment.title}</h1>
          {isPreview && (
            <p className="text-sm text-gray-500 mt-2">
              {data.assessment.course} · {data.assessment.durationMinutes} min ·
              Pass {data.assessment.passingMarks} marks ·{" "}
              {data.assessment.status}
            </p>
          )}
        </div>

        {isPreview ? (
          <span className="text-sm font-semibold text-violet-700 bg-violet-50 px-3 py-2 rounded-lg">
            Preview mode
          </span>
        ) : (
          <div className="panel px-4 py-3 font-mono text-lg">
            ⏱ {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </div>
        )}
      </header>

      <div className="space-y-4">
        {data.questions.map((q: any, i: number) => (
          <section className="panel p-5" key={q.id}>
            <p className="text-xs text-gray-500 mb-2">
              QUESTION {i + 1} · {q.marks} marks
            </p>
            <h2 className="font-semibold mb-4">{q.prompt}</h2>

            <div className="space-y-2">
              {q.options.map((o: string, j: number) => (
                <label
                  key={j}
                  className={`flex gap-3 items-center border rounded-xl p-3 ${
                    !isPreview && answers[q.id] === j
                      ? "border-violet-500 bg-violet-50"
                      : ""
                  }`}
                >
                  {!isPreview && (
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === j}
                      onChange={() => setAnswers((a) => ({ ...a, [q.id]: j }))}
                    />
                  )}
                  {o}
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>

      {isPreview ? (
        <button
          className="btn w-full mt-6"
          onClick={() => router.push("/dashboard")}
        >
          Back to dashboard
        </button>
      ) : (
        <>
          <button className="btn w-full mt-6" onClick={submit} disabled={busy}>
            {busy ? "Submitting…" : "Submit assessment"}
          </button>
          <p className="text-xs text-gray-500 text-center mt-3">
            Your timer is tied to the server-side attempt and continues after
            refresh.
          </p>
        </>
      )}
    </main>
  );
}

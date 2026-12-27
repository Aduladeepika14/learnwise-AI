"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function LoginPage() {
  const [email, setEmail] = useState("student@learnwise.demo"),
    [password, setPassword] = useState("Demo@12345"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) {
      setError(d.error || "Login failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }
  return (
    <main className="min-h-screen grid md:grid-cols-2 bg-white">
      <section
        className="hidden md:flex flex-col justify-between p-14 text-white"
        style={{ background: "linear-gradient(145deg,#25234f,#635bdb)" }}
      >
        <div className="text-2xl font-bold">✦ LearnWise AI</div>
        <div>
          <p className="text-4xl font-bold leading-tight max-w-lg">
            Make every learning moment count.
          </p>
          <p className="mt-5 text-white/75">
            Assess understanding. Discover learning gaps. Build stronger
            outcomes.
          </p>
        </div>
        <p className="text-sm text-white/60">
          AI-powered learning and assessment
        </p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="text-2xl font-bold mb-2">Welcome back</div>
          <p className="text-gray-500 mb-8">
            Sign in to your LearnWise workspace.
          </p>
          <label className="text-sm font-semibold">Email</label>
          <input
            className="field mt-2 mb-4"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label className="text-sm font-semibold">Password</label>
          <input
            className="field mt-2 mb-5"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
          <button className="btn w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

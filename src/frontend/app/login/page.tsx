"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { ErrorText } from "@/components/ui";

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in -> go to the catalog.
  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, fullName);
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? mode === "login" && err.status === 401
            ? "Invalid email or password."
            : err.message
          : "Something went wrong.",
      );
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 flex rounded-lg border border-zinc-200 bg-white p-1 text-sm font-medium">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`flex-1 rounded-md py-2 capitalize ${
              mode === m ? "bg-zinc-900 text-white" : "text-zinc-600"
            }`}
          >
            {m === "login" ? "Log in" : "Register"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold">
          {mode === "login" ? "Welcome back" : "Create an account"}
        </h1>

        {mode === "register" && (
          <label className="block space-y-1">
            <span className="text-sm text-zinc-600">Full name</span>
            <input
              className={input}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>
        )}

        <label className="block space-y-1">
          <span className="text-sm text-zinc-600">Email</span>
          <input
            type="email"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm text-zinc-600">Password</span>
          <input
            type="password"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <ErrorText>{error}</ErrorText>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
    </div>
  );
}

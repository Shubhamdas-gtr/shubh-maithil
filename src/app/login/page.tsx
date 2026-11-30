"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const supabase = createBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    // A valid password proves who you are, not that you may manage the
    // catalog. Check membership here so a rejected account is told why,
    // instead of being bounced back from /manage with no explanation.
    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");

    if (adminError || !isAdmin) {
      await supabase.auth.signOut();
      setLoading(false);
      setMessage(
        adminError
          ? "Could not verify admin access. Please try again."
          : "This account is not an approved admin."
      );
      return;
    }

    setLoading(false);
    router.replace("/manage");
    router.refresh();
  }

  return (
    <section className="mx-auto flex min-h-[65vh] w-full max-w-4xl items-center px-4 py-10">
      <div className="grid w-full gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-semibold text-red-800">Owner access</p>
          <h1 className="mt-1 text-2xl font-bold text-stone-900">
            Sign in as admin
          </h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            Only for approved Shubh Maithil catalog admins.
          </p>
          <label className="mt-6 block text-sm font-medium text-stone-800">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-amber-200 px-3 outline-none focus:border-red-800 focus:ring-2 focus:ring-red-900/10"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-stone-800">
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-amber-200 px-3 outline-none focus:border-red-800 focus:ring-2 focus:ring-red-900/10"
            />
          </label>
          {message ? (
            <p className="mt-4 text-sm text-red-700">{message}</p>
          ) : null}
          <button
            disabled={loading}
            className="mt-6 min-h-[44px] w-full rounded-lg bg-red-900 px-4 py-2 font-semibold text-amber-50 disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="flex flex-col justify-center rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-red-800">Just shopping?</p>
          <h2 className="mt-1 text-2xl font-bold text-stone-900">
            Explore as a buyer
          </h2>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            No account and no sign-in. Browse the full catalog and place your
            order on WhatsApp.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-900 px-4 py-2 text-sm font-semibold text-red-900 transition hover:bg-red-900 hover:text-amber-50"
          >
            Browse the catalog
          </Link>
        </div>
      </div>
    </section>
  );
}

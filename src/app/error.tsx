"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-5 py-20 text-center">
      <p className="font-viga text-[11px] uppercase tracking-[0.24em] text-[#b63725]">
        Something went wrong
      </p>
      <h1 className="mt-4 font-viga text-[clamp(2.2rem,5.5vw,3.6rem)] leading-[0.98] tracking-[-0.05em] text-[#19221f]">
        The shop could not load this page.
      </h1>
      <p className="mt-4 max-w-md font-viga text-sm leading-6 text-[#19221f]/65">
        Your cart is safe. Try again, or return to the collection and order on
        WhatsApp.
      </p>
      {error.digest ? (
        <p className="mt-2 font-viga text-[11px] text-[#19221f]/40">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center bg-[#19221f] px-6 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725]"
        >
          Try again
        </button>
        <Link
          href="/#catalog"
          className="inline-flex min-h-12 items-center border border-[#19221f]/20 px-6 font-viga text-sm text-[#19221f] transition hover:border-[#19221f]/50"
        >
          Back to the collection
        </Link>
      </div>
    </section>
  );
}

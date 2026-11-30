import Link from "next/link";

export const metadata = {
  title: "Page not found | Shubh Maithil",
};

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-5 py-20 text-center">
      <p className="font-viga text-[11px] uppercase tracking-[0.24em] text-[#b63725]">
        404
      </p>
      <h1 className="mt-4 font-viga text-[clamp(2.4rem,6vw,4rem)] leading-[0.98] tracking-[-0.05em] text-[#19221f]">
        This page is not in the shop.
      </h1>
      <p className="mt-4 max-w-md font-viga text-sm leading-6 text-[#19221f]/65">
        The link may be old, or the product may have been removed. The
        collection is still one click away.
      </p>
      <Link
        href="/#catalog"
        className="mt-8 inline-flex min-h-12 items-center bg-[#19221f] px-6 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725]"
      >
        Browse the collection
      </Link>
    </section>
  );
}

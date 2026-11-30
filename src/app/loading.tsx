export default function Loading() {
  return (
    <div
      aria-label="Loading the shop"
      role="status"
      className="mx-auto w-full max-w-[1440px] animate-pulse px-4 py-10 sm:px-5 sm:py-14"
    >
      <div className="h-[46vh] min-h-[280px] w-full bg-[#f3e6d4]" />
      <div className="mt-10 h-10 w-2/3 max-w-xl bg-[#f3e6d4]" />
      <div className="mt-3 h-4 w-1/2 max-w-md bg-[#f3e6d4]" />
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="border border-[#19221f]/10">
            <div className="aspect-[5/4] w-full bg-[#f3e6d4]" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-1/3 bg-[#f3e6d4]" />
              <div className="h-4 w-2/3 bg-[#f3e6d4]" />
              <div className="h-3 w-1/4 bg-[#f3e6d4]" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

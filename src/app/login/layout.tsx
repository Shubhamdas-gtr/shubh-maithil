import type { Metadata } from "next";

/**
 * `/login` is a client component, so it cannot export metadata itself.
 * Keeping the admin entrance out of search results is a layout concern.
 */
export const metadata: Metadata = {
  title: "Owner sign in | Shubh Maithil",
  robots: { index: false, follow: false },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

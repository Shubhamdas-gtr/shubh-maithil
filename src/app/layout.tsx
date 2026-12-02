import type { Metadata, Viewport } from "next";
import { Rozha_One, Viga } from "next/font/google";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { CartDrawer } from "@/components/CartDrawer";
import { Navbar } from "@/components/Navbar";
import { getStoreSettings } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/site";
import { resolveWhatsAppNumber } from "@/lib/whatsapp";
import "./globals.css";

// Both families ship a single weight (400, normal). Never pair them with
// font-bold/font-semibold: the browser would synthesise a weight and distort
// the letterforms. Hierarchy comes from size, colour and spacing instead.
const rozhaOne = Rozha_One({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-rozha-loaded",
  display: "swap",
});

const viga = Viga({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-viga-loaded",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Shubh Maithil | Authentic Mithila Products",
  description:
    "Browse authentic Mithila products and place your order on WhatsApp.",
  applicationName: "Shubh Maithil",
  openGraph: {
    title: "Shubh Maithil | Authentic Mithila Products",
    description:
      "Browse authentic Mithila products and place your order on WhatsApp.",
    type: "website",
    locale: "en_IN",
    siteName: "Shubh Maithil",
    url: "/",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "शुभ मैथिल भंडार घर — authentic Mithila products, ordered on WhatsApp.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shubh Maithil | Authentic Mithila Products",
    description:
      "Browse authentic Mithila products and place your order on WhatsApp.",
    images: ["/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#fffaf2",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getStoreSettings();
  const storeName = settings?.store_name ?? "Shubh Maithil";
  const whatsapp = resolveWhatsAppNumber(settings?.whatsapp_number ?? "");
  const year = new Date().getFullYear();

  return (
    <html
      lang="en"
      className={`${rozhaOne.variable} ${viga.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-[#19221f] focus:px-4 focus:py-3 focus:font-viga focus:text-sm focus:text-[#fff7e8]"
        >
          Skip to content
        </a>
        <Navbar />
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="mt-16 bg-[#19221f] text-[#fff7e8]">
          <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-5 py-12 sm:grid-cols-[1.2fr_0.8fr] sm:py-14">
            <div>
              <p
                lang="hi"
                className="font-rozha text-3xl leading-none tracking-[-0.03em] sm:text-4xl"
              >
                शुभ मैथिल भंडार घर
              </p>
              <p className="mt-4 max-w-sm font-viga text-sm leading-6 text-[#fff7e8]/70">
                Familiar things from Mithila, chosen for the way you live now.
              </p>
            </div>
            <div className="sm:text-right">
              {whatsapp ? (
                <a
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                    `Namaste ${storeName}! I would like to place an order.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 border-b border-[#fff7e8]/30 font-viga text-sm transition hover:border-[#fff7e8] sm:justify-end"
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  Chat with the shop
                </a>
              ) : null}
              <p className="mt-4 font-viga text-xs leading-6 text-[#fff7e8]/55">
                Orders are confirmed on WhatsApp.
              </p>
              <p className="mt-4">
                <Link
                  href="/manage"
                  className="inline-flex min-h-11 items-center font-viga text-xs text-[#fff7e8]/55 underline-offset-4 transition hover:text-[#fff7e8] hover:underline sm:justify-end"
                >
                  Owner sign in
                </Link>
              </p>
            </div>
          </div>
          <div className="border-t border-[#fff7e8]/12">
            <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 py-4 font-viga text-[11px] text-[#fff7e8]/45">
              <p>
                © {year} {storeName}. Mithila, India.
              </p>
              <p>Made for WhatsApp ordering.</p>
            </div>
          </div>
        </footer>
        <CartDrawer
          whatsappNumber={settings?.whatsapp_number ?? ""}
          storeName={storeName}
        />
      </body>
    </html>
  );
}

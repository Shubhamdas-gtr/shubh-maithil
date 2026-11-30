import Image from "next/image";
import { ArrowDownRight, MessageCircle } from "lucide-react";
import { resolveWhatsAppNumber } from "@/lib/whatsapp";

interface HeroProps {
  whatsappNumber: string;
  storeName?: string;
}

export function Hero({ whatsappNumber, storeName = "Shubh Maithil" }: HeroProps) {
  const phone = resolveWhatsAppNumber(whatsappNumber);
  const whatsappUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(`Namaste ${storeName}! I would like to place an order.`)}`
    : null;

  return (
    <section className="px-2 pt-2 sm:px-5 sm:pt-5">
      <div className="hero-frame mx-auto grid w-full max-w-[1440px] overflow-hidden bg-[#b63725] lg:min-h-[min(720px,calc(100svh-96px))] lg:grid-cols-[minmax(0,0.93fr)_minmax(440px,1.07fr)]">
        <div className="relative order-2 flex flex-col justify-between px-6 pb-7 pt-8 text-[#fff7e8] sm:px-10 sm:pb-10 sm:pt-12 lg:order-1 lg:px-14 lg:py-14 xl:px-20">
          <div className="hero-line absolute left-0 top-0 h-2 w-full opacity-90" />
          <div>
            <p className="font-viga text-[11px] uppercase tracking-[0.22em] text-[#fff7e8]">{storeName} · Mithila, India</p>
            <h1 lang="hi" className="mt-7 max-w-xl font-rozha text-[clamp(3.45rem,8vw,7.5rem)] leading-[0.88] tracking-[-0.04em]">जे चाही,<br />जतय चाही</h1>
            <p className="mt-7 max-w-sm font-viga text-base leading-7 text-[#fff7e8] sm:text-lg">Familiar things from Mithila, chosen for the way you live now.</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#catalog" className="group inline-flex min-h-12 items-center gap-3 bg-[#19221f] px-5 font-viga text-sm text-[#fff7e8] transition hover:bg-[#2f3c37]">Browse the collection <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-y-0.5 group-hover:translate-x-0.5" /></a>
            {whatsappUrl ? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 border border-[#fff7e8]/55 px-5 font-viga text-sm transition hover:bg-[#fff7e8] hover:text-[#b63725]"><MessageCircle className="h-4 w-4" /> Ask on WhatsApp</a> : null}
          </div>
        </div>
        <div className="relative order-1 min-h-[300px] overflow-hidden bg-[#e9d7bd] sm:min-h-[460px] lg:order-2 lg:min-h-0">
          {/* Cropped to the text-free half of the artwork: the baked-in
              tagline contradicted the HTML h1 and could not be edited. */}
          <Image src="/images/hero-portrait.webp" alt="A woman in a hand-painted Madhubani sari, with Mithila artwork behind her" fill priority sizes="(min-width: 1024px) 54vw, 100vw" className="object-cover object-[50%_18%] saturate-[0.92] contrast-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#19221f]/75 via-[#19221f]/10 to-transparent" />
          <p className="absolute bottom-5 left-5 font-viga text-[10px] uppercase tracking-[0.2em] text-[#fff7e8] sm:bottom-7 sm:left-7">Rooted here · sent everywhere</p>
        </div>
      </div>
    </section>
  );
}

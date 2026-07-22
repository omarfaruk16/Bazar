"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Banner } from "@/lib/types";

function bannerHref(b: Banner): string {
  switch (b.link_type) {
    case "category":
      return `/category/${b.link_value}`;
    case "product":
      return `/product/${b.link_value}`;
    case "url":
      return b.link_value || "#";
    default:
      return "/offers";
  }
}

export default function HeroCarousel({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    if (banners.length <= 1) return;
    timer.current = setInterval(
      () => setI((v) => (v + 1) % banners.length),
      4000
    );
    return () => clearInterval(timer.current);
  }, [banners.length]);

  if (!banners.length) return null;

  return (
    <div className="px-4 md:px-0">
      <div className="relative overflow-hidden rounded-3xl">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${i * 100}%)` }}
        >
          {banners.map((b) => (
            <Link
              key={b.id}
              href={bannerHref(b)}
              className="relative flex min-w-full flex-col justify-center overflow-hidden rounded-3xl p-6 md:p-9"
              style={{
                background: b.image_url
                  ? undefined
                  : `linear-gradient(135deg, ${b.bg_color ?? "#2F9E5B"}, ${
                      b.bg_color ?? "#2F9E5B"
                    }dd)`,
                color: b.text_color ?? "#fff",
                minHeight: 150,
              }}
            >
              {b.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={b.image_url}
                  alt={b.title ?? ""}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="relative z-10">
                {b.title && (
                  <p className="text-sm font-medium opacity-90">{b.title}</p>
                )}
                {b.subtitle && (
                  <p className="mt-1 text-2xl font-extrabold leading-tight md:text-3xl">
                    {b.subtitle}
                  </p>
                )}
                {b.caption && (
                  <p className="mt-2 text-xs opacity-80">{b.caption}</p>
                )}
              </div>
              {/* decorative circles */}
              <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-8 right-10 h-20 w-20 rounded-full bg-white/10" />
            </Link>
          ))}
        </div>
      </div>

      {banners.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {banners.map((_, idx) => (
            <button
              key={idx}
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setI(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === i ? "w-5 bg-primary" : "w-1.5 bg-primary/30"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

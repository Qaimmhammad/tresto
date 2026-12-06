"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { SITE_URL } from "../../../constants";

type UrlComponentProps = {
  slug: string | null;
};

export default function UrlComponent({ slug }: UrlComponentProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const fullUrl = slug ? `${SITE_URL}/r/${slug}` : null;

  const handleCopy = async () => {
    if (!fullUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-ui-accent px-6 py-5 text-ui-cream sm:flex-row sm:items-center sm:justify-between sm:min-h-[91px]">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">رابط منيو مطعمك</p>
        {fullUrl ? (
          <bdi dir="ltr" className="mt-1 block truncate text-sm opacity-90">{fullUrl}</bdi>
        ) : (
          <p className="mt-1 text-sm opacity-90">لا يتوفر رابط لمطعمك حالياً. يرجى التواصل مع الدعم.</p>
        )}
      </div>
      {fullUrl && (
        <button
          onClick={handleCopy}
          type="button"
          aria-live="polite"
          className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-[10px] bg-white px-5 text-[15px] font-semibold text-ui-accent transition-colors hover:bg-ui-cream"
        >
          {copied ? <Check className="size-[18px]" strokeWidth={1.7} /> : <Copy className="size-[18px]" strokeWidth={1.7} />}
          {copied ? "تم النسخ" : "نسخ الرابط"}
        </button>
      )}
    </section>
  );
}

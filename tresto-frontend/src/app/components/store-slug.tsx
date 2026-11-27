"use client";

import { useEffect } from "react";

export default function StoreSlug({ slug }: { slug: string | null }) {
    useEffect(() => {
        if (slug) {
            localStorage.setItem("slug", slug);
        }
    }, [slug]);

    return null;
}
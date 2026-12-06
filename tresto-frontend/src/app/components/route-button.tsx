"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type ButtonProps = {
    title: string;
    fontSize: number;
    fontWeight: "bold" | "normal" | "semibold";
    type: "submit" | "reset" | "button"
};

export default function RouteButton({
    title,
    fontSize,
    fontWeight,
    type
}: ButtonProps) {

    return (
        <div className="pt-8">
            <button
                type={type}
                style={{ fontSize }}
                className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-white transition-colors hover:cursor-pointer hover:bg-[#9a1e14] ${fontWeight === "bold" ? "font-semibold" : `font-${fontWeight}`}`}
            >
                {title}
                <ArrowLeft size={20} />
            </button>
        </div>
    );
}
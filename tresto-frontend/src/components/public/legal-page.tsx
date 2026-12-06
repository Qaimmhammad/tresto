import type { ReactNode } from "react";
import Link from "next/link";
import PublicShell, { InfoPageLayout } from "./public-shell";

/** Privacy and terms: readable numbered sections separated by fine dividers, beside the red panel. */
export default function LegalPage({
    eyebrow,
    title,
    intro,
    updated,
    sections,
    footer,
}: {
    eyebrow: string;
    title: string;
    intro: ReactNode;
    updated: string;
    sections: string[][];
    footer?: ReactNode;
}) {
    return (
        <PublicShell>
            <InfoPageLayout
                eyebrow={eyebrow}
                title={title}
                intro={
                    <>
                        <p>{intro}</p>
                        <p className="mt-4 text-sm text-ui-muted">{updated}</p>
                    </>
                }
                panel={
                    <>
                        <h2 className="text-[23px] font-semibold">لديك سؤال؟</h2>
                        <p className="mt-3 text-[15px] leading-7 opacity-90">فريقنا جاهز للإجابة عن استفساراتك.</p>
                        <Link
                            href="/contact"
                            className="mt-6 inline-flex h-[46px] w-full items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-ui-accent hover:bg-ui-cream"
                        >
                            اتصل بنا
                        </Link>
                    </>
                }
            >
                <div className="divide-y divide-ui-line border-y border-ui-line">
                    {sections.map(([heading, description], index) => (
                        <section key={heading} className="py-8">
                            <h2 className="text-[23px] font-semibold">
                                {index + 1}. {heading}
                            </h2>
                            <p className="mt-3 text-[15px] leading-8 text-ui-muted">{description}</p>
                        </section>
                    ))}
                </div>
                {footer && <div className="mt-8 text-[15px] leading-8 text-ui-muted">{footer}</div>}
            </InfoPageLayout>
        </PublicShell>
    );
}

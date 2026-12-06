import type { ReactNode } from "react";

/** Page heading row: title and supporting line on the right, page actions on the left. */
export function AdminPageHeader({
    title,
    description,
    actions,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="text-2xl font-semibold leading-tight text-ui-ink sm:text-[30px]">{title}</h1>
                {description && <p className="mt-1.5 text-sm text-ui-muted">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
    );
}

/** Content column of an administration page (1128 wide at the reference size). */
export function AdminPage({ children, className = "" }: { children: ReactNode; className?: string }) {
    return (
        <main dir="rtl" className={`mx-auto w-full max-w-[1192px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 ${className}`}>
            {children}
        </main>
    );
}

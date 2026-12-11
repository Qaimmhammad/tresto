"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, LoaderCircle, RotateCcw, Search, Trash2, Upload } from "lucide-react";
import { callAction } from "@/helpers/action-result";
import { IMAGE_INPUT_ACCEPT, prepareImageForUpload } from "@/helpers/prepare-image";
import { getContrastTextColor, isHexColor } from "@/helpers/color-contrast";
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPES, type BusinessType } from "@/models/business-type";
import { useSubscription } from "../subscription/subscription-provider";
import {
    updateAppearanceAction,
    uploadAppearanceImageAction,
    type AppearanceData,
} from "./actions";

const DEFAULT_PRIMARY = "#B42318";

/** Tested colors that keep readable text on the menu banner. */
const COLOR_PRESETS = ["#B42318", "#C2410C", "#B45309", "#15803D", "#0F766E", "#1D4ED8", "#6D28D9", "#BE185D", "#20211F"];

type Fields = {
    name: string;
    businessType: BusinessType;
    title: string;
    subtitle: string;
    primaryColor: string;
    secondaryColor: string;
};

/** A saved image URL, or a newly picked file waiting to be uploaded on save. */
type ImageValue = { url: string | null; file: File | null; preview: string | null };

function fieldsFrom(data: AppearanceData): Fields {
    return {
        name: data.restaurant.name,
        businessType: data.restaurant.business_type,
        title: data.settings?.title ?? data.restaurant.name,
        subtitle: data.settings?.subtitle ?? "",
        primaryColor: data.settings?.primary_color || DEFAULT_PRIMARY,
        secondaryColor: data.settings?.secondary_color ?? "",
    };
}

function imageFrom(url: string | null | undefined): ImageValue {
    return { url: url || null, file: null, preview: null };
}

const inputClass =
    "h-[46px] w-full rounded-[10px] border border-ui-line bg-white px-3.5 text-[15px] text-ui-ink outline-none transition placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15";
const labelClass = "mb-2 block text-sm font-semibold text-ui-ink";

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <section className="rounded-[14px] border border-ui-line bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ui-ink">{title}</h2>
            <p className="mt-1 text-sm text-ui-muted">{description}</p>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function Counter({ value, max }: { value: string; max: number }) {
    return (
        <span className="text-xs text-ui-muted tabular-nums">
            {value.length.toLocaleString("ar-IQ")} / {max.toLocaleString("ar-IQ")}
        </span>
    );
}

function ImageField({
    id,
    label,
    hint,
    value,
    busy,
    shape,
    onPick,
    onRemove,
}: {
    id: string;
    label: string;
    hint: string;
    value: ImageValue;
    busy: boolean;
    shape: "square" | "wide";
    onPick: (file: File) => void;
    onRemove: () => void;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const src = value.preview ?? value.url;
    const frame = shape === "square" ? "size-[96px]" : "aspect-[390/242] w-full";

    return (
        <div>
            <span className={labelClass}>{label}</span>
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept={IMAGE_INPUT_ACCEPT}
                className="sr-only"
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onPick(file);
                    event.target.value = "";
                }}
            />
            <div className={`flex gap-4 rounded-[12px] border border-ui-line bg-ui-menu-bg p-3 ${shape === "square" ? "items-center" : "flex-col"}`}>
                <div className={`${frame} relative shrink-0 overflow-hidden rounded-[10px] border border-ui-line bg-white`}>
                    {busy ? (
                        <div className="flex size-full items-center justify-center">
                            <LoaderCircle className="size-6 animate-spin text-ui-accent" />
                        </div>
                    ) : src ? (
                        <img src={src} alt="" className={`size-full ${shape === "square" ? "object-contain" : "object-cover"}`} />
                    ) : (
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            aria-label={`اختيار ${label}`}
                            className="flex size-full items-center justify-center text-ui-muted transition hover:text-ui-accent"
                        >
                            <ImagePlus className="size-7" strokeWidth={1.5} />
                        </button>
                    )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs leading-relaxed text-ui-muted">{hint}</p>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => inputRef.current?.click()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold text-ui-ink transition hover:border-ui-accent disabled:opacity-50"
                        >
                            <Upload className="size-4" strokeWidth={1.8} />
                            {src ? "تغيير" : "رفع صورة"}
                        </button>
                        {src && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={onRemove}
                                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-ui-accent transition hover:bg-ui-active-bg disabled:opacity-50"
                            >
                                <Trash2 className="size-4" strokeWidth={1.8} />
                                إزالة
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function ColorField({
    id,
    label,
    hint,
    value,
    optional,
    onChange,
}: {
    id: string;
    label: string;
    hint: string;
    value: string;
    optional?: boolean;
    onChange: (value: string) => void;
}) {
    const [text, setText] = useState(value);
    const [syncedValue, setSyncedValue] = useState(value);
    // Follow changes made elsewhere (color picker, presets, reset) without an effect.
    if (value !== syncedValue) {
        setSyncedValue(value);
        setText(value);
    }
    const invalid = text !== "" && !isHexColor(text);

    return (
        <div>
            <label htmlFor={`${id}-hex`} className={labelClass}>
                {label}
                {optional && <span className="mr-1.5 font-normal text-ui-muted">اختياري</span>}
            </label>
            <div className="flex items-center gap-3">
                <span className="relative size-[46px] shrink-0 overflow-hidden rounded-[10px] border border-ui-line" style={{ backgroundColor: value || "#FFFFFF" }}>
                    <input
                        id={id}
                        type="color"
                        aria-label={`${label}: اختيار من لوحة الألوان`}
                        value={value || "#FFFFFF"}
                        onChange={(event) => onChange(event.target.value.toUpperCase())}
                        className="absolute -inset-2 size-[62px] cursor-pointer border-0 bg-transparent p-0 opacity-0"
                    />
                </span>
                <input
                    id={`${id}-hex`}
                    dir="ltr"
                    value={text}
                    maxLength={7}
                    placeholder={optional ? "بدون" : "#B42318"}
                    aria-invalid={invalid}
                    onChange={(event) => {
                        const next = event.target.value.trim().toUpperCase();
                        const withHash = next && !next.startsWith("#") ? `#${next}` : next;
                        setText(withHash);
                        if (withHash === "" ? optional : isHexColor(withHash)) onChange(withHash);
                    }}
                    className={`${inputClass} max-w-[140px] text-left font-mono uppercase ${invalid ? "border-ui-accent" : ""}`}
                />
                {optional && value && (
                    <button type="button" onClick={() => onChange("")} className="text-sm text-ui-muted hover:text-ui-accent">
                        مسح
                    </button>
                )}
            </div>
            <p className="mt-2 text-xs text-ui-muted">{invalid ? "اكتب اللون بصيغة ‎#RRGGBB‎، مثل ‎#B42318‎." : hint}</p>
        </div>
    );
}

/** Small copy of the top of the public menu, updated as the admin types. */
function MenuPreview({ fields, logo, cover }: { fields: Fields; logo: string | null; cover: string | null }) {
    const primary = isHexColor(fields.primaryColor) ? fields.primaryColor : DEFAULT_PRIMARY;
    const onPrimary = getContrastTextColor(primary);

    return (
        <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[26px] border-[6px] border-ui-ink/90 bg-ui-menu-bg shadow-sm" dir="rtl" aria-hidden="true">
            <div className="flex h-[52px] items-center gap-2.5 border-b border-ui-line px-4">
                <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-ui-line bg-white">
                    {logo ? (
                        <img src={logo} alt="" className="size-full object-contain" />
                    ) : (
                        <span className="text-sm font-semibold" style={{ color: primary }}>{fields.name.trim().charAt(0) || "؟"}</span>
                    )}
                </div>
                <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ui-ink">{fields.name || "اسم المطعم"}</p>
                    <p className="text-[10px] text-ui-muted">قائمة الطعام</p>
                </div>
            </div>

            <div className="px-4 pb-5">
                <div className="relative mt-4 pb-[40px]">
                    <div className="aspect-[390/242] w-full overflow-hidden rounded-[16px] bg-ui-hero-sand">
                        {cover ? (
                            <img src={cover} alt="" className="size-full object-cover" />
                        ) : logo ? (
                            <div className="flex size-full items-center justify-center" style={{ backgroundColor: `${primary}14` }}>
                                <img src={logo} alt="" className="h-1/2 w-1/2 object-contain" />
                            </div>
                        ) : null}
                    </div>
                    <div
                        className="absolute inset-x-3 bottom-0 flex min-h-[66px] flex-col justify-center rounded-[12px] px-4 py-2.5"
                        style={{ backgroundColor: primary, color: onPrimary }}
                    >
                        <p className="text-[15px] font-semibold leading-snug break-words">{fields.title || "العنوان الرئيسي"}</p>
                        {fields.subtitle && <p className="mt-0.5 line-clamp-2 text-[11px] opacity-90 break-words">{fields.subtitle}</p>}
                    </div>
                </div>

                <div className="mt-4 flex h-[38px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-3 text-[11px] text-ui-muted">
                    <Search className="size-3.5" strokeWidth={1.7} />
                    ابحث عن وجبتك المفضلة...
                </div>
                <div className="mt-3 flex gap-1.5">
                    <span className="rounded-[8px] px-3 py-1.5 text-[11px] font-semibold" style={{ backgroundColor: primary, color: onPrimary }}>الكل</span>
                    {["المشويات", "المقبلات", "المشروبات"].map((name) => (
                        <span key={name} className="rounded-[8px] border border-ui-line bg-white px-3 py-1.5 text-[11px] text-ui-ink">{name}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function AppearanceForm({ initial }: { initial: AppearanceData }) {
    const router = useRouter();
    const { guard } = useSubscription();

    const [saved, setSaved] = useState(() => ({
        fields: fieldsFrom(initial),
        logo: initial.settings?.logo_url || null,
        cover: initial.settings?.hero_image_url || null,
    }));
    const [fields, setFields] = useState<Fields>(saved.fields);
    const [logo, setLogo] = useState<ImageValue>(() => imageFrom(saved.logo));
    const [cover, setCover] = useState<ImageValue>(() => imageFrom(saved.cover));
    const [processing, setProcessing] = useState<"logo" | "cover" | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    // Free the temporary preview URLs of picked files.
    useEffect(() => () => { if (logo.preview) URL.revokeObjectURL(logo.preview); }, [logo.preview]);
    useEffect(() => () => { if (cover.preview) URL.revokeObjectURL(cover.preview); }, [cover.preview]);

    const isDirty =
        JSON.stringify(fields) !== JSON.stringify(saved.fields) ||
        logo.file !== null || logo.url !== saved.logo ||
        cover.file !== null || cover.url !== saved.cover;

    function update<K extends keyof Fields>(key: K, value: Fields[K]) {
        setFields((current) => ({ ...current, [key]: value }));
        setSuccess(false);
    }

    async function pickImage(kind: "logo" | "cover", original: File) {
        setError("");
        setSuccess(false);
        setProcessing(kind);
        try {
            const prepared = await prepareImageForUpload(original);
            if ("error" in prepared) {
                setError(prepared.error);
                return;
            }
            const next = { url: null, file: prepared.file, preview: URL.createObjectURL(prepared.file) };
            if (kind === "logo") setLogo(next);
            else setCover(next);
        } finally {
            setProcessing(null);
        }
    }

    function reset() {
        setFields(saved.fields);
        setLogo(imageFrom(saved.logo));
        setCover(imageFrom(saved.cover));
        setError("");
        setSuccess(false);
    }

    async function uploadIfNeeded(value: ImageValue, kind: "logo" | "cover"): Promise<string | null | false> {
        if (!value.file) return value.url;
        const upload = await callAction(() => uploadAppearanceImageAction(value.file!, kind));
        if (!upload.success) {
            setError(upload.message);
            return false;
        }
        return upload.data;
    }

    async function save() {
        setError("");
        setSuccess(false);

        if (fields.name.trim().length < 3) {
            setError("اسم المطعم يجب أن يكون ٣ أحرف على الأقل.");
            return;
        }
        if (!fields.title.trim()) {
            setError("يرجى كتابة العنوان الرئيسي.");
            return;
        }

        setIsSaving(true);
        try {
            const logoUrl = await uploadIfNeeded(logo, "logo");
            if (logoUrl === false) return;
            const coverUrl = await uploadIfNeeded(cover, "cover");
            if (coverUrl === false) return;

            const result = await callAction(() =>
                updateAppearanceAction({
                    name: fields.name.trim(),
                    business_type: fields.businessType,
                    title: fields.title.trim(),
                    subtitle: fields.subtitle.trim() || null,
                    primary_color: fields.primaryColor,
                    secondary_color: fields.secondaryColor || null,
                    logo_url: logoUrl,
                    hero_image_url: coverUrl,
                }),
            );

            if (!result.success) {
                setError(result.message);
                return;
            }

            // A rename gives the restaurant a new slug; swap the stored one only once the server confirms.
            const newSlug = result.data.restaurant.slug;
            if (newSlug) {
                localStorage.removeItem("slug");
                localStorage.setItem("slug", newSlug);
            }

            const next = {
                fields: fieldsFrom(result.data),
                logo: result.data.settings?.logo_url || null,
                cover: result.data.settings?.hero_image_url || null,
            };
            setSaved(next);
            setFields(next.fields);
            setLogo(imageFrom(next.logo));
            setCover(imageFrom(next.cover));
            setSuccess(true);
            router.refresh();
        } finally {
            setIsSaving(false);
        }
    }

    const busy = isSaving || processing !== null;

    return (
        <form
            className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
            onSubmit={(event) => {
                event.preventDefault();
                guard(() => void save());
            }}
        >
            <div className="space-y-6">
                <Card title="هوية المطعم" description="الاسم الذي يظهر لزبائنك وفي لوحة التحكم. رابط صفحة المطعم لا يتغير عند تغيير الاسم.">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label htmlFor="restaurant-name" className="text-sm font-semibold text-ui-ink">اسم المطعم</label>
                                <Counter value={fields.name} max={50} />
                            </div>
                            <input
                                id="restaurant-name"
                                value={fields.name}
                                maxLength={50}
                                onChange={(event) => update("name", event.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label htmlFor="business-type" className={labelClass}>نوع النشاط</label>
                            <select
                                id="business-type"
                                value={fields.businessType}
                                onChange={(event) => update("businessType", event.target.value as BusinessType)}
                                className={inputClass}
                            >
                                {BUSINESS_TYPES.map((type) => (
                                    <option key={type} value={type}>{BUSINESS_TYPE_LABELS[type].ar}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </Card>

                <Card title="الشعار وصورة الغلاف" description="تظهر في أعلى صفحة المطعم. تُضغط الصور تلقائياً قبل الرفع.">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <ImageField
                            id="logo"
                            label="الشعار"
                            hint="صورة مربعة بخلفية فاتحة أو شفافة."
                            shape="square"
                            value={logo}
                            busy={processing === "logo"}
                            onPick={(file) => void pickImage("logo", file)}
                            onRemove={() => { setLogo(imageFrom(null)); setSuccess(false); }}
                        />
                        <ImageField
                            id="cover"
                            label="صورة الغلاف"
                            hint="صورة عرضية لأشهر أطباقك. بدونها يظهر الشعار مكانها."
                            shape="wide"
                            value={cover}
                            busy={processing === "cover"}
                            onPick={(file) => void pickImage("cover", file)}
                            onRemove={() => { setCover(imageFrom(null)); setSuccess(false); }}
                        />
                    </div>
                </Card>

                <Card title="النصوص الترحيبية" description="تظهر على شريط الترحيب فوق صورة الغلاف.">
                    <div className="space-y-5">
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label htmlFor="title" className="text-sm font-semibold text-ui-ink">العنوان الرئيسي</label>
                                <Counter value={fields.title} max={100} />
                            </div>
                            <input
                                id="title"
                                value={fields.title}
                                maxLength={100}
                                placeholder="مثال: أهلاً بكم في مطعمنا"
                                onChange={(event) => update("title", event.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label htmlFor="subtitle" className="text-sm font-semibold text-ui-ink">
                                    العنوان الفرعي <span className="font-normal text-ui-muted">اختياري</span>
                                </label>
                                <Counter value={fields.subtitle} max={200} />
                            </div>
                            <textarea
                                id="subtitle"
                                value={fields.subtitle}
                                maxLength={200}
                                rows={3}
                                placeholder="وصف قصير عن مطعمك"
                                onChange={(event) => update("subtitle", event.target.value)}
                                className={`${inputClass} h-[92px] resize-none py-3`}
                            />
                        </div>
                    </div>
                </Card>

                <Card title="الألوان" description="اللون الأساسي يلوّن شريط الترحيب والأزرار والفئة المختارة. يُختار لون النص عليه تلقائياً ليبقى مقروءاً.">
                    <div className="space-y-6">
                        <div>
                            <span className={labelClass}>ألوان مقترحة</span>
                            <div className="flex flex-wrap gap-2.5">
                                {COLOR_PRESETS.map((color) => {
                                    const active = fields.primaryColor.toUpperCase() === color;
                                    return (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => update("primaryColor", color)}
                                            aria-label={`اللون ${color}`}
                                            aria-pressed={active}
                                            className={`flex size-9 items-center justify-center rounded-full transition ${active ? "ring-2 ring-ui-ink ring-offset-2" : "hover:scale-105"}`}
                                            style={{ backgroundColor: color }}
                                        >
                                            {active && <Check className="size-4" style={{ color: getContrastTextColor(color) }} strokeWidth={2.5} />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="grid gap-5 border-t border-ui-line pt-5 sm:grid-cols-2">
                            <ColorField
                                id="primary-color"
                                label="اللون الأساسي"
                                hint="لون هوية مطعمك."
                                value={fields.primaryColor}
                                onChange={(value) => update("primaryColor", value)}
                            />
                            <ColorField
                                id="secondary-color"
                                label="اللون الثانوي"
                                hint="يُستخدم في بعض العناصر الثانوية."
                                optional
                                value={fields.secondaryColor}
                                onChange={(value) => update("secondaryColor", value)}
                            />
                        </div>
                    </div>
                </Card>

                <div className="sticky bottom-0 z-10 -mx-4 border-t border-ui-line bg-ui-admin-bg/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-[14px] lg:border lg:bg-white lg:px-5">
                    {error && (
                        <p role="alert" className="mb-3 rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-2.5 text-sm text-ui-accent">
                            {error}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="submit"
                            disabled={busy || !isDirty}
                            aria-busy={isSaving}
                            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-6 text-[15px] font-semibold text-white transition hover:bg-[#9a1e14] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSaving && <LoaderCircle className="size-[18px] animate-spin" />}
                            حفظ التغييرات
                        </button>
                        <button
                            type="button"
                            onClick={reset}
                            disabled={busy || !isDirty}
                            className="inline-flex h-[46px] items-center gap-2 rounded-[10px] px-4 text-sm font-semibold text-ui-muted transition hover:bg-white hover:text-ui-ink disabled:cursor-not-allowed disabled:opacity-40 lg:hover:bg-ui-admin-bg"
                        >
                            <RotateCcw className="size-4" strokeWidth={1.8} />
                            تراجع
                        </button>
                        <span role="status" className="ms-auto text-sm">
                            {success ? (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-ui-positive">
                                    <Check className="size-4" strokeWidth={2.2} />
                                    تم حفظ التغييرات
                                </span>
                            ) : isDirty ? (
                                <span className="text-ui-muted">لديك تغييرات غير محفوظة</span>
                            ) : null}
                        </span>
                    </div>
                </div>
            </div>

            <aside className="lg:sticky lg:top-6">
                <div className="rounded-[14px] border border-ui-line bg-white p-5">
                    <h2 className="text-sm font-semibold text-ui-ink">معاينة مباشرة</h2>
                    <p className="mt-1 text-xs text-ui-muted">هكذا تظهر أعلى صفحة مطعمك على الهاتف.</p>
                    <div className="mt-4">
                        <MenuPreview fields={fields} logo={logo.preview ?? logo.url} cover={cover.preview ?? cover.url} />
                    </div>
                </div>
            </aside>
        </form>
    );
}

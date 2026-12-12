"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { IMAGE_INPUT_ACCEPT, prepareImageForUpload } from "@/helpers/prepare-image";
import AuthLayout, { authInputClass, authLabelClass } from "@/components/public/auth-layout";

import registerRestaurant from "../actions";
import uploadLogo from "./action";

import { useRestaurantRegistrationStore } from "../../stores/restaurant-registration-store";

export default function RestaurantPreferencesPage() {
  const router = useRouter();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [primaryColor, setPrimaryColor] = useState("#B42318");
  const [secondaryColor, setSecondaryColor] = useState("#ffffff");
  // Starts as a ready-made welcome line with the restaurant's name; the owner can change it.
  const [title, setTitle] = useState(() => {
    const name = useRestaurantRegistrationStore.getState().data.restaurant?.name;
    return name ? `أهلاً بكم في ${name}` : "";
  });
  const [subtitle, setSubtitle] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");
  // Set when the error is in the first step's answers (e.g. the username is taken).
  const [firstStepError, setFirstStepError] = useState(false);

  const handleLogoChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const originalFile = event.target.files?.[0];
    // Clear the input so picking the same file again after an error still fires onChange.
    event.target.value = "";

    if (!originalFile) return;

    try {
      setIsCompressing(true);
      setError("");

      const prepared = await prepareImageForUpload(originalFile);

      if ("error" in prepared) {
        setError(prepared.error);
        return;
      }

      if (logoUrl) {
        URL.revokeObjectURL(logoUrl);
      }

      setLogoFile(prepared.file);
      setLogoUrl(URL.createObjectURL(prepared.file));
    } finally {
      setIsCompressing(false);
    }
  };

  const removeLogo = () => {
    if (logoUrl) {
      URL.revokeObjectURL(logoUrl);
    }

    setLogoFile(null);
    setLogoUrl("");

    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    setError("");
    setFirstStepError(false);

    const data = useRestaurantRegistrationStore.getState().data;

    // The first step's answers live only in memory, so a page reload loses them.
    if (!data.restaurant || !data.admin) {
      setError("انتهت صلاحية بيانات الخطوة السابقة (ربما بسبب تحديث الصفحة). سيتم نقلك لإدخالها من جديد.");
      setTimeout(() => router.push("/restaurant-registration"), 2500);
      return;
    }

    if (!title.trim()) {
      setError("يرجى كتابة عبارة الترحيب.");
      return;
    }

    setIsLoading(true);

    try {
      // The logo is optional: the menu shows the restaurant's initial until one is added.
      let uploadedLogoUrl: string | null = null;

      if (logoFile) {
        const upload = await uploadLogo(logoFile);

        if (!upload.success) {
          setError(upload.message);
          return;
        }

        uploadedLogoUrl = upload.data;
      }

      const result = await registerRestaurant({
        restaurant: data.restaurant,
        admin: data.admin,
        restaurantSettings: {
          logoUrl: uploadedLogoUrl,
          primaryColor,
          secondaryColor,
          title: title.trim(),
          subtitle,
          heroImageUrl: null,
        },
      });

      if (!result.success) {
        setError(result.message);
        setFirstStepError(
          Object.keys(result.errors ?? {}).some(
            (field) => field.startsWith("admin.") || field.startsWith("restaurant.")
          )
        );
        return;
      }

      localStorage.setItem("slug", result.data.slug);

      router.push(`/dashboard?slug=${result.data.slug}`);
    } catch {
      // The request never reached the server (no internet, or the image is too large).
      setError("تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى. إذا تكررت المشكلة جرّب صورة شعار أصغر.");
    } finally {
      setIsLoading(false);
    }
  };

  const sectionClass = "border-t border-ui-line pt-6";

  return (
    <AuthLayout
      stage="الخطوة 2 من 2 · هوية المطعم"
      title="خصص مطعمك"
      description="أضف الهوية والمظهر الخاص بصفحة مطعمك."
    >
      <div className="space-y-6">
        <section>
          <h2 className={authLabelClass}>
            شعار المطعم <span className="font-normal text-ui-muted">اختياري</span>
          </h2>

          <input
            ref={logoInputRef}
            type="file"
            accept={IMAGE_INPUT_ACCEPT}
            className="sr-only"
            id="restaurant-logo"
            onChange={handleLogoChange}
          />

          {isCompressing ? (
            <div className="flex h-[95px] w-full items-center justify-center gap-3 rounded-[10px] border border-dashed border-ui-line bg-ui-upload-bg text-sm text-ui-muted">
              <LoaderCircle className="animate-spin text-ui-accent" size={22} />
              جاري تحسين الصورة...
            </div>
          ) : logoUrl ? (
            <div className="flex h-[95px] w-full items-center gap-4 rounded-[10px] border border-ui-line bg-ui-upload-bg px-4">
              <div className="relative size-[68px] shrink-0 overflow-hidden rounded-[10px] border border-ui-line bg-white">
                <img src={logoUrl} alt="معاينة الشعار" className="size-full object-cover" />
              </div>
              <div className="flex flex-1 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="h-[38px] rounded-[10px] border border-ui-line bg-white px-4 text-sm font-semibold text-ui-ink hover:border-ui-accent"
                >
                  تغيير الصورة
                </button>
                <button
                  type="button"
                  onClick={removeLogo}
                  className="inline-flex h-[38px] items-center gap-1 rounded-[10px] px-3 text-sm font-semibold text-ui-accent hover:bg-ui-active-bg"
                >
                  <X size={16} />
                  إزالة
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="flex h-[95px] w-full items-center justify-center gap-3 rounded-[10px] border border-dashed border-[#e6d3a3] bg-ui-upload-bg text-[15px] text-ui-ink transition hover:border-ui-accent"
            >
              <Upload size={22} strokeWidth={1.7} className="text-ui-accent" />
              اختر شعار المطعم
            </button>
          )}
          <p className="mt-2 text-sm text-ui-muted">اختر صورة تمثل هوية مطعمك، أو أضفها لاحقاً من صفحة «مظهر المطعم».</p>
        </section>

        <section className={sectionClass}>
          <h2 className="text-lg font-semibold">ألوان المطعم</h2>
          <p className="mt-1 text-sm text-ui-muted">اختر الألوان التي تمثل هوية مطعمك.</p>

          <div className="mt-4 space-y-3">
            {[
              { id: "primary-color", label: "اللون الأساسي", optional: false, value: primaryColor, set: setPrimaryColor },
              { id: "secondary-color", label: "اللون الثانوي", optional: true, value: secondaryColor, set: setSecondaryColor },
            ].map((color) => (
              <label key={color.id} htmlFor={color.id} className="flex cursor-pointer items-center gap-4">
                <span className="relative size-[46px] shrink-0 overflow-hidden rounded-[10px] border border-ui-line">
                  <input
                    id={color.id}
                    type="color"
                    value={color.value}
                    onChange={(event) => color.set(event.target.value)}
                    className="absolute -inset-2 size-[62px] cursor-pointer border-0 bg-transparent p-0"
                  />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">
                    {color.label}
                    {color.optional && <span className="mr-1 font-normal text-ui-muted">اختياري</span>}
                  </span>
                  <bdi dir="ltr" className="text-sm uppercase text-ui-muted">{color.value}</bdi>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className={`${sectionClass} space-y-[22px]`}>
          <div>
            <label htmlFor="title" className={authLabelClass}>
              عبارة الترحيب <span className="font-normal text-ui-accent">مطلوب</span>
            </label>
            <input
              id="title"
              aria-describedby="title-hint"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="مثال: أهلاً بكم في مطعمنا"
              maxLength={100}
              className={authInputClass}
            />
            <p id="title-hint" className="mt-2 text-sm text-ui-muted">
              أول جملة يراها الزبون بخط كبير في أعلى صفحة مطعمك.
            </p>
          </div>

          <div>
            <label htmlFor="subtitle" className={authLabelClass}>
              وصف قصير <span className="font-normal text-ui-muted">اختياري</span>
            </label>
            <textarea
              id="subtitle"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="اكتب وصفًا قصيرًا عن مطعمك"
              maxLength={200}
              rows={3}
              className={`${authInputClass} h-[90px] resize-none py-3`}
            />
            <p className="mt-2 text-sm text-ui-muted">هذه النصوص ستظهر في الصفحة الرئيسية للمطعم.</p>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="mb-3 text-sm font-semibold">معاينة سريعة</h2>
          <div className="overflow-hidden rounded-2xl border border-ui-line p-6 text-white" style={{ backgroundColor: primaryColor }}>
            {logoUrl && <img src={logoUrl} alt="" className="mb-4 size-16 rounded-2xl object-cover" />}
            <h3 className="text-2xl font-semibold wrap-break-word">{title || "عنوان مطعمك"}</h3>
            <p className="mt-2 text-sm opacity-80 wrap-break-word">{subtitle || "سيظهر وصف مطعمك هنا"}</p>
            <span
              className="mt-5 inline-flex h-[38px] items-center rounded-[10px] px-5 text-sm font-semibold"
              style={{ backgroundColor: secondaryColor, color: primaryColor }}
            >
              استكشف القائمة
            </span>
          </div>
        </section>

        <div>
          {error && (
            <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm text-ui-accent">
              {error}
              {firstStepError && (
                <button
                  type="button"
                  onClick={() => router.push("/restaurant-registration")}
                  className="mt-2 block font-semibold underline"
                >
                  الرجوع لتعديل بيانات الحساب
                </button>
              )}
            </div>
          )}

          <div className="flex gap-3">
            {/* Step 1's answers stay in memory, so going back keeps them filled in. */}
            <button
              type="button"
              onClick={() => router.push("/restaurant-registration")}
              disabled={isLoading}
              className="flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-[10px] border border-ui-line bg-white px-5 text-[15px] font-semibold text-ui-ink transition hover:border-ui-accent disabled:opacity-60"
            >
              <ArrowRight size={20} />
              رجوع
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isLoading || isCompressing}
              aria-busy={isLoading}
              className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white transition hover:cursor-pointer hover:bg-[#9a1e14] disabled:opacity-60"
            >
              إنشاء المطعم
              {isLoading ? <LoaderCircle className="animate-spin" size={20} /> : <ArrowLeft size={20} />}
            </button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}

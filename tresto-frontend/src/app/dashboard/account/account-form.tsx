"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Building2, Check, Eye, EyeOff, KeyRound, LoaderCircle, LogOut, Mail, Store, UserRound } from "lucide-react";
import { isValidIraqiPhoneNumber, normalizeIraqiPhoneNumber } from "@/helpers/phone-number";
import { callAction } from "@/helpers/action-result";
import { logoutAction, updateAccountAction } from "./actions";

type Profile = {
    name: string;
    userName: string;
    email: string;
    phone: string;
    roleLabel: string;
    branchName: string | null;
    restaurantName: string | null;
};

const inputClass =
    "h-[46px] w-full rounded-[10px] border border-ui-line bg-white px-3.5 text-[15px] text-ui-ink outline-none transition placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15";
const labelClass = "mb-2 block text-sm font-semibold text-ui-ink";
const primaryButton =
    "inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-6 text-[15px] font-semibold text-white transition hover:bg-[#9a1e14] disabled:cursor-not-allowed disabled:opacity-50";

function Card({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children: ReactNode }) {
    return (
        <section className="rounded-[14px] border border-ui-line bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-active-bg text-ui-accent">{icon}</span>
                <div>
                    <h2 className="text-lg font-semibold text-ui-ink">{title}</h2>
                    <p className="mt-0.5 text-sm text-ui-muted">{description}</p>
                </div>
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function Feedback({ error, success }: { error: string; success: string }) {
    if (error) {
        return <p role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-2.5 text-sm text-ui-accent">{error}</p>;
    }
    if (success) {
        return (
            <p role="status" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ui-positive">
                <Check className="size-4" strokeWidth={2.2} />
                {success}
            </p>
        );
    }
    return null;
}

function PasswordInput({ id, label, value, onChange, autoComplete, hint }: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    autoComplete: string;
    hint?: string;
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div>
            <label htmlFor={id} className={labelClass}>{label}</label>
            <div className="relative">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    dir="ltr"
                    value={value}
                    autoComplete={autoComplete}
                    onChange={(event) => onChange(event.target.value)}
                    className={`${inputClass} pl-11`}
                />
                <button
                    type="button"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-[8px] text-ui-muted hover:text-ui-ink"
                >
                    {visible ? <EyeOff className="size-[18px]" strokeWidth={1.7} /> : <Eye className="size-[18px]" strokeWidth={1.7} />}
                </button>
            </div>
            {hint && <p className="mt-2 text-xs text-ui-muted">{hint}</p>}
        </div>
    );
}

export default function AccountForm({ initial }: { initial: Profile }) {
    const router = useRouter();

    const [saved, setSaved] = useState({ name: initial.name, userName: initial.userName });
    const [name, setName] = useState(initial.name);
    const [userName, setUserName] = useState(initial.userName);
    const [profileState, setProfileState] = useState({ saving: false, error: "", success: "" });

    const [savedContact, setSavedContact] = useState({ email: initial.email, phone: initial.phone });
    const [email, setEmail] = useState(initial.email);
    const [phone, setPhone] = useState(initial.phone);
    const [contactState, setContactState] = useState({ saving: false, error: "", success: "" });

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordState, setPasswordState] = useState({ saving: false, error: "", success: "" });

    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const profileDirty = name.trim() !== saved.name || userName.trim() !== saved.userName;

    async function saveProfile(event: FormEvent) {
        event.preventDefault();

        if (name.trim().length < 3 || userName.trim().length < 3) {
            setProfileState({ saving: false, error: "الاسم واسم المستخدم يجب أن يكونا 3 أحرف على الأقل.", success: "" });
            return;
        }

        setProfileState({ saving: true, error: "", success: "" });
        const result = await callAction(() => updateAccountAction({ name: name.trim(), user_name: userName.trim() }));

        if (!result.success) {
            setProfileState({ saving: false, error: result.message, success: "" });
            return;
        }

        setSaved({ name: result.data.name, userName: result.data.user_name });
        setName(result.data.name);
        setUserName(result.data.user_name);
        setProfileState({ saving: false, error: "", success: "تم حفظ بياناتك." });
        router.refresh();
    }

    const contactDirty = email.trim() !== savedContact.email || phone.trim() !== savedContact.phone;

    async function saveContact(event: FormEvent) {
        event.preventDefault();

        const trimmedPhone = phone.trim();

        if (trimmedPhone && !isValidIraqiPhoneNumber(trimmedPhone)) {
            setContactState({ saving: false, error: "رقم الهاتف غير صحيح. اكتبه بالشكل 07701234567.", success: "" });
            return;
        }

        setContactState({ saving: true, error: "", success: "" });
        const result = await callAction(() =>
            updateAccountAction({
                email: email.trim() || null,
                phone: trimmedPhone ? normalizeIraqiPhoneNumber(trimmedPhone) : null,
            }),
        );

        if (!result.success) {
            const taken = result.errors?.email?.some((message) => message.includes("taken"));
            setContactState({
                saving: false,
                error: taken ? "هذا البريد الإلكتروني مستخدم في حساب آخر." : result.message,
                success: "",
            });
            return;
        }

        const next = { email: result.data.email ?? "", phone: result.data.phone ?? "" };
        setSavedContact(next);
        setEmail(next.email);
        setPhone(next.phone);
        setContactState({ saving: false, error: "", success: "تم حفظ معلومات التواصل." });
        router.refresh();
    }

    async function savePassword(event: FormEvent) {
        event.preventDefault();

        let error = "";
        if (!currentPassword) error = "اكتب كلمة المرور الحالية.";
        else if (newPassword.length < 8) error = "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.";
        else if (newPassword !== confirmPassword) error = "تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة.";

        if (error) {
            setPasswordState({ saving: false, error, success: "" });
            return;
        }

        setPasswordState({ saving: true, error: "", success: "" });
        const result = await callAction(() =>
            updateAccountAction({
                current_password: currentPassword,
                password: newPassword,
                password_confirmation: confirmPassword,
            }),
        );

        if (!result.success) {
            setPasswordState({ saving: false, error: result.message, success: "" });
            return;
        }

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordState({ saving: false, error: "", success: "تم تغيير كلمة المرور، وتم تسجيل خروجك من الأجهزة الأخرى." });
    }

    async function logout() {
        setIsLoggingOut(true);
        try {
            await logoutAction();
        } catch {
            // redirect() inside the action ends the request; reaching here means the call failed.
            setIsLoggingOut(false);
        }
    }

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="rounded-[14px] border border-ui-line bg-white p-5 lg:sticky lg:top-6">
                <div className="flex items-center gap-3.5">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ui-count-bg text-xl font-semibold text-ui-accent">
                        {saved.name.trim().charAt(0) || "؟"}
                    </span>
                    <div className="min-w-0">
                        <p dir="auto" className="truncate text-base font-semibold text-ui-ink">{saved.name}</p>
                        <p dir="ltr" className="truncate text-right text-sm text-ui-muted">@{saved.userName}</p>
                    </div>
                </div>

                <span className="mt-4 inline-flex rounded-full bg-ui-active-bg px-3 py-1 text-xs font-semibold text-ui-accent">
                    {initial.roleLabel}
                </span>

                <dl className="mt-4 space-y-3 border-t border-ui-line pt-4 text-sm">
                    {initial.restaurantName && (
                        <div className="flex items-center gap-2.5">
                            <Store className="size-[18px] shrink-0 text-ui-muted" strokeWidth={1.7} />
                            <dt className="sr-only">المطعم</dt>
                            <dd dir="auto" className="truncate text-ui-ink">{initial.restaurantName}</dd>
                        </div>
                    )}
                    <div className="flex items-center gap-2.5">
                        <Building2 className="size-[18px] shrink-0 text-ui-muted" strokeWidth={1.7} />
                        <dt className="sr-only">الفرع</dt>
                        <dd dir="auto" className="truncate text-ui-ink">{initial.branchName ?? "جميع الفروع"}</dd>
                    </div>
                </dl>

                <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="mt-5 inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[10px] border border-ui-line text-sm font-semibold text-ui-ink transition hover:border-ui-accent hover:text-ui-accent disabled:opacity-50"
                >
                    {isLoggingOut ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" strokeWidth={1.8} />}
                    تسجيل الخروج
                </button>
            </aside>

            <div className="space-y-6">
                <Card icon={<UserRound className="size-5" strokeWidth={1.7} />} title="المعلومات الشخصية" description="اسمك كما يظهر لزملائك، واسم المستخدم الذي تسجل الدخول به.">
                    <form onSubmit={saveProfile} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="account-name" className={labelClass}>الاسم</label>
                                <input
                                    id="account-name"
                                    value={name}
                                    maxLength={50}
                                    autoComplete="name"
                                    onChange={(event) => { setName(event.target.value); setProfileState((s) => ({ ...s, success: "" })); }}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label htmlFor="account-username" className={labelClass}>اسم المستخدم</label>
                                <input
                                    id="account-username"
                                    dir="ltr"
                                    value={userName}
                                    maxLength={50}
                                    autoComplete="username"
                                    onChange={(event) => { setUserName(event.target.value); setProfileState((s) => ({ ...s, success: "" })); }}
                                    className={`${inputClass} text-left`}
                                />
                            </div>
                        </div>
                        <Feedback error={profileState.error} success={profileState.success} />
                        <button type="submit" disabled={profileState.saving || !profileDirty} className={primaryButton}>
                            {profileState.saving && <LoaderCircle className="size-[18px] animate-spin" />}
                            حفظ البيانات
                        </button>
                    </form>
                </Card>

                <Card icon={<Mail className="size-5" strokeWidth={1.7} />} title="معلومات التواصل" description="نستخدمها للتواصل معك ولاستعادة كلمة المرور.">
                    <form onSubmit={saveContact} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="account-email" className={labelClass}>
                                    البريد الإلكتروني <span className="font-normal text-ui-muted">اختياري</span>
                                </label>
                                <input
                                    id="account-email"
                                    type="email"
                                    dir="ltr"
                                    value={email}
                                    maxLength={255}
                                    autoComplete="email"
                                    placeholder="name@example.com"
                                    aria-describedby="account-email-hint"
                                    onChange={(event) => { setEmail(event.target.value); setContactState((s) => ({ ...s, success: "" })); }}
                                    className={`${inputClass} text-left`}
                                />
                            </div>
                            <div>
                                <label htmlFor="account-phone" className={labelClass}>
                                    رقم الهاتف <span className="font-normal text-ui-muted">اختياري</span>
                                </label>
                                <input
                                    id="account-phone"
                                    type="tel"
                                    dir="ltr"
                                    inputMode="tel"
                                    value={phone}
                                    maxLength={20}
                                    autoComplete="tel"
                                    placeholder="07701234567"
                                    onChange={(event) => { setPhone(event.target.value); setContactState((s) => ({ ...s, success: "" })); }}
                                    className={`${inputClass} text-left`}
                                />
                            </div>
                        </div>
                        <p
                            id="account-email-hint"
                            className={`rounded-[10px] px-4 py-3 text-sm leading-relaxed ${savedContact.email ? "bg-ui-admin-bg text-ui-muted" : "border border-[#f0d9a8] bg-ui-upload-bg text-ui-ink"}`}
                        >
                            {savedContact.email
                                ? "إذا نسيت كلمة المرور نرسل رابط إعادة التعيين إلى هذا البريد."
                                : "مهم: بدون بريد إلكتروني لا يمكنك استعادة كلمة المرور بنفسك إذا نسيتها، وستحتاج للتواصل مع الدعم."}
                        </p>
                        <Feedback error={contactState.error} success={contactState.success} />
                        <button type="submit" disabled={contactState.saving || !contactDirty} className={primaryButton}>
                            {contactState.saving && <LoaderCircle className="size-[18px] animate-spin" />}
                            حفظ معلومات التواصل
                        </button>
                    </form>
                </Card>

                <Card icon={<KeyRound className="size-5" strokeWidth={1.7} />} title="كلمة المرور" description="بعد التغيير يبقى هذا الجهاز مسجلاً، ويُسجَّل خروجك من الأجهزة الأخرى.">
                    <form onSubmit={savePassword} className="space-y-5">
                        <div className="sm:max-w-[calc(50%-10px)]">
                            <PasswordInput id="current-password" label="كلمة المرور الحالية" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <PasswordInput id="new-password" label="كلمة المرور الجديدة" value={newPassword} onChange={setNewPassword} autoComplete="new-password" hint="8 أحرف على الأقل." />
                            <PasswordInput id="confirm-password" label="تأكيد كلمة المرور" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
                        </div>
                        <Feedback error={passwordState.error} success={passwordState.success} />
                        <button
                            type="submit"
                            disabled={passwordState.saving || !currentPassword || !newPassword || !confirmPassword}
                            className={primaryButton}
                        >
                            {passwordState.saving && <LoaderCircle className="size-[18px] animate-spin" />}
                            تغيير كلمة المرور
                        </button>
                    </form>
                </Card>
            </div>
        </div>
    );
}

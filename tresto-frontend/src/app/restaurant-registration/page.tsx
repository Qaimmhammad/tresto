import AuthLayout from "@/components/public/auth-layout";
import RegistrationForm, { RegistrationFieldData } from "../components/registration-form";
import { BUSINESS_TYPES, BUSINESS_TYPE_LABELS, DEFAULT_BUSINESS_TYPE } from "@/models/business-type";

const adminFields = [
    {
        label: "اسم المطعم",
        name: "restaurantName",
        placeholder: "أدخل اسم المطعم",
        type: "text",
        required: true,
    },
    {
        label: "نوع النشاط",
        name: "businessType",
        type: "select",
        required: true,
        defaultValue: DEFAULT_BUSINESS_TYPE,
        options: BUSINESS_TYPES.map((type) => ({
            value: type,
            label: BUSINESS_TYPE_LABELS[type].ar,
        })),
    },
    {
        label: "الإسم",
        name: "name",
        placeholder: "أدخل إسمك الكامل",
        type: "text",
        required: true,
    },
    {
        label: "اسم المستخدم",
        name: "username",
        placeholder: "أدخل إسم المستخدم",
        type: "text",
        required: true,
    },
    {
        label: "كلمة المرور",
        name: "password",
        placeholder: "أدخل كلمة المرور",
        type: "password",
        required: true,
        minLength: 6,
    },
    {
        label: "تأكيد كلمة المرور",
        name: "confirmPassword",
        placeholder: "أدخل تأكيد كلمة المرور",
        type: "password",
        required: true,
        minLength: 6,
    },
]satisfies RegistrationFieldData[];

export default function RestaurantRegistrationPage() {
    return (
        <AuthLayout
            stage="الخطوة ١ من ٢ · بيانات الحساب"
            title="أنشئ حساب المدير الخاص بك"
            description="لنبدأ بإعداد بيانات الاعتماد الخاصة بك."
        >
            <RegistrationForm
                fields={adminFields}
                route="/restaurant-registration/appearance"
                storageKey="admin_info"
            />
        </AuthLayout>
    );
}

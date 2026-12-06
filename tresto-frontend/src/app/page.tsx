import Link from "next/link";
import type { Metadata } from "next";
import { MonitorSmartphone, ClipboardList, Store, Plus, BellRing } from "lucide-react";
import RestaurantsMarquee from "./components/restaurants-marquee";
import getFeaturedRestaurants from "@/api/restaurant/featured-restaurants";
import PublicShell from "@/components/public/public-shell";
import { PLATFORM_DESCRIPTOR, PLATFORM_NAME } from "@/lib/brand";
import DishArt from "@/components/brand/dish-art";

export const metadata: Metadata = {
  title: { absolute: PLATFORM_NAME },
  description: PLATFORM_DESCRIPTOR,
};

const features = [
  {
    icon: MonitorSmartphone,
    title: "المنيو الرقمي",
    desc: "اعرض قائمة طعامك بطريقة عصرية جذابة، وحدّث الأطباق والأسعار بسهولة تامة.",
  },
  {
    icon: ClipboardList,
    title: "إدارة الطلبات",
    desc: "استقبل الطلبات عبر الرابط أو رمز QR وتابعها لحظة بلحظة من لوحة تحكم واحدة.",
  },
  {
    icon: Store,
    title: "الفروع والطاولات",
    desc: "أدر فروع مطعمك وطاولاته من مكان واحد، مع رمز QR لكل طاولة.",
  },
];

const steps = [
  { step: "٠١", title: "انشاء حساب جديد" },
  { step: "٠٢", title: "لوحة تحكم" },
  { step: "٠٣", title: "تنزيل QR Code" },
  { step: "٠٤", title: "استقبل الطلبات" },
];

const previewDishes = [
  { name: "كباب عراقي", price: "١٢٬٠٠٠ د.ع" },
  { name: "تكة دجاج", price: "١٠٬٠٠٠ د.ع" },
];

export default async function Home() {
  const featuredRestaurants = await getFeaturedRestaurants();

  return (
    <PublicShell>
      {/* Hero: the promise on the right, demonstrated on the left. */}
      <section className="mx-auto grid w-full max-w-[1320px] items-center gap-12 px-5 pb-16 pt-10 md:px-[60px] xl:grid-cols-[minmax(0,1fr)_minmax(0,620px)] xl:pt-[50px] min-[1440px]:px-0">
        <div className="min-w-0">
          <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-active-bg px-4 text-xs font-semibold text-ui-accent">
            منصة إدارة المطاعم والطلبات
          </span>
          <h1 className="mt-6 text-[clamp(34px,8vw,56px)] font-semibold leading-[1.24] xl:text-[clamp(40px,3.4vw,68px)]">
            <span className="block text-ui-ink">مطعمك، فروعك، وجباتك</span>
            <span className="block text-ui-accent">بمكان واحد</span>
          </h1>
          <p className="mt-6 max-w-[560px] text-lg leading-[1.7] text-ui-muted xl:text-[21px]">
            دير مطعمك من مكان واحد! تقنية تلبي احتياجاتك. تعرف على ما تقدمه {PLATFORM_NAME}، الخيار الذكي.
          </p>
          <div className="mt-9 flex flex-wrap gap-5">
            <Link
              href="/login"
              className="inline-flex h-[46px] min-w-[138px] items-center justify-center rounded-[10px] bg-ui-accent px-6 text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
            >
              ابدأ الآن
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-[46px] min-w-[138px] items-center justify-center rounded-[10px] border border-ui-line bg-white px-6 text-[15px] font-semibold text-ui-ink hover:border-ui-accent"
            >
              استعرض الأسعار
            </Link>
          </div>
        </div>

        {/* Layered composition: sand backplate, photo, white menu preview and red order notification. */}
        <div className="relative mx-auto w-full max-w-[620px] pb-14">
          <div className="relative aspect-[748/440] w-full rounded-[30px] bg-ui-hero-sand">
            <div className="absolute inset-y-0 left-0 w-[49.5%] overflow-hidden rounded-[30px]">
              <DishArt />
            </div>
            <div className="absolute left-[45%] top-[8%] h-[84%] w-[50.7%] rounded-[20px] border border-ui-line bg-white p-[3.2%]">
              <div className="flex items-center justify-between border-b border-ui-line pb-[4%]">
                <span className="text-[clamp(11px,1.6vw,17px)] font-semibold">مطعم البيت العراقي</span>
                <span className="text-[clamp(9px,1.1vw,12px)] text-ui-muted">الفرع الرئيسي</span>
              </div>
              <div className="mt-[5%] flex gap-[3%]">
                {["الكل", "مشاوي", "مقبلات"].map((c, i) => (
                  <span
                    key={c}
                    className={`rounded-[8px] px-[5%] py-[1.5%] text-[clamp(8px,1vw,12px)] ${i === 0 ? "bg-ui-accent text-white" : "border border-ui-line text-ui-muted"}`}
                  >
                    {c}
                  </span>
                ))}
              </div>
              <ul className="mt-[5%] space-y-[4%]">
                {previewDishes.map((dish) => (
                  <li key={dish.name} className="flex items-center gap-[4%] rounded-[12px] border border-ui-line p-[3%]">
                    <span className="aspect-square w-[24%] shrink-0 overflow-hidden rounded-[10px]">
                      <DishArt />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[clamp(9px,1.25vw,15px)] font-semibold">{dish.name}</span>
                      <span className="mt-1 block text-[clamp(8px,1.05vw,13px)] font-semibold text-ui-accent">{dish.price}</span>
                    </span>
                    <span className="flex aspect-square w-[12%] items-center justify-center rounded-[8px] bg-ui-accent text-white">
                      <Plus className="size-[60%]" strokeWidth={1.7} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="absolute bottom-0 left-[26.5%] flex w-[41.8%] min-w-[220px] items-center gap-3 rounded-[18px] bg-ui-accent p-4 text-ui-cream">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-ui-cream text-ui-accent">
              <BellRing className="size-5" strokeWidth={1.7} />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">طلب جديد · مباشر</span>
              <span className="block truncate text-xs opacity-90">طاولة ٠٤ · الفرع الرئيسي</span>
            </span>
          </div>
        </div>
      </section>

      <RestaurantsMarquee restaurants={featuredRestaurants} />

      {/* Features */}
      <section id="features" className="mx-auto w-full max-w-[1320px] scroll-mt-24 px-5 md:px-[60px] min-[1440px]:px-0">
        <div className="border-t border-ui-line pt-14">
          <h2 className="text-3xl font-semibold md:text-[36px]">مميزات متكاملة</h2>
          <p className="mt-3 text-[17px] text-ui-muted">كل ما تحتاجه للارتقاء بمطعمك وإدارته بكفاءة</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, idx) => (
              <article key={feature.title} className="rounded-[18px] border border-ui-line bg-white p-7 lg:min-h-[246px]">
                <div className="flex items-start justify-between">
                  <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-ui-cream text-ui-accent">
                    <feature.icon className="size-6" strokeWidth={1.7} />
                  </span>
                  <span className="text-sm font-semibold text-ui-muted">{(idx + 1).toLocaleString("ar-IQ", { minimumIntegerDigits: 2 })}</span>
                </div>
                <h3 className="mt-8 text-[25px] font-semibold">{feature.title}</h3>
                <p className="mt-3 text-base leading-7 text-ui-muted">{feature.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Getting started */}
      <section className="mx-auto mt-20 w-full max-w-[1320px] px-5 md:px-[60px] min-[1440px]:px-0">
        <div className="rounded-3xl bg-ui-accent px-8 py-12 text-ui-cream lg:min-h-[260px] lg:px-14">
          <h2 className="text-3xl font-semibold">كيف يعمل؟</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item) => (
              <li key={item.step} className="flex flex-col gap-2">
                <span className="text-[31px] font-semibold leading-none">{item.step}</span>
                <span className="text-[19px]">{item.title}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Final action */}
      <section className="mx-auto w-full max-w-[1320px] px-5 pb-24 pt-20 text-center md:px-[60px] min-[1440px]:px-0">
        <h2 className="text-3xl font-semibold md:text-[39px]">جاهز لرقمنة مطعمك؟</h2>
        <Link
          href="/login"
          className="mt-8 inline-flex h-[52px] min-w-[180px] items-center justify-center rounded-[10px] bg-ui-accent px-8 text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
        >
          ابدأ الآن
        </Link>
      </section>
    </PublicShell>
  );
}

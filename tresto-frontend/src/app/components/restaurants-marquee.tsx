import Link from "next/link";
import { Store } from "lucide-react";
import type { CSSProperties } from "react";
import type { FeaturedRestaurant } from "@/api/restaurant/featured-restaurants";

/** Repeat short lists so one copy is always wider than the screen and the loop has no gap. */
const MINIMUM_ITEMS_PER_COPY = 12;
/** Seconds each restaurant takes to scroll past; higher is slower. */
const SECONDS_PER_ITEM = 4;

export default function RestaurantsMarquee({ restaurants }: { restaurants: FeaturedRestaurant[] }) {
    if (restaurants.length === 0) {
        return null;
    }

    const repeats = Math.ceil(MINIMUM_ITEMS_PER_COPY / restaurants.length);
    const copy = Array.from({ length: repeats }, () => restaurants).flat();
    const duration = `${copy.length * SECONDS_PER_ITEM}s`;

    return (
        <section className="py-12" aria-labelledby="restaurants-marquee-title">
            <h2 id="restaurants-marquee-title" className="mb-8 px-6 text-center text-3xl font-black text-gray-900">
                مطاعم تثق بنا
            </h2>

            <div
                dir="ltr"
                className="restaurant-marquee relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
            >
                <ul
                    className="restaurant-marquee-track flex w-max"
                    style={{ "--marquee-duration": duration } as CSSProperties}
                >
                    {[0, 1].map((copyIndex) =>
                        copy.map((restaurant, index) => (
                            <li
                                key={`${copyIndex}-${index}-${restaurant.id}`}
                                aria-hidden={copyIndex === 1 || index >= restaurants.length}
                                className="w-36 shrink-0 px-3"
                            >
                                <Link
                                    href={`/r/${restaurant.slug}`}
                                    tabIndex={copyIndex === 1 || index >= restaurants.length ? -1 : undefined}
                                    className="group flex flex-col items-center gap-3"
                                >
                                    <div className="flex size-24 items-center justify-center overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition-all group-hover:border-primary/20 group-hover:shadow-md">
                                        {restaurant.logo_url ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={restaurant.logo_url}
                                                alt=""
                                                loading="lazy"
                                                className="size-full object-contain p-2"
                                            />
                                        ) : (
                                            <Store className="size-10 text-gray-300" />
                                        )}
                                    </div>
                                    <span
                                        dir="auto"
                                        className="w-full truncate text-center text-sm font-bold text-gray-700 group-hover:text-primary"
                                    >
                                        {restaurant.name}
                                    </span>
                                </Link>
                            </li>
                        )),
                    )}
                </ul>
            </div>
        </section>
    );
}

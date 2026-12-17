# Customer feedback fixes

Changes made after the customer walkthrough (2026-12-12), one line each.

1. **Delivery areas error:** no change; production has already run the migration.
2. **Meal page dead end:** removed the unused cart sheet and the lone "الإجمالي" box. A "متابعة الطلب" bar now takes the customer back to the menu, and the add button briefly shows "تمت الإضافة".
3. **Shared meal page:** the public (`/r`) and table (`/t`) meal pages now use one component, `app/components/meal-details-client.tsx`, instead of two copies.
4. **Phone for pickup:** pickup orders now require a valid Iraqi phone number (07XXXXXXXXX), checked in both the checkout form and the backend.
5. **Arrival time column:** the pickup arrival time is stored in a new `orders.arrival_minutes` column instead of inside the notes. It is shown separately on the tracking page and on the owner's order page.
6. **Item count:** the checkout heading "ملخص الطلب (n)" now counts quantities, the same way the menu's cart bar does.
7. **No empty-summary flash:** the cart is still cleared when the order is placed, but the checkout summary keeps showing the items until the tracking page opens.
8. **Order number:** the tracking page shows the restaurant's own order number ("طلب رقم #13"), not the database id. It already did; nothing changed.
9. **Western digits:** every number in the app (prices, quantities, counts, dates and times) now uses Western digits (0-9). Dates keep their Arabic month and day names.
10. **Restaurant name once:** the name appears only in the top header. The red banner shows the subtitle and status instead.
11. **"مفتوح الآن" badge:** an open restaurant shows the badge on the menu banner. A closed one shows only the existing closed notice.
12. **Closed means view-only:** while closed, the add buttons, quantity controls and cart bar are hidden on the menu and meal pages.
13. **Backend closed check:** the backend already refuses orders from a closed restaurant, for every order type (`OrderService::lockRestaurantForOrdering`); no change needed.
14. **Smaller status banner:** when the restaurant has no subtitle, the red banner shrinks to fit the "مفتوح الآن" badge.

## How it was tested

- **Backend:** 181 automated tests pass, including 6 new ones in `PickupOrderDetailsTest`. Both migrations ran on the local database.
- **Browser, phone size (pickup order #5 on E2E Multi):**
  - The meal page shows "تمت الإضافة", then the "متابعة الطلب" bar leads back to the menu.
  - The checkout heading showed (3), matching the cart bar.
  - The phone is required and checked.
  - Submitting showed no "(0)" flash, and the cart was cleared.
  - The tracking page showed #5 and the arrival time as its own line.
  - The database stored `arrival_minutes = 30` and the notes as just "بدون بصل".
- **Owner order page:** the phone, the arrival time and the clean note each appear in their own place.
- **Closed restaurant:** the menu and meal page show no add buttons, quantity controls or cart bar, and the API returns 409.
- **Not tested in the browser:** the table menu (`/t/...`), because the local database has no tables. It uses the same meal page and the same checkout fix.

# Restaurant owner fixes

Changes made from the owner-side review (2026-12-12), one line each.

1. **Subscription page:** a new "الاشتراك" page in the dashboard sidebar (admin only). It shows the current plan, its status, the end date and days left, what's used against the plan limits, and plan cards. Renewing and subscribing go through WhatsApp (+9647738552533), with no online payment.
2. **Subscription end date:** restaurants have a new `subscription_expires_at` column. The platform admin sets it in the plan dialog (it lasts to the end of that day, Baghdad time). Leave it empty for no end date.
3. **3 free days:** when a paid plan ends, the restaurant keeps every feature for 3 more days. After that the dashboard becomes view-only (the Free plan) until it's renewed. Customers can still order.
4. **Arabic warnings on every dashboard page:**
   - 7 days before the end: "اشتراكك سينتهي قريباً"
   - during the free days: how many days are left
   - after the free days: the dashboard is now view-only

   Each warning has a WhatsApp renew button.
5. **Expired plan pop-up:** when an expired restaurant tries to add or edit something, the pop-up says "انتهى اشتراكك" instead of the free-plan text.
6. **Password reset by email:** "نسيت كلمة المرور؟" on the login page leads to new `/forgot-password` and `/reset-password` pages. The link is valid for 1 hour and works once. Resetting logs the user out of all other devices.
7. **Email and phone for owners:** at sign-up the phone is required (an Iraqi 07XXXXXXXXX number; +964 and spaces are accepted). The email is optional, with a clear note that it's the only way to reset your own password. Both can be changed on the account page, and the dashboard home reminds owners who have no email.
8. **Sign-up step 2:**
   - The logo is optional.
   - The welcome text is renamed "عبارة الترحيب" and filled in for you.
   - There's a back button that keeps what you typed.
   - The final button says "إنشاء المطعم".
9. **Sales on the dashboard home:** revenue and order counts for today, this week and this month, plus the average order value (admin only; rejected and cancelled orders are left out).
10. **Orders list:**
    - Search by order number, customer name or phone.
    - Status filter buttons with counts.
    - A branch column when there's more than one branch.
    - Orders open inside the dashboard (`/dashboard/orders/<id>`).
11. **Order page:** a print button, the customer's phone can be tapped to call, the empty "no extra options" box is gone, and the back link returns to the right list.
12. **Meal forms:** prices show "د.ع", the extra price for an option only accepts numbers, there's a short line explaining options, and the create button sits at the end of the form instead of floating in the corner.
13. **Tables:**
    - Table numbers now show. They were missing because the wrong field names were read.
    - Tables are grouped by branch, with one heading per branch and no branch name on each card.
    - Adding tables counts per branch.
14. **Printed QR codes:** no branch names on the sheet or the image/PDF downloads. Each branch's tables stay together, ordered by branch and then by table number.
15. **Security:** creating tables in a branch of another restaurant is now refused (403).
16. **Sidebar:** a "تسجيل الخروج" button under help and support. The open/closed switch has a screen-reader label, and its plan line links to the subscription page.

## How it was tested

- **Backend:** 194 automated tests pass, including 13 new ones in `RestaurantOwnerFixesTest`. The new migration ran on the local database.
- **Frontend:** `tsc` passes.
- **Browser (E2E Multi):** every item above was checked by hand. The subscription states were checked by moving the end date to 5 days ahead, 1 day ago and 4 days ago, then putting it back.
- **Not tested in the browser:** the platform admin end-date field (no platform admin login was available); its backend is covered by the tests.

## Before deploying

- Set up a real mail service (`MAIL_MAILER` and its settings); right now reset emails only go to the log.
- Set `FRONTEND_URL` on the backend, because reset links are built from it.
- Run `php artisan migrate`.

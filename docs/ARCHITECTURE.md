# مستندات معماری پروژه درس‌نگار (DarsNegar)

## ۱. دیدگاه کلی معماری

پلتفرم **درس‌نگار** بر اساس اصل **جداسازی دغدغه‌ها (Separation of Concerns)** و **استقلال محتوای آموزشی از هسته پلتفرم** طراحی شده است. هر چالش آموزشی یک سند مستقل HTML است که به همراه شناسنامه متادیتای خود مدیریت می‌شود، بدون آنکه کدهای داخلی آن با کدهای React/TypeScript پلتفرم ترکیب گردند.

```
src/
├── domain/                 # مدل‌های دامنه، موجودیت‌ها و قرارداد ارتباطی نسخه‌بندی‌شده
│   ├── models.ts           # ساختار Challenge, Category, GuestStudentProfile, BackupBundle
│   └── bridgeProtocol.ts   # قرارداد ارتباطی darsnegar-bridge v1.0 و سیاست امنیتی Sandbox
├── storage/                # لایه ذخیره‌سازی مبتنی بر الگوی Repository
│   └── storageRepository.ts# رابط IStorageRepository و پیاده‌سازی IndexedDBStorageRepository
├── services/               # منطق تجاری و سرویس‌های کاربردی
│   ├── htmlValidator.ts    # اعتبارسنجی سلامت، حجم و ساختار فایل‌های HTML پیش از ذخیره و اجرا
│   └── platformService.ts  # عملیات CRUD، نسخه‌بندی، پشتیبان‌گیری، بازیابی و ثبت لاگ تغییرات
├── data/                   # داده‌های نمونه اولیه برای تست زیرساخت
│   ├── challenges/         # فایل‌های HTML مستقل اولیه و قالب شروع سریع
│   └── seedData.ts         # مقداردهی اولیه دسته‌بندی‌های قابل توسعه و ۳ چالش نمونه
├── state/                  # مدیریت وضعیت واکنش‌گرا (Theme, Hash Router با محافظ خروج, Platform Store)
├── components/             # کامپوننت‌های قابل استفاده مجدد رابط کاربری و موتور SandboxedChallengeViewer
└── pages/                  # صفحات اصلی (Home, ChallengeRunner, Admin CMS, StudentSpace, Docs)
```

---

## ۲. جداسازی اطلاعات از فایل چالش و ساختار داده

اطلاعات شناسنامه‌ای هر چالش از محتوای خام HTML آن تفکیک شده است:
- **شناسنامه (`Challenge`)**: شامل `id`، `slug` یکتا، `title`، `subject`، `grade`، `field`، `chapter`، `difficulty`، `categoryIds`، `tags`، `questionCount`، `questionBank` (آماده اتصال به بانک سؤال مرکزی)، `published`، `version`، `createdAt` و `updatedAt`.
- **دارایی فایل (`HtmlChallengeAsset`)**: شامل `fileName`، `content`، `sizeBytes`، `checksum` (FNV-1a جهت تشخیص تغییر یا خرابی) و `supportsBridgeV1`.

هنگام جایگزینی فایل HTML یک چالش از پنل مدیریت، شناسنامه و نشانی یکتای آن حفظ شده و فیلد `version` به‌صورت خودکار یک واحد افزایش می‌یابد.

---

## ۳. مدل امنیتی اجرای فایل‌های HTML

اجرای فایل‌های HTML بارگذاری‌شده مستقیماً در DOM برنامه اصلی خطرات امنیتی (XSS و تداخل استایل/اسکریپت) به همراه دارد. در درس‌نگار:
1. هر چالش درون تگ `<iframe>` با ویژگی زیر اجرا می‌شود:
   ```html
   sandbox="allow-scripts allow-forms allow-modals allow-downloads"
   ```
2. مجوز **`allow-same-origin` عمداً حذف شده است**. طبق استاندارد HTML5، عدم حضور این مجوز باعث می‌شود محتوای درون `iframe` یک **Opaque Origin (`"null"`)** دریافت کند.
3. در نتیجه، اسکریپت‌های داخل فایل چالش قادر به خواندن `window.parent.document`، `localStorage`، کوکی‌ها یا پایگاه داده `IndexedDB` پلتفرم اصلی نیستند.
4. پیش از رندر، ماژول `htmlValidator.ts` سلامت فایل (عدم خالی‌بودن، عدم وجود بایت‌های باینری مخرب، توازن تگ‌های `<script>` و `<style>` و وجود ساختار پایه HTML) را بررسی می‌کند.

---

## ۴. قرارداد ارتباطی نسخه‌بندی‌شده (`darsnegar-bridge v1.0`)

چالش‌ها برای اجرا نیازی به پیاده‌سازی هیچ کد اضافی ندارند؛ بااین‌حال، برای یکپارچگی پیشرفته (مانند ارسال خودکار نمره آزمون به کارنامه دانش‌آموز یا هماهنگ‌شدن با تم تاریک/روشن پلتفرم)، قرارداد نسخه‌بندی‌شده زیر طراحی شده است:

### پیام‌های ارسالی از هسته به چالش:
- `HOST_INIT`: ارسال شناسه چالش، تم فعلی (`light` | `dark`) و نام نمایشی دانش‌آموز مهمان پس از بارگذاری.
- `HOST_THEME_CHANGE`: اطلاع‌رسانی تغییر تم در لحظه.

### پیام‌های دریافتی از چالش توسط هسته:
- `CHALLENGE_READY`: اعلام آمادگی چالش.
- `CHALLENGE_PROGRESS`: گزارش درصد پیشرفت (`answered`, `total`, `percent`).
- `CHALLENGE_COMPLETED`: ثبت نمره نهایی (`score`, `maxScore`, `correctCount`, `wrongCount`, `unansweredCount`, `durationSeconds`).
- `CHALLENGE_ERROR`: گزارش خطای داخلی چالش به نوار وضعیت محیط اجرا.
- `REQUEST_EXIT`: درخواست بازگشت کنترل‌شده به داشبورد اصلی.

تمامی پیام‌های ورودی پیش از پردازش، از نظر تطابق دقیق `event.source === iframe.contentWindow`، مجاز بودن `event.origin` و صحت ساختار شیء داده اعتبارسنجی می‌شوند.

---

## ۵. محدودیت ذخیره‌سازی محلی و نقشه راه نسخه آنلاین چندکاربره

### محدودیت نسخه فعلی:
در نسخه اولیه، پیاده‌سازی `IndexedDBStorageRepository` اطلاعات و فایل‌های بارگذاری‌شده را در مرورگر محلی کاربر ذخیره می‌کند. بنابراین چالش‌هایی که مدیر در مرورگر سیستم خود اضافه می‌کند، به‌صورت خودکار روی سیستم سایر کاربران ظاهر نمی‌شوند مگر آنکه فایل پشتیبان (`.json`) خروجی گرفته و بازیابی شود.

### مراحل تبدیل به نسخه آنلاین چندکاربره:
از آنجا که کل منطق برنامه به رابط `IStorageRepository` وابسته است (نه مستقیماً به `IndexedDB`)، برای مهاجرت به نسخه ابری مراحل زیر انجام می‌شود:
1. **احراز هویت و نقش‌ها (Auth & RBAC)**: اتصال به سرویس احراز هویت (مانند JWT / OAuth / Supabase Auth) برای تفکیک نقش «مدیر»، «دبیر» و «دانش‌آموز».
2. **ذخیره‌سازی ابری فایل‌های HTML (Object Storage + CDN)**: انتقال محتوای خام `htmlFile.content` و تصاویر کاور به فضای ذخیره‌سازی ابری (S3 / Cloudflare R2 / Supabase Storage) با دامنه مجزای ایزوله برای سرو کردن چالش‌ها.
3. **پایگاه داده رابطه‌ای مرکزی (PostgreSQL)**: ذخیره جداول `challenges`، `categories`، `users`، `attempts` و `question_banks`.
4. **پیاده‌سازی `RemoteApiStorageRepository`**: نوشتن کلاس جدید منطبق بر `IStorageRepository` که درخواست‌های REST/GraphQL ارسال کند و تزریق آن به `<App repository={remoteRepo} />` بدون تغییر در صفحات و کامپوننت‌ها.

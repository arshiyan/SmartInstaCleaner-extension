# SmartInstaCleaner 🤖
### Intelligent Instagram Follower Cleaner & Manager
**Version:** 2.2.0 | **Updated:** 2026-01-01

[English](#english) | [فارسی](#persian)

---

<a name="english"></a>
## 🇬🇧 English Documentation

### 🌟 Introduction
**SmartInstaCleaner** is a powerful and safe Chrome Extension designed to help you clean up your Instagram account by removing fake, inactive (ghost), and suspicious followers. Unlike simple bots, this tool prioritizes **account safety** by simulating real human behavior and strictly adhering to Instagram's activity limits.

### 🚀 Key Features

#### 1. Smart Detection Algorithms 🕵️‍♂️
The bot analyzes user profiles based on multiple criteria to identify low-quality accounts:
*   **Ghost Followers:** Users who haven't engaged with your recent posts (based on whitelist check).
*   **Fake Patterns:** Detects suspicious usernames (e.g., `user123456`, random alphanumeric strings).
*   **Inactive Accounts:** Checks for missing profile pictures and lack of posts.
*   **High Following Ratio:** Identifies accounts that follow thousands but have few followers.

#### 2. Safety First Architecture 🛡️
*   **Human Simulation:** Randomly scrolls, likes posts, and views content between actions to mimic a real user.
*   **Strict Rate Limiting:**
    *   **Hourly Limit:** Max 12 removals/hour (Auto-Hibernation mode triggers if reached).
    *   **Daily Limit:** Max 60 removals/day.
*   **Random Delays:** Variable intervals between actions (15-45 seconds) to avoid pattern detection.
*   **Automatic Breaks:** Takes long breaks (2-5 mins) after every few actions.

#### 3. Operation Modes 🎮
*   **Dry Run Mode (Safe Test):** Scans followers and generates a report of who *would* be removed, without actually deleting anyone. Perfect for verifying detection logic.
*   **Operational Mode:** Automatically removes detected fake followers while respecting safety limits.

#### 4. Data Protection & Reporting 📊
*   **Whitelist Backup:** One-click export of your "Safe List" (users who engage with you or you want to keep).
*   **Detailed CSV Reports:** Download full logs of analyzed users, including reasons for removal/keeping and operation status.
*   **Crash Recovery:** Saves progress (pagination cursor) automatically. If the browser closes, it resumes from where it left off.

### 📥 Installation Guide
1.  Download or clone this repository.
2.  Open Google Chrome and navigate to `chrome://extensions/`.
3.  Enable **"Developer mode"** (toggle in the top-right corner).
4.  Click **"Load unpacked"**.
5.  Select the `SmartInstaCleaner` folder.

### 🕹️ How to Use
1.  Log in to **Instagram** and go to your **Profile Page**.
2.  Click the extension icon in the Chrome toolbar.
3.  **Recommended Workflow:**
    *   Click **"Start (Dry Run)"** first. Let it scan 50-100 users.
    *   Check the logs or download the CSV report to verify the "Fake" detections.
    *   If satisfied, click **"Start (Auto Delete)"**.
4.  **Backup:** Click "Backup Whitelist" to save your safe users list.

### ⚠️ Disclaimer
This tool is for educational and management purposes. While we have implemented strict safety measures (Human Simulation, Rate Limiting), automated interaction with Instagram always carries a small risk.
*   **Do not use other automation tools simultaneously.**
*   **Do not manually mass-unfollow while the bot is running.**
*   **Use at your own risk.**

---

<a name="persian"></a>
## 🇮🇷 مستندات فارسی

### 🌟 معرفی
**SmartInstaCleaner** یک افزونه پیشرفته گوگل کروم برای مدیریت و پاکسازی فالوورهای اینستاگرام است. این ابزار با هدف شناسایی و حذف فالوورهای فیک، روح (بدون تعامل) و غیرفعال طراحی شده است. تفاوت اصلی این ابزار با ربات‌های معمولی، تمرکز ویژه بر **امنیت اکانت** شماست که با شبیه‌سازی دقیق رفتار انسانی و رعایت محدودیت‌های اینستاگرام انجام می‌شود.

### 🚀 ویژگی‌های کلیدی

#### ۱. الگوریتم‌های تشخیص هوشمند 🕵️‍♂️
ربات فالوورها را بر اساس معیارهای زیر آنالیز می‌کند:
*   **فالوورهای روح (Ghost):** کسانی که در پست‌های اخیر شما هیچ تعاملی (لایک/کامنت) نداشته‌اند.
*   **الگوهای فیک:** تشخیص نام‌های کاربری مشکوک (مانند اعداد طولانی یا حروف درهم).
*   **اکانت‌های غیرفعال:** بررسی نداشتن عکس پروفایل یا پست.
*   **نسبت فالووینگ نامتعارف:** اکانت‌هایی که هزاران نفر را فالو کرده‌اند اما فالوور کمی دارند.

#### ۲. معماری امنیت محور 🛡️
*   **شبیه‌سازی انسان:** ربات در حین کار، صفحه را اسکرول می‌کند، پست‌ها را لایک می‌کند و مکث می‌کند تا رفتار یک کاربر واقعی را تقلید کند.
*   **محدودیت‌های سخت‌گیرانه:**
    *   **سقف ساعتی:** حداکثر ۱۲ حذف در ساعت (در صورت رسیدن به سقف، ربات به "خواب زمستانی" می‌رود و ساعت بعد بیدار می‌شود).
    *   **سقف روزانه:** حداکثر ۶۰ حذف در روز.
*   **تأخیرهای تصادفی:** فاصله زمانی متغیر بین عملیات (۱۵ تا ۴۵ ثانیه) برای جلوگیری از تشخیص ربات.
*   **استراحت خودکار:** پس از هر چند عملیات، یک استراحت طولانی (۲ تا ۵ دقیقه) می‌کند.

#### ۳. حالت‌های عملکرد 🎮
*   **حالت آزمایشی (Dry Run):** فقط اسکن می‌کند و گزارش می‌دهد که چه کسانی فیک هستند، اما **هیچ‌کس را حذف نمی‌کند**. عالی برای اطمینان از صحت تشخیص.
*   **حالت عملیاتی:** پس از اطمینان، فالوورهای فیک شناسایی شده را به صورت خودکار حذف می‌کند.

#### ۴. گزارش‌دهی و محافظت از داده‌ها 📊
*   **پشتیبان‌گیری وایت‌لیست:** امکان دانلود لیست کاربران سفید (کسانی که نباید حذف شوند) با یک کلیک.
*   **گزارش CSV کامل:** دانلود فایل اکسل شامل نام کاربری، وضعیت (فیک/واقعی)، دلیل تشخیص و نتیجه عملیات.
*   **ذخیره وضعیت:** اگر مرورگر بسته شود، ربات دقیقاً از همان‌جایی که مانده بود (با حفظ صفحه فالوورها) ادامه می‌دهد.

### 📥 راهنمای نصب
۱. فایل‌های پروژه را دانلود کنید.
۲. در مرورگر کروم به آدرس `chrome://extensions/` بروید.
۳. گزینه **Developer mode** را در بالا سمت راست فعال کنید.
۴. دکمه **Load unpacked** را بزنید و پوشه `SmartInstaCleaner` را انتخاب کنید.

### 🕹️ راهنمای استفاده
۱. وارد پروفایل خود در **اینستاگرام** شوید.
۲. روی آیکون افزونه کلیک کنید.
۳. **روش پیشنهادی:**
    *   ابتدا دکمه **"شروع (حالت آزمایشی)"** را بزنید.
    *   پس از مدتی کارکرد، گزارش را دانلود و بررسی کنید.
    *   اگر تشخیص‌ها درست بود، دکمه **"شروع (حذف خودکار)"** را بزنید.
۴. برای امنیت بیشتر، گهگاهی از دکمه **"پشتیبان‌گیری (وایت‌لیست)"** استفاده کنید.

### ⚠️ سلب مسئولیت
این ابزار برای مدیریت شخصی اکانت طراحی شده است. با اینکه ما تمام مکانیزم‌های ایمنی (شبیه‌سازی انسان، محدودیت ساعتی و...) را پیاده‌سازی کرده‌ایم، استفاده از ابزارهای اتوماسیون همیشه ریسک کمی به همراه دارد.
*   **همزمان از ابزارهای دیگر استفاده نکنید.**
*   **هنگام کار ربات، به صورت دستی اقدام به آنفالو نکنید.**
*   **مسئولیت استفاده بر عهده کاربر است.**

# MISHKAT PANEL SHOP — GitHub Actions দিয়ে Android APK বানানো ও ইনস্টল করার গাইড

## ১. GitHub-এ কোড Push করুন
1. AI Studio-এর **GitHub** বাটনে ক্লিক করে আপনার GitHub অ্যাকাউন্টে নতুন একটি Repository-তে এই প্রজেক্টটি Push/Sync করুন।

## ২. GitHub থেকে APK Build ও Download করুন
1. আপনার GitHub Repository খুলে উপরের **Actions** ট্যাবে যান।
2. বাম পাশে **Build Android APK** সিলেক্ট করুন।
   - কোড Push করার সাথে সাথেই অটোমেটিক APK Build শুরু হয়ে যাবে।
   - না হলে ডান পাশে **Run workflow** → সবুজ **Run workflow** বাটনে ক্লিক করুন।
3. Build শেষ হতে ~৩–৫ মিনিট লাগবে (সবুজ টিক চিহ্ন আসবে)।
4. ওই completed workflow-এ ক্লিক করে নিচে **Artifacts** সেকশনে যান।
5. **MISHKAT-PANEL-SHOP-APK** নামের ZIP ফাইলটি ডাউনলোড করুন।
6. ZIP ফাইলটি Unzip করলে ভেতরে **`MISHKAT-PANEL-SHOP.apk`** পাবেন।

## ৩. ফোনে ইনস্টল করুন
1. `MISHKAT-PANEL-SHOP.apk` ফাইলটি ফোনে ট্যাপ করুন।
2. Android চাইলে **Install unknown apps / অজানা উৎস থেকে ইনস্টল** অনুমতি দিন।
3. **Install** চেপে অ্যাপটি চালু করুন — আপনার অরিজিনাল **MISHKAT PANEL SHOP** লোগোসহ অ্যাপটি ইনস্টল হয়ে যাবে!

## ৪. গুরুত্বপূর্ণ নোট (Login / Firebase)
- Android APK (WebView)-এর ভেতরে Google Sign-In ব্লক হতে পারে। তাই APK-তে কাস্টমার লগইনের জন্য **Firebase Console → Authentication → Sign-in method → Email/Password** চালু (Enable) করে রাখুন।
- আর ব্রাউজার থেকে সরাসরি **Install App** (PWA) দিয়ে ইনস্টল করলে Google Sign-In-ও কাজ করবে (অ্যাপের **Account** পেজেই **Install App** বাটন দেওয়া আছে)।

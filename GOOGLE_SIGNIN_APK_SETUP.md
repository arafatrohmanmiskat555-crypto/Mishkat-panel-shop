# MISHKAT PANEL SHOP — APK-এর ভেতরে Direct Google Sign-In সেটআপ গাইড

অ্যাপটির কোডের মধ্যে **Native Android Google Sign-In (Credential Manager)** ইতোমধ্যে যুক্ত করা হয়েছে, তাই APK-এর ভেতর থেকে সরাসরি Google Account Picker খুলবে (কোনো ব্রাউজারে redirect করবে না)।

বাস্তবে Google Login চালু করতে **Firebase Console-এ মাত্র একবার** নিচের ৪টি ধাপ সম্পন্ন করুন:

1. **Firebase Console খুলুন**: Project **`lucky-lotus-rxq1s`** → **Project Settings** → **Your apps** → **Add app** → **Android**।
2. নিচের তথ্যগুলো দিন:
   - **Android package name**: `com.mishkat.panelshop`
   - **SHA-1 & SHA-256 fingerprint**: GitHub Actions-এ **Build Android APK** রান করার পর লগের **"Print APK SHA-1 & SHA-256 Fingerprints"** অংশে exact SHA-1 ও SHA-256 প্রিন্ট করা থাকবে — সেগুলো কপি করে বসান।
3. **`google-services.json` ডাউনলোড করুন** এবং নিচের যেকোনো একটি উপায়ে দিন:
   - GitHub Repository → **Settings → Secrets and variables → Actions → New repository secret** → Name: **`GOOGLE_SERVICES_JSON`**, Value: ফাইলের পুরো JSON কন্টেন্ট পেস্ট করুন।
   - অথবা `google-services.json` ফাইলটি Repository-এর root ফোল্ডারে আপলোড করুন।
4. **Firebase Authentication → Sign-in method** থেকে **Google** (এবং চাইলে **Email/Password**) চালু নিশ্চিত করুন।

### Web OAuth Client ID (অটো-কনফিগার করা আছে)
```
445805102512-sal79pvm4jabdgftksp2sgs5lcbl3ch5.apps.googleusercontent.com
```

এরপর GitHub-এ **Actions → Build Android APK → Run workflow** চালালে ডাউনলোড করা নতুন APK-তে সরাসরি অ্যাপের ভেতর থেকেই Google Login কাজ করবে!

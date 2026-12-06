# Build Urbanist Peak Android APK via GitHub Actions

This project includes a ready-to-run GitHub Actions workflow (`.github/workflows/build-apk.yml`) and `capacitor.config.json` that automatically packages **Urbanist Peak** into an installable offline Android `.apk`.

## Steps (বাংলা / English)

1. **Push to GitHub (GitHub-এ আপলোড করুন):**
   - Click the **GitHub / Export** button in AI Studio (or push this folder to a GitHub repository on branch `main` or `master`).
2. **Run or Wait for GitHub Actions (Actions ট্যাব খুলুন):**
   - Open your repository on GitHub → click the **Actions** tab.
   - The **Build Android APK** workflow starts automatically on push (or click **Run workflow** manually).
3. **Download Your APK (APK ডাউনলোড করুন):**
   - Once the workflow finishes (~2–3 minutes), click the completed workflow run.
   - Scroll to **Artifacts** at the bottom and download **`Urbanist-Peak-APK`** (contains `Urbanist-Peak.apk`).
   - Transfer `Urbanist-Peak.apk` to your Android phone and install it.

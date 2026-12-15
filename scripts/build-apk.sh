#!/usr/bin/env bash
# Build a signed release APK of the app, locally (no EAS account needed).
# Needs: Android SDK (ANDROID_HOME), JDK 17+, and a keystore in ~/.config/longshot (see README).
# The API URL is baked in from app/.env (EXPO_PUBLIC_API_URL).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEYDIR="${LONGSHOT_KEY_DIR:-$HOME/.config/longshot}"
source "$KEYDIR/keystore.env"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
unset EXPO_PUBLIC_API_URL # use app/.env, never a stale shell value

cd "$ROOT/app"
grep -q EXPO_PUBLIC_API_URL .env || { echo "app/.env needs EXPO_PUBLIC_API_URL"; exit 1; }
npx expo prebuild --platform android --clean --no-install >/dev/null

# release signing from the keystore outside the repo
GRADLE=android/app/build.gradle
python3 - "$GRADLE" <<'PY'
import sys
f = sys.argv[1]; s = open(f).read()
s = s.replace("""    signingConfigs {
        debug {""", """    signingConfigs {
        release {
            storeFile file(System.getenv("LONGSHOT_KEYSTORE"))
            storePassword System.getenv("LONGSHOT_STORE_PASSWORD")
            keyAlias System.getenv("LONGSHOT_KEY_ALIAS")
            keyPassword System.getenv("LONGSHOT_STORE_PASSWORD")
        }
        debug {""", 1)
a = s.index("        release {", s.index("buildTypes {"))
b = s.index("signingConfig signingConfigs.debug", a)
s = s[:b] + "signingConfig signingConfigs.release" + s[b + len("signingConfig signingConfigs.debug"):]
open(f, "w").write(s)
PY

export LONGSHOT_KEYSTORE="$KEYDIR/longshot-release.keystore" LONGSHOT_STORE_PASSWORD LONGSHOT_KEY_ALIAS
# arm64 only: Seeker and modern phones; keeps the APK about a third of the size
cd android && ./gradlew --quiet assembleRelease -PreactNativeArchitectures=arm64-v8a
mkdir -p "$ROOT/dist"
cp app/build/outputs/apk/release/app-release.apk "$ROOT/dist/longshot.apk"
echo "built $ROOT/dist/longshot.apk"

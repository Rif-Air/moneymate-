import glob
import os
from PIL import Image

RES_DIR = os.path.join("android", "app", "src", "main", "res")
ICON_SRC = os.path.join("assets", "icon.png")
FG_SRC = os.path.join("assets", "icon-foreground.png")
SPLASH_SRC = os.path.join("assets", "splash.png")

if not os.path.exists(RES_DIR):
    raise SystemExit(f"Android res directory not found at {RES_DIR}")

# 1. Remove ALL default Capacitor launcher icons (.webp, .png, .xml) so zero fallback blue icons remain
for pattern in [
    os.path.join(RES_DIR, "mipmap-*", "ic_launcher*"),
]:
    for f in glob.glob(pattern):
        os.remove(f)
        print("Removed old icon:", f)

icon_img = Image.open(ICON_SRC).convert("RGBA")
fg_img = Image.open(FG_SRC).convert("RGBA")

# 2. Generate exact PNG launcher icons for every Android density
DENSITIES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}

for folder, (legacy_size, fg_size) in DENSITIES.items():
    out_dir = os.path.join(RES_DIR, folder)
    os.makedirs(out_dir, exist_ok=True)

    icon_resized = icon_img.resize((legacy_size, legacy_size), Image.Resampling.LANCZOS)
    icon_resized.save(os.path.join(out_dir, "ic_launcher.png"), "PNG")
    icon_resized.save(os.path.join(out_dir, "ic_launcher_round.png"), "PNG")

    fg_resized = fg_img.resize((fg_size, fg_size), Image.Resampling.LANCZOS)
    fg_resized.save(os.path.join(out_dir, "ic_launcher_foreground.png"), "PNG")
    print(f"Generated {folder}: {legacy_size}px & fg {fg_size}px")

# 3. Write clean adaptive icon XMLs pointing strictly to our MoneyMate foreground & emerald background
anydpi_dir = os.path.join(RES_DIR, "mipmap-anydpi-v26")
os.makedirs(anydpi_dir, exist_ok=True)

adaptive_xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
"""

for name in ["ic_launcher.xml", "ic_launcher_round.xml"]:
    with open(os.path.join(anydpi_dir, name), "w", encoding="utf-8") as f:
        f.write(adaptive_xml)

values_dir = os.path.join(RES_DIR, "values")
os.makedirs(values_dir, exist_ok=True)
with open(os.path.join(values_dir, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B5740</color>
</resources>
""")

# 4. Replace splash image if drawable/splash.png exists
if os.path.exists(SPLASH_SRC):
    splash_img = Image.open(SPLASH_SRC).convert("RGBA")
    for splash_path in glob.glob(os.path.join(RES_DIR, "drawable*", "splash.png")):
        cur = Image.open(splash_path)
        splash_img.resize(cur.size, Image.Resampling.LANCZOS).save(splash_path, "PNG")
        print("Updated splash:", splash_path)

# 5. Ensure AndroidManifest.xml has Camera & Media permissions for Profile Photo picking
manifest_path = os.path.join("android", "app", "src", "main", "AndroidManifest.xml")
if os.path.exists(manifest_path):
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = f.read()

    perms = [
        '<uses-permission android:name="android.permission.CAMERA" />',
        '<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />',
        '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    ]
    missing = [p for p in perms if p.split('"')[1] not in manifest]
    if missing:
        manifest = manifest.replace(
            "<application",
            "\n    ".join(missing) + "\n\n    <application",
            1,
        )
        print("Added camera/media permissions to AndroidManifest.xml")

    # 6. Register custom URL scheme deep link (io.moneymate.app://auth-callback) for Google OAuth PKCE
    if 'android:scheme="io.moneymate.app"' not in manifest and "</activity>" in manifest:
        oauth_intent = """            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="io.moneymate.app" android:host="auth-callback" />
            </intent-filter>
        </activity>"""
        manifest = manifest.replace("</activity>", oauth_intent, 1)
        print("Added io.moneymate.app://auth-callback deep link to AndroidManifest.xml")

    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write(manifest)

print("MoneyMate Android icons, permissions & Google OAuth deep link applied successfully!")

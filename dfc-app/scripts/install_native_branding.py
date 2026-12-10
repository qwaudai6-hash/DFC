#!/usr/bin/env python3
"""Installs DFC's generated 1024x1024 App Icon and Splash assets into native
Android (mipmap-*) and iOS (AppIcon.appiconset + LaunchImage.imageset) folders."""
import json
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICON_SRC = os.path.join(ROOT, "assets", "branding", "app_icon.png")
SPLASH_SRC = os.path.join(ROOT, "assets", "branding", "splash_logo.png")

if not os.path.exists(ICON_SRC):
    raise SystemExit(f"Missing {ICON_SRC}")

icon = Image.open(ICON_SRC).convert("RGB")
splash = Image.open(SPLASH_SRC).convert("RGBA") if os.path.exists(SPLASH_SRC) else icon.convert("RGBA")

# ---------- Android Launcher Icons ----------
android_res = os.path.join(ROOT, "android", "app", "src", "main", "res")
if os.path.isdir(android_res):
    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, px in densities.items():
        d = os.path.join(android_res, folder)
        os.makedirs(d, exist_ok=True)
        icon.resize((px, px), Image.LANCZOS).save(os.path.join(d, "ic_launcher.png"), "PNG", optimize=True)

    # Native Android launch splash drawable (#111113 Obsidian + centered logo)
    drawable_dir = os.path.join(android_res, "drawable")
    os.makedirs(drawable_dir, exist_ok=True)
    splash.resize((320, 320), Image.LANCZOS).save(os.path.join(drawable_dir, "dfc_splash_mark.png"), "PNG", optimize=True)
    for lb_folder in ["drawable", "drawable-v21"]:
        lb_path = os.path.join(android_res, lb_folder, "launch_background.xml")
        if os.path.isdir(os.path.join(android_res, lb_folder)):
            with open(lb_path, "w", encoding="utf-8") as f:
                f.write("""<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <color android:color="#111113" />
    </item>
    <item>
        <bitmap android:gravity="center" android:src="@drawable/dfc_splash_mark" />
    </item>
</layer-list>
""")
    print("Installed Android launcher icons & native Obsidian launch splash.")

# ---------- iOS AppIcon.appiconset & LaunchImage.imageset ----------
ios_icon_dir = os.path.join(ROOT, "ios", "Runner", "Assets.xcassets", "AppIcon.appiconset")
if os.path.isdir(ios_icon_dir):
    contents_path = os.path.join(ios_icon_dir, "Contents.json")
    if os.path.exists(contents_path):
        data = json.load(open(contents_path, encoding="utf-8"))
        for entry in data.get("images", []):
            fn = entry.get("filename")
            size_str = entry.get("size", "")
            scale_str = entry.get("scale", "1x")
            if fn and "x" in size_str:
                base = float(size_str.split("x")[0])
                scale = int(scale_str.replace("x", ""))
                px = int(round(base * scale))
                icon.resize((px, px), Image.LANCZOS).save(os.path.join(ios_icon_dir, fn), "PNG", optimize=True)
    print("Installed iOS AppIcon.appiconset across all iPhone/iPad densities.")

ios_launch_dir = os.path.join(ROOT, "ios", "Runner", "Assets.xcassets", "LaunchImage.imageset")
if os.path.isdir(ios_launch_dir):
    for fn, px in [("LaunchImage.png", 180), ("LaunchImage@2x.png", 360), ("LaunchImage@3x.png", 540)]:
        splash.resize((px, px), Image.LANCZOS).save(os.path.join(ios_launch_dir, fn), "PNG", optimize=True)
    print("Installed iOS LaunchImage assets.")

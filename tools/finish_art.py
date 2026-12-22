from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "art" / "out"
APP = ROOT.parent / "app"
SILK_TOP = 325 / 240
SMALL = 210
PATCH = 720
TILE = 512
ICON = 1024
CROP = 250
SIZES = {"icon-180.png": 180, "icon-192.png": 192, "icon-512.png": 512}


def picture(name):
    return Image.open(OUT / f"{name}.png").convert("RGBA")


def narrower(image, width):
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def whole_tassel():
    charm, silk = picture("charm"), picture("silk")
    sheet = Image.new("RGBA", (charm.width, charm.width * 4))
    sheet.alpha_composite(silk, (0, round(SILK_TOP * charm.width)))
    sheet.alpha_composite(charm)
    return sheet


def shadow_of(layer, blur, strength):
    alpha = layer.getchannel("A").filter(ImageFilter.GaussianBlur(blur)).point(lambda a: int(a * strength))
    shadow = Image.new("RGBA", layer.size, (6, 1, 2, 0))
    shadow.putalpha(alpha)
    return shadow


def app_icon():
    icon = picture("lacquer").resize((ICON, ICON), Image.LANCZOS)
    tassel = narrower(whole_tassel(), 760)
    layer = Image.new("RGBA", (ICON, 3200))
    layer.alpha_composite(tassel, ((ICON - tassel.width) // 2, 0))
    layer = layer.rotate(8, Image.BICUBIC, center=(ICON // 2, 900)).crop((0, CROP, ICON, CROP + ICON))
    icon.alpha_composite(shadow_of(layer, 26, 0.85).crop((0, 0, ICON - 40, ICON - 34)), (40, 34))
    icon.alpha_composite(layer)
    return icon.convert("RGB")


if __name__ == "__main__":
    (APP / "art").mkdir(exist_ok=True)
    (APP / "icons").mkdir(exist_ok=True)
    for name, width in {"charm": SMALL, "silk": SMALL, "eyepatch": PATCH, "hoop": 276, "cord": 27}.items():
        narrower(picture(name), width).save(APP / "art" / f"{name}.webp", quality=90, method=6)
    narrower(picture("lacquerTile"), TILE).convert("RGB").save(APP / "art" / "lacquer.webp", quality=82, method=6)
    icon = app_icon()
    icon.save(OUT / "icon.png")
    for name, size in SIZES.items():
        icon.resize((size, size), Image.LANCZOS).save(APP / "icons" / name)

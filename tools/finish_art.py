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
TASSEL_WIDTH = 760
TASSEL_TOP = -190
TILT = 8
TILT_DROP = 138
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
    tassel = narrower(whole_tassel(), TASSEL_WIDTH)
    layer = Image.new("RGBA", (ICON * 2, ICON * 3))
    layer.alpha_composite(tassel, (ICON - tassel.width // 2, ICON // 2 + TASSEL_TOP))
    layer = layer.rotate(TILT, Image.BICUBIC, center=(ICON, ICON + TILT_DROP))
    corner = (ICON // 2, ICON // 2)
    icon.alpha_composite(shadow_of(layer, 26, 0.85), (0, 0), (corner[0] - 40, corner[1] - 34, corner[0] + ICON - 40, corner[1] + ICON - 34))
    icon.alpha_composite(layer, (0, 0), (*corner, corner[0] + ICON, corner[1] + ICON))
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

from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "art" / "out"
APP = ROOT.parent / "app"
SILK_TOP = 282 / 240
TASSEL_SHAPE = 1282 / 240
RING_MIDDLE = 64 / 240
SMALL = 210
PATCH = 720
TILE = 512
ICON = 1024
TASSEL_WIDTH = 470
PAIR = [((706, 172), -8), ((318, 192), 9)]
TASSEL_LIGHT = 1.12
TASSEL_COLOUR = 1.08
EDGE_RED = (40, 12, 14)
MIDDLE_RED = (104, 28, 32)
WAVE_GOLD = (196, 146, 84)
WAVE_START = 34
WAVE_STRENGTH = 0.99
GLOW = (150, 60, 874, 964)
GLOW_BLUR = 190
SIZES = {"icon-180.png": 180, "icon-192.png": 192, "icon-512.png": 512}
ROUND_ICON = "icon-round-512.png"
ROUND_ROOM = 0.78


def picture(name):
    return Image.open(OUT / f"{name}.png").convert("RGBA")


def narrower(image, width):
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def brighter(image):
    colours = ImageEnhance.Brightness(image.convert("RGB")).enhance(TASSEL_LIGHT)
    colours = ImageEnhance.Color(colours).enhance(TASSEL_COLOUR)
    colours.putalpha(image.getchannel("A"))
    return colours


def whole_tassel(width):
    charm, silk = picture("charm"), picture("silk")
    sheet = Image.new("RGBA", (charm.width, round(charm.width * TASSEL_SHAPE)))
    sheet.alpha_composite(silk, (0, round(SILK_TOP * charm.width)))
    sheet.alpha_composite(charm)
    return brighter(narrower(sheet, width))


def icon_background():
    glow = Image.new("L", (ICON, ICON), 0)
    ImageDraw.Draw(glow).ellipse(GLOW, fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(GLOW_BLUR))
    red = Image.composite(Image.new("RGB", glow.size, MIDDLE_RED), Image.new("RGB", glow.size, EDGE_RED), glow)
    waves = picture("lacquer").resize((ICON, ICON), Image.LANCZOS).convert("L").filter(ImageFilter.GaussianBlur(1))
    waves = waves.point(lambda light: max(0, min(255, int((light - WAVE_START) * WAVE_STRENGTH))))
    return Image.composite(Image.new("RGB", glow.size, WAVE_GOLD), red, waves).convert("RGBA")


def shadow_of(layer, blur, strength):
    alpha = layer.getchannel("A").filter(ImageFilter.GaussianBlur(blur)).point(lambda a: int(a * strength))
    shadow = Image.new("RGBA", layer.size, (6, 1, 2, 0))
    shadow.putalpha(alpha)
    return shadow


def hung(tassel, ring, tilt):
    layer = Image.new("RGBA", (ICON * 3, ICON * 3))
    layer.alpha_composite(tassel, (ICON + ring[0] - tassel.width // 2, ICON + ring[1] - round(RING_MIDDLE * tassel.width)))
    return layer.rotate(tilt, Image.BICUBIC, center=(ICON + ring[0], ICON + ring[1]))


def app_icon(room=1):
    icon = icon_background()
    tassel = whole_tassel(round(TASSEL_WIDTH * room))
    for ring, tilt in PAIR:
        layer = hung(tassel, [round(ICON / 2 + (place - ICON / 2) * room) for place in ring], tilt)
        icon.alpha_composite(shadow_of(layer, 20, 0.9), (0, 0), (ICON - 26, ICON - 26, ICON * 2 - 26, ICON * 2 - 26))
        icon.alpha_composite(layer, (0, 0), (ICON, ICON, ICON * 2, ICON * 2))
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
    app_icon(ROUND_ROOM).resize((TILE, TILE), Image.LANCZOS).save(APP / "icons" / ROUND_ICON)

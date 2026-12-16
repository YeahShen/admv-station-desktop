"""Generate the branded bitmaps used by the Windows NSIS installer.

The output files are committed, so this script only has to run when the brand
art changes. It renders at 4x and downsamples, which keeps the rounded corners
and the letterspaced wordmark smooth at 1x.

    python build/generate-installer-art.py                       # write the .bmp files
    python build/generate-installer-art.py --preview <dir>        # also write .png previews
    python build/generate-installer-art.py --out <dir>            # write somewhere else

Outputs (24-bit BMP, no alpha channel - NSIS does not blend alpha):
    build/installerSidebar.bmp  167x288  welcome / finish page side panel
    build/installerHeader.bmp   150x57   header image of the inner pages

The sidebar matches the pixel size NSIS paints it at (a 109x193 dialog-unit
control), so the art lands 1:1 instead of being squeezed into shape.

Design: warm charcoal (#221E19 -> #12100E) with the pizza mark from
build/icons/favicon.png and an amber (#F0B068) accent, so the wizard matches
the installer icon the user just double-clicked.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

BUILD_DIR = Path(__file__).resolve().parent
ICON_PNG = BUILD_DIR / 'icons' / 'favicon.png'
CJK_FONT = BUILD_DIR / 'fonts' / 'PingFangSC-Regular.ttf'
DISPLAY_FONT_CANDIDATES = [
    Path('C:/Windows/Fonts/bahnschrift.ttf'),
    Path('C:/Windows/Fonts/seguisb.ttf'),
    Path('/System/Library/Fonts/HelveticaNeue.ttc'),
]

SIDEBAR_SIZE = (167, 288)
HEADER_SIZE = (150, 57)

INK_TOP = (34, 30, 25)
INK_BOTTOM = (18, 16, 14)
AMBER = (240, 176, 104)
AMBER_SOFT = (246, 200, 141)
CREAM = (244, 239, 230)
INK_TEXT = (36, 31, 25)

SS = 4  # supersampling factor


def load_display_font(size: int) -> ImageFont.FreeTypeFont:
    for path in DISPLAY_FONT_CANDIDATES:
        if not path.exists():
            continue
        font = ImageFont.truetype(str(path), size)
        # Bahnschrift ships as a variable font; pick the semibold instance.
        try:
            font.set_variation_by_name('SemiBold')
        except Exception:
            try:
                font.set_variation_by_name('Semibold')
            except Exception:
                pass
        return font
    raise SystemExit('No display font found, edit DISPLAY_FONT_CANDIDATES.')


def text_width(text: str, font: ImageFont.FreeTypeFont, tracking: float) -> float:
    if not text:
        return 0.0
    return sum(font.getlength(ch) for ch in text) + tracking * (len(text) - 1)


def draw_tracked(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    tracking: float,
    fill: tuple[int, int, int],
    align: str = 'left',
) -> None:
    """Draw `text` with extra letter spacing; `xy` is the top-left / top-right anchor."""
    x, y = xy
    width = text_width(text, font, tracking)
    if align == 'right':
        x -= width
    elif align == 'center':
        x -= width / 2
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += font.getlength(ch) + tracking


def vertical_gradient(size: tuple[int, int], top, bottom) -> Image.Image:
    width, height = size
    ramp = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    top_arr = np.array(top, dtype=np.float32)
    bottom_arr = np.array(bottom, dtype=np.float32)
    rows = top_arr + (bottom_arr - top_arr) * ramp
    arr = np.repeat(rows[:, None, :], width, axis=1)
    return Image.fromarray(arr.astype(np.uint8), 'RGB')


def radial_mask(size: tuple[int, int], center, radius: float, blur: float) -> Image.Image:
    width, height = size
    scale = 4
    small = (max(2, width // scale), max(2, height // scale))
    mask = Image.new('L', small, 0)
    draw = ImageDraw.Draw(mask)
    cx, cy = center[0] / scale, center[1] / scale
    r = radius / scale
    steps = 48
    for i in range(steps):
        t = i / (steps - 1)
        alpha = int(255 * (1 - t) ** 2.2)
        draw.ellipse([cx - r * t, cy - r * t, cx + r * t, cy + r * t], fill=alpha)
    mask = mask.resize((width, height), Image.LANCZOS)
    return mask.filter(ImageFilter.GaussianBlur(blur))


def add_glow(base: Image.Image, center, radius: float, color, strength: float) -> Image.Image:
    mask = radial_mask(base.size, center, radius, blur=base.size[0] * 0.04)
    mask = mask.point(lambda v: int(v * strength))
    return Image.composite(Image.new('RGB', base.size, color), base, mask)


def add_grain(img: Image.Image, amount: float = 2.4) -> Image.Image:
    """Break up the gradient so the 24-bit BMP never shows visible banding."""
    rng = np.random.default_rng(7)
    arr = np.asarray(img, dtype=np.float32)
    noise = rng.normal(0.0, amount, size=(arr.shape[0], arr.shape[1], 1))
    arr = np.clip(arr + noise, 0, 255)
    return Image.fromarray(arr.astype(np.uint8), 'RGB')


def logo_mark(size: int) -> Image.Image:
    icon = Image.open(ICON_PNG).convert('RGBA')
    icon = icon.crop(icon.getchannel('A').getbbox())
    icon = icon.resize((size, size), Image.LANCZOS)
    return icon


def draw_sidebar() -> Image.Image:
    width, height = SIDEBAR_SIZE
    canvas = (width * SS, height * SS)
    cx = width / 2
    img = vertical_gradient(canvas, INK_TOP, INK_BOTTOM)
    img = add_glow(img, (cx * SS, 156 * SS), 140 * SS, AMBER, 0.16)
    img = add_glow(img, (cx * SS, 96 * SS), 95 * SS, AMBER_SOFT, 0.22)

    overlay = Image.new('RGBA', canvas, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Logo tile ---------------------------------------------------------------
    tile = 88
    left = (width - tile) / 2 * SS
    top = 44 * SS
    box = [left, top, left + tile * SS, top + tile * SS]
    radius = 25 * SS
    draw.rounded_rectangle([box[0], box[1] + 3 * SS, box[2], box[3] + 3 * SS], radius=radius,
                           fill=(0, 0, 0, 45))
    draw.rounded_rectangle(box, radius=radius, fill=(255, 255, 255, 22),
                           outline=(AMBER[0], AMBER[1], AMBER[2], 96), width=max(1, SS // 2))
    mark = logo_mark(65 * SS)
    overlay.alpha_composite(mark, (int(left + (tile * SS - mark.width) / 2),
                                   int(top + (tile * SS - mark.height) / 2)))

    # Wordmark ---------------------------------------------------------------
    word_font = load_display_font(28 * SS)
    sub_font = load_display_font(15 * SS)
    cjk_font = ImageFont.truetype(str(CJK_FONT), 11 * SS)

    draw_tracked(draw, (cx * SS, 150 * SS), 'AMY', word_font, 4.4 * SS, (243, 177, 107),
                 align='center')
    draw_tracked(draw, (cx * SS, 184 * SS), 'STATIONS', sub_font, 5.0 * SS, CREAM,
                 align='center')

    # Rule + subtitle --------------------------------------------------------
    draw.line([((cx - 13) * SS, 216 * SS), ((cx + 13) * SS, 216 * SS)],
              fill=(AMBER[0], AMBER[1], AMBER[2], 110), width=max(1, SS // 2))
    draw_tracked(draw, (cx * SS, 228 * SS), '桌面客户端', cjk_font, 1.8 * SS,
                 (158, 148, 135), align='center')

    # Hairlines --------------------------------------------------------------
    draw.line([(0, canvas[1] - 1), (canvas[0], canvas[1] - 1)],
              fill=(AMBER[0], AMBER[1], AMBER[2], 70), width=max(1, SS // 2))
    draw.line([(canvas[0] - 1, 0), (canvas[0] - 1, canvas[1])], fill=(255, 255, 255, 14),
              width=max(1, SS // 2))

    img = Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB')
    img = add_grain(img)
    return img.resize(SIDEBAR_SIZE, Image.LANCZOS)


def draw_header() -> Image.Image:
    width, height = HEADER_SIZE
    canvas = (width * SS, height * SS)
    img = Image.new('RGB', canvas, (255, 255, 255))

    word_font = load_display_font(12 * SS)
    word = 'AMY STATIONS'
    tracking = 1.4 * SS

    right = 13 * SS
    icon_size = 26 * SS
    gap = 10 * SS
    word_w = text_width(word, word_font, tracking)
    cluster_w = icon_size + gap + word_w
    x0 = canvas[0] - right - cluster_w

    overlay = Image.new('RGBA', canvas, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    mark = logo_mark(icon_size)
    overlay.alpha_composite(mark, (int(x0), int((canvas[1] - icon_size) / 2)))

    # Single baseline line, optically centred on the icon.
    line_height = sum(word_font.getmetrics())
    draw_tracked(draw, (x0 + icon_size + gap, (canvas[1] - line_height) / 2), word, word_font,
                 tracking, INK_TEXT)

    img = Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB')
    return img.resize(HEADER_SIZE, Image.LANCZOS)


def parse_args() -> tuple[Path, Path | None]:
    out_dir = BUILD_DIR
    preview_dir = None
    argv = sys.argv[1:]
    for i, arg in enumerate(argv):
        if arg == '--out':
            out_dir = Path(argv[i + 1])
        elif arg == '--preview':
            preview_dir = Path(argv[i + 1])
    return out_dir, preview_dir


def main() -> None:
    out_dir, preview_dir = parse_args()
    out_dir.mkdir(parents=True, exist_ok=True)
    if preview_dir is not None:
        preview_dir.mkdir(parents=True, exist_ok=True)

    for name, image in (('installerSidebar', draw_sidebar()), ('installerHeader', draw_header())):
        out = out_dir / f'{name}.bmp'
        image.save(out, 'BMP')
        print(f'wrote {out} ({image.width}x{image.height})')
        if preview_dir is not None:
            image.save(preview_dir / f'{name}.png')
            image.resize((image.width * 3, image.height * 3), Image.LANCZOS).save(
                preview_dir / f'{name}@3x.png'
            )


if __name__ == '__main__':
    main()

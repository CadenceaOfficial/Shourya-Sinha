"""Generate transparent white-mark, black-dot Cadencea favicon and icon assets."""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
SOURCE_PATH = ROOT / "cadencea-logo-hero-transparent.png"
FILL_RATIO = 0.86

# Bounding boxes of the two interior dots in the source 889x695 image.
LEFT_DOT_BOUNDS = (142, 299, 217, 374)
RIGHT_DOT_BOUNDS = (573, 184, 647, 258)


def _in_bounds(x: int, y: int, bounds: tuple[int, int, int, int]) -> bool:
    x0, y0, x1, y1 = bounds
    return x0 <= x <= x1 and y0 <= y <= y1


def load_inverted_mark(source_path: Path) -> Image.Image:
    """Crop the transparent logo, make outer mark/text white, and make inner dots black."""
    src = Image.open(source_path).convert("RGBA")
    bbox = src.getchannel("A").getbbox()
    if bbox is None:
        raise ValueError(f"Source image {source_path} is completely transparent")

    cropped = src.crop(bbox)
    ox, oy = bbox[0], bbox[1]
    width, height = cropped.size
    src_px = cropped.load()

    inverted = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    dst_px = inverted.load()

    for y in range(height):
        for x in range(width):
            r, g, b, a = src_px[x, y]
            if a == 0:
                continue
            gx, gy = x + ox, y + oy
            if _in_bounds(gx, gy, LEFT_DOT_BOUNDS) or _in_bounds(gx, gy, RIGHT_DOT_BOUNDS):
                # Invert interior white dot + black arch rim -> black dot + white arch rim.
                dst_px[x, y] = (255 - r, 255 - g, 255 - b, a)
                continue

            # Convert dark outer stroke + residual white fringe into crisp white with clean alpha.
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            new_a = max(0, min(255, int(round(a * (1.0 - lum / 255.0)))))
            if new_a > 0:
                dst_px[x, y] = (255, 255, 255, new_a)

    return inverted


def render_square_icon(mark: Image.Image, size: int, fill_ratio: float = FILL_RATIO) -> Image.Image:
    """Center the cropped mark inside a transparent square canvas at the target fill ratio."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    mw, mh = mark.size
    target_w = max(1, int(round(size * fill_ratio)))
    target_h = max(1, int(round(target_w * mh / mw)))
    resized = mark.resize((target_w, target_h), Image.Resampling.LANCZOS)
    x = (size - target_w) // 2
    y = (size - target_h) // 2
    canvas.alpha_composite(resized, (x, y))
    return canvas


def main() -> None:
    mark = load_inverted_mark(SOURCE_PATH)

    png_targets = {
        "cadencea-16.png": 16,
        "cadencea-32.png": 32,
        "cadencea-48.png": 48,
        "cadencea-180.png": 180,
        "cadencea-192.png": 192,
        "cadencea-512.png": 512,
        "favicon.png": 512,
    }

    rendered: dict[int, Image.Image] = {}
    for filename, size in png_targets.items():
        if size not in rendered:
            rendered[size] = render_square_icon(mark, size)
        rendered[size].save(ROOT / filename, format="PNG", optimize=True)

    rendered[48].save(
        ROOT / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[rendered[16], rendered[32]],
    )
    print("Generated inverted white/black Cadencea favicon assets successfully.")


if __name__ == "__main__":
    main()

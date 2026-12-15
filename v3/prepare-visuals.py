"""Generate optional hero images and the site's OFL Noto Serif SC webfont."""
from argparse import ArgumentParser
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image

FONT_URL = (
    "https://raw.githubusercontent.com/google/fonts/"
    "2e61f4355afd22b801791b0df176065082423b87/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf"
)

parser = ArgumentParser(description=__doc__)
parser.add_argument("image", type=Path, nargs="?", help="Artwork to resize into hero images")
parser.add_argument("--font-source", type=Path, help="Local copy of the Noto Serif SC variable font")
args = parser.parse_args()

base = Path(__file__).resolve().parent
if args.image:
    with Image.open(args.image) as source:
        art = source.convert("RGB")
    for width in (1400, 860):
        size = (width, round(art.height * width / art.width))
        art.resize(size, Image.Resampling.LANCZOS).save(
            base / f"assets/hero-{width}.webp", quality=86, method=6
        )

# Include text from the catalogue and other dynamic content as well as HTML headings.
sources = sorted([*base.glob("*.html"), *base.glob("*.css"), *(base / "js").glob("*.js")])
characters = {" ", "　"}
for path in sources:
    characters.update(char for char in path.read_text(encoding="utf-8") if not char.isspace())

if args.font_source:
    font = TTFont(args.font_source)
else:
    with urlopen(FONT_URL, timeout=45) as response:
        font = TTFont(BytesIO(response.read()))

options = subset.Options()
options.name_IDs = ["*"]
subsetter = subset.Subsetter(options=options)
subsetter.populate(text="".join(sorted(characters)))
subsetter.subset(font)
display_font = instantiateVariableFont(font, {"wght": 700}, updateFontNames=True)
display_font.flavor = "woff2"
display_font.save(base / "assets/jianghai-title.woff2")
print("Title subset:", len(display_font.getBestCmap()), "glyph mappings")

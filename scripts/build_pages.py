"""Build ru/, it/ and de/ from index.html and translations/ (UC-DK-04).

python3 scripts/build_pages.py

index.html is the English page and the only page to edit by hand. translations/<language>.json
holds the text for each language, translations/unchanged.json the names that stay the same.
"""
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://denis7kom.github.io/denis-komarov/"
LOCALES = {"ru": "ru_RU", "it": "it_IT", "de": "de_DE"}
MARKUP = re.compile(r"(<!--.*?-->|<script\b.*?</script>|<[^>]+>)", re.S)
ATTRIBUTE = re.compile(r'(\s(?:aria-label|title|alt|placeholder|data-play|data-pause)=")([^"]+)(")')
META = re.compile(r'(<meta (?:name|property)="(?:description|(?:og|twitter):(?:title|description|image:alt))" content=")([^"]+)(")')

LETTER = re.compile(r'(href="mailto:[^?"]+\?subject=)([^&"]+)(&(?:amp;)?body=)([^"]+)(")')


def rewrite(page, translate):
    """Pass every text that a visitor can read or hear through translate()."""
    def attribute(match):
        return match[1] + html.escape(translate(html.unescape(match[2]))) + match[3]

    def letter(match):
        subject, body = unquote(match[2]), unquote(match[4])
        body = body.replace(body.strip(), translate(body.strip()))
        return match[1] + quote(translate(subject), safe="") + match[3] + quote(body, safe="") + match[5]

    parts = MARKUP.split(page)
    for i, part in enumerate(parts):
        if i % 2:
            if not part.startswith(("<!--", "<script")):
                parts[i] = LETTER.sub(letter, META.sub(attribute, ATTRIBUTE.sub(attribute, part)))
        elif part.strip():
            text = part.strip()
            parts[i] = part.replace(text, html.escape(translate(html.unescape(text)), quote=False))
    return "".join(parts)


def texts(page):
    found = []
    rewrite(page, lambda text: found.append(text) or text)
    return [text for text in found if re.search(r"[^\W\d_]", text)]


def manifest(page, lang):
    """The installed site opens in the language of its page; one id keeps it one app."""
    up = "./" if lang == "en" else "../"
    title = re.search(r"<title>(.*?)</title>", page, re.S)[1]
    description = re.search(r'<meta name="description" content="([^"]+)"', page)[1]
    icons = [("icon-192.png", "192x192", "any"), ("icon-512.png", "512x512", "any"), ("icon-maskable-512.png", "512x512", "maskable")]
    section = {name: html.unescape(re.search(rf'<a href="#{name}">(.*?)</a>', page)[1]) for name in ("work", "contact")}
    section["terminal"] = html.unescape(re.search(r'id="terminal".*?section-kicker">(.*?)<', page, re.S)[1])
    screens = [("phone-1", "780x1688", "narrow"), ("phone-2", "780x1688", "narrow"), ("phone-3", "780x1688", "narrow"), ("wide-1", "1280x800", "wide"), ("wide-2", "1280x800", "wide")]
    labels = {"1": html.unescape(title).strip(), "2": section["work"], "3": section["terminal"]}
    return json.dumps({
        "id": "/denis-komarov/",
        "name": html.unescape(title).strip(),
        "short_name": "Denis Komarov",
        "description": html.unescape(description),
        "lang": lang,
        "start_url": "./",
        "scope": up,
        "display": "standalone",
        "background_color": "#050403",
        "theme_color": "#050403",
        "icons": [
            {"src": f"{up}assets/icons/{name}", "sizes": sizes, "type": "image/png", "purpose": purpose}
            for name, sizes, purpose in icons
        ],
        "categories": ["portfolio", "business", "productivity"],
        "launch_handler": {"client_mode": "navigate-existing"},
        "shortcuts": [
            {"name": section[name], "url": f"./#{name}", "icons": [{"src": f"{up}assets/icons/icon-192.png", "sizes": "192x192"}]}
            for name in ("work", "terminal", "contact")
        ],
        "screenshots": [
            {"src": f"{up}assets/screens/{lang}-{name}.webp", "sizes": sizes, "type": "image/webp", "form_factor": form, "label": labels[name[-1]]}
            for name, sizes, form in screens
        ],
    }, ensure_ascii=False, indent=2) + "\n"


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError(f"Expected once in index.html, found {page.count(old)}: {old}")
    return page.replace(old, new)


def translate_page(page, lang, words):
    page = rewrite(page, lambda text: words.get(text, text))
    page = replace_once(page, '<html lang="en">', f'<html lang="{lang}">')
    page = replace_once(page, f'rel="canonical" href="{SITE}"', f'rel="canonical" href="{SITE}{lang}/"')
    page = replace_once(page, f'property="og:url" content="{SITE}"', f'property="og:url" content="{SITE}{lang}/"')
    page = replace_once(page, 'content="en_US"', f'content="{LOCALES[lang]}"')
    page = replace_once(page, 'class="lang-btn active" href="./" aria-current="page"', 'class="lang-btn" href="./"')
    page = replace_once(page, f'class="lang-btn" href="./{lang}/"', f'class="lang-btn active" href="./{lang}/" aria-current="page"')
    page = replace_once(page, '<span class="lang-current">EN<', f'<span class="lang-current">{lang.upper()}<')
    # only the English page sends a visitor to the remembered language, so the script and its CSP hash go
    page, scripts = re.subn(r"[ \t]*<script>.*?</script>\r?\n", "", page, flags=re.S)
    page, hashes = re.subn(r" 'sha256-[^']+'", "", page)
    if (scripts, hashes) != (1, 1):
        raise ValueError("Expected one inline script and one CSP hash in index.html")
    page = re.sub(r'((?:src|href)=")\./', r"\1../", page)
    page = re.sub(r'srcset="[^"]+"', lambda match: match[0].replace("./", "../"), page)
    return replace_once(page, 'href="../manifest.webmanifest"', 'href="./manifest.webmanifest"')


def build(page):
    """Return ({path: content}, [problems]) for the translated pages."""
    folder = ROOT / "translations"
    unchanged = set(json.loads((folder / "unchanged.json").read_text(encoding="utf-8")))
    needed = set(texts(page))
    pages, problems = {ROOT / "manifest.webmanifest": manifest(page, "en")}, [f"unused text in unchanged.json: {text}" for text in sorted(unchanged - needed)]
    for lang in LOCALES:
        words = json.loads((folder / f"{lang}.json").read_text(encoding="utf-8"))
        problems += [f"no {lang} translation: {text}" for text in sorted(needed - unchanged - set(words))]
        problems += [f"unused text in {lang}.json: {text}" for text in sorted(set(words) - needed)]
        pages[ROOT / lang / "index.html"] = translate_page(page, lang, words)
        pages[ROOT / lang / "manifest.webmanifest"] = manifest(pages[ROOT / lang / "index.html"], lang)
    return pages, problems


def write(page):
    pages, problems = build(page)
    if not problems:
        for path, content in pages.items():
            path.parent.mkdir(exist_ok=True)
            path.write_bytes(content.encode("utf-8"))
    return problems


if __name__ == "__main__":
    found = write((ROOT / "index.html").read_bytes().decode("utf-8"))
    for problem in found:
        print(f"ERROR: {problem}")
    print("Failed" if found else "Pages are built")
    sys.exit(bool(found))

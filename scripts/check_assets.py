"""Check the page against docs/PORTFOLIO_CONTENT.md (TC-DK-06, TC-DK-08, TC-DK-09).

python3 scripts/check_assets.py          fail when a rule is broken
python3 scripts/check_assets.py --write  refresh the ?v= marks and the CSP hash, then build ru/, it/ and de/
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

import build_pages

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
MAX_HTML = 100_000
MAX_IMAGE = 200_000
LOCAL = re.compile(r'((?:src|href)="\./)(assets/(?:css|js)/[\w./-]+\.(?:css|js))(?:\?v=\w+)?(")')
INLINE = re.compile(r"<script>(.*?)</script>", re.S)
CSP_HASH = re.compile(r"'sha256-[A-Za-z0-9+/=]+'")


def mark(match):
    # normalised line endings: the mark must not depend on how git checks the file out
    data = (ROOT / match[2]).read_bytes().replace(b"\r\n", b"\n")
    return f"{match[1]}{match[2]}?v={hashlib.sha256(data).hexdigest()[:8]}{match[3]}"


def script_hash(code):
    # the browser hashes the text after turning CRLF into LF
    digest = hashlib.sha256(code.replace("\r\n", "\n").encode()).digest()
    return f"'sha256-{base64.b64encode(digest).decode()}'"


def main():
    html = INDEX.read_bytes().decode("utf-8")
    inline = INLINE.findall(html)
    if "--write" in sys.argv and len(inline) == 1:
        html = LOCAL.sub(mark, html)
        html = CSP_HASH.sub(lambda _: script_hash(inline[0]), html, count=1)
        INDEX.write_bytes(html.encode("utf-8"))
        build_pages.write(html)

    errors = []
    if len(html.encode()) > MAX_HTML:
        errors.append(f"index.html is larger than {MAX_HTML} bytes")
    if re.search(r"data:image/(?:png|jpe?g|webp)", html):
        errors.append("a picture is embedded in index.html; put it in assets/")
    if LOCAL.sub(mark, html) != html:
        errors.append("?v= marks are out of date; run scripts/check_assets.py --write")
    if len(inline) != 1 or CSP_HASH.findall(html) != [script_hash(inline[0])]:
        errors.append("the CSP hash does not match the only inline script")
    if re.search(r'\sstyle="|\son\w+="|<style', html):
        errors.append("inline styles and event attributes are blocked by the CSP")
    if re.search(r'<(?:script|link|img)[^>]+(?:src|href)="(?:https?:)?//(?!denis7kom\.github\.io/)', html):
        errors.append("a script, style or picture is loaded from another site")
    for path in re.findall(r'(?:src|href)="\./([^"?]+)', html):
        if not (ROOT / path).exists():
            errors.append(f"missing file: {path}")
    pages, problems = build_pages.build(html)
    errors += problems
    for path, content in pages.items():
        if not path.is_file() or path.read_bytes().decode("utf-8").split() != content.split():
            errors.append(f"{path.parent.name}/index.html is out of date; run scripts/check_assets.py --write")
    for picture in (ROOT / "assets").rglob("*"):
        if picture.suffix in {".webp", ".jpg", ".png"} and picture.stat().st_size > MAX_IMAGE:
            errors.append(f"picture is larger than {MAX_IMAGE} bytes: {picture.name}")
    for script in (ROOT / "assets/js").glob("*.js"):
        if re.search(r"\.(?:inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|\beval\(", script.read_text(encoding="utf-8")):
            errors.append(f"unsafe way to write HTML in {script.name}")

    for error in errors:
        print(f"ERROR: {error}")
    print("Failed" if errors else "Page files are correct")
    return bool(errors)


if __name__ == "__main__":
    sys.exit(main())

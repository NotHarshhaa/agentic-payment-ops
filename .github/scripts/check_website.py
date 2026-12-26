"""Checks the website in docs/. Fails on a missing file, a broken link or an image without a description."""

import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "docs"
SOURCE = "https://github.com/NotHarshhaa/agentic-payment-ops/blob/master/"


class Page(HTMLParser):
    def __init__(self, path: Path) -> None:
        super().__init__()
        self.path, self.ids, self.links, self.problems = path, [], [], []
        self._json: str | None = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"])
        for name in ("href", "src", "data-gif"):
            if values.get(name):
                self.links.append(values[name])
        if tag == "button" and values.get("data-name"):
            self.links += [f"images/demo-{values['data-name']}.{kind}" for kind in ("gif", "webp")]
        if tag == "img" and not values.get("alt") and not values.get("src", "").startswith("data:"):
            self.problems.append(f"no description for {values.get('src')}")
        if tag == "script" and values.get("type") == "application/json":
            self._json = ""

    def handle_data(self, data):
        if self._json is not None:
            self._json += data

    def handle_endtag(self, tag):
        if tag == "script" and self._json is not None:
            json.loads(self._json)
            self._json = None


def check(page: Page, pages: dict[Path, Page]) -> list[str]:
    problems = list(page.problems)
    problems += [f"two elements use the id {name}" for name in {name for name in page.ids if page.ids.count(name) > 1}]
    for link in page.links:
        parts = urlsplit(link)
        if link.startswith(SOURCE):
            file = ROOT / unquote(urlsplit(link.removeprefix(SOURCE)).path)
            if not file.is_file():
                problems.append(f"{link} is not in the repository")
        elif parts.scheme or parts.netloc:
            continue
        elif link.startswith("/"):
            problems.append(f"{link} would leave the site, which is published in a subfolder")
        else:
            target = (page.path.parent / unquote(parts.path)).resolve() if parts.path else page.path
            target = target / "index.html" if target.is_dir() else target
            if not target.is_file():
                problems.append(f"{link} does not exist")
            elif parts.fragment and target in pages and parts.fragment not in pages[target].ids:
                problems.append(f"{link} has no matching section")
    return problems


def main() -> int:
    pages = {path.resolve(): Page(path.resolve()) for path in sorted(SITE.glob("*.html"))}
    if not pages:
        print("There are no pages in docs/.")
        return 1
    failed = 0
    for path, page in pages.items():
        problems = check(page, pages)
        failed += len(problems)
        print(f"{path.name}: {len(page.links)} links, {'ok' if not problems else ''}")
        for problem in problems:
            print(f"  {problem}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())

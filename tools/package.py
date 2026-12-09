"""Build the standalone HTML5 web package for a Moodle File resource."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path)
destination = parser.parse_args().destination
entries = [root / name for name in ("index.html", "course.js", "course.css",
            "course-content.js", "story_html5.html")]
for directory in ("mobile", "html5", "story_content"):
    entries.extend(f for f in (root / directory).rglob("*")
                   if f.is_file() and f.suffix.lower() != ".swf")
with ZipFile(destination, "w", ZIP_DEFLATED, compresslevel=7) as archive:
    for entry in sorted(entries):
        archive.write(entry, entry.relative_to(root))

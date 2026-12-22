"""Only publish complete, recently issued camera indexes. The browser also checks expiry."""
from datetime import date
import json
from pathlib import Path
import sys

src, dest = map(Path, sys.argv[1:])
catalog = json.loads(src.read_text(encoding="utf-8"))
age = (date.today() - date.fromisoformat(catalog["updated"])).days
if not 0 <= age <= 2 or len(catalog["items"]) < 1000:
    raise ValueError("Stale or incomplete catalog")
catalog["checked"] = date.today().isoformat()
dest.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

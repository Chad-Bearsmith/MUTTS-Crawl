"""Build the standalone comparison from compare.py's aggregate CSV."""
import csv
import json
from pathlib import Path

folder = Path('.artifacts/review58')
with (folder / 'summary.csv').open(encoding='utf-8-sig') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == 58
document = Path(__file__).with_name('report.html').read_text()
(folder / 'review.html').write_text(document.replace('/* DATA */ []', json.dumps(rows)))

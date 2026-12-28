"""The sources the network data cites, read from data/evidence/sources/, where each is a file named by its id.

data/schemas/source.schema.json says what a source holds. Standard library only.
"""

import json
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[2] / "data" / "evidence" / "sources"


def load() -> dict[str, dict]:
    """Every source, by its id."""
    return {path.stem: json.loads(path.read_text()) for path in sorted(FOLDER.glob("*.json"))}

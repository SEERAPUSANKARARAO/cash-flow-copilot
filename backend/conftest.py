"""Put the backend dir on sys.path so tests can use the flat module imports
(`from forecast import ...`) exactly as the app does when run via `uv run main.py`.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

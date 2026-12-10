#!/usr/bin/env python3
"""Verify the promoted offline package with the full-site browser checker."""
import asyncio
import os
from pathlib import Path
os.environ.setdefault("CLONE_OUT", str(Path(__file__).resolve().parents[1] / "offline"))
from verify_full_site import main
if __name__ == "__main__":
    asyncio.run(main())

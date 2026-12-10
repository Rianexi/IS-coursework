"""Shared browser discovery and report location for UI checks."""
import os
from pathlib import Path
from shutil import which

REPORTS = Path(__file__).resolve().parents[2] / 'build/reports/ui'
REPORTS.mkdir(parents=True, exist_ok=True)


def chrome_path():
    configured = os.getenv('CHROME_PATH')
    if configured:
        return configured
    for location in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'):
        root = os.getenv(location)
        if root:
            path = Path(root) / 'Google/Chrome/Application/chrome.exe'
            if path.is_file():
                return str(path)
    for name in ('google-chrome', 'chromium', 'chromium-browser', 'chrome'):
        path = which(name)
        if path:
            return path
    raise RuntimeError('Chrome was not found. Set CHROME_PATH to its executable.')

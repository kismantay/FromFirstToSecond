"""Register the local host for one explicitly selected Chrome extension."""
import argparse
import json
from pathlib import Path
import re
import shlex
import sys

HOST = "org.fromfirsttosecond.translate"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extension-id", required=True)
    args = parser.parse_args()
    if not re.fullmatch("[a-p]{32}", args.extension_id):
        parser.error("Use the 32-character ID shown at chrome://extensions.")
    home = Path.home()
    if sys.platform == "darwin":
        directory = home / "Library/Application Support/Google/Chrome/NativeMessagingHosts"
    elif sys.platform.startswith("linux"):
        directory = home / ".config/google-chrome/NativeMessagingHosts"
    else:
        parser.error("This installer supports Chrome on macOS and Linux.")
    state = home / ".local/share/from-first-to-second"
    directory.mkdir(parents=True, exist_ok=True)
    state.mkdir(parents=True, exist_ok=True)
    script = Path(__file__).with_name("translate.py").absolute()
    launcher = state / "translate"
    launcher.write_text("#!/bin/sh\nexec " + shlex.quote(str(Path(sys.executable))) + " "
                        + shlex.quote(str(script)) + "\n", encoding="utf-8")
    launcher.chmod(0o700)
    manifest = {"name": HOST, "description": "Local Argos translation",
                "path": str(launcher), "type": "stdio",
                "allowed_origins": ["chrome-extension://" + args.extension_id + "/"]}
    (directory / (HOST + ".json")).write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("Registered the local translation helper for this Chrome extension.")


if __name__ == "__main__":
    main()

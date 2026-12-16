"""Install one or more previously downloaded Argos packs from disk."""
import argparse
from pathlib import Path
from argostranslate.package import install_from_path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("packs", nargs="+", type=Path)
args = parser.parse_args()
for path in args.packs:
    if not path.is_file() or path.suffix != ".argosmodel":
        parser.error("Each path must be a local .argosmodel file.")
for path in args.packs:
    install_from_path(path)
    print("Installed", path.name)

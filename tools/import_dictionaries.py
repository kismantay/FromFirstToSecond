"""Convert selected open dictionary dumps into local extension assets."""
import argparse
from datetime import date
import gzip
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from urllib.parse import quote

LANG = "{http://www.w3.org/XML/1998/namespace}lang"


def values(node, query):
    return list(dict.fromkeys((x.text or "").strip() for x in node.findall(query) if (x.text or "").strip()))


def xml_rows(path, tag):
    open_file = gzip.open if path.name.endswith(".gz") else open
    with open_file(path, "rb") as stream:
        for _, item in ET.iterparse(stream, events=("end",)):
            if item.tag == tag:
                yield item
                item.clear()


def english(path):
    for e in xml_rows(path, "entry"):
        forms = values(e, "k_ele/keb")
        reads = [r.findtext("reb") for r in e.findall("r_ele") if r.find("re_restr") is None and r.findtext("reb")]
        gloss = []
        for sense in e.findall("sense"):
            if sense.find("stagk") is not None or sense.find("stagr") is not None:
                continue
            gloss.extend(g.text.strip() for g in sense.findall("gloss")
                         if g.text and g.get(LANG, "eng") == "eng")
        if gloss and reads:
            yield {"id": "jmdict-" + (e.findtext("ent_seq") or reads[0]),
                   "forms": forms or reads, "readings": reads,
                   "en": list(dict.fromkeys(gloss)), "ru": [], "source": "JMdict (EDRDG), CC BY-SA 4.0"}


def russian(path, readings):
    open_file = gzip.open if path.name.endswith(".gz") else open
    with open_file(path, "rt", encoding="utf-8") as stream:
        for row in stream:
            if not row.strip():
                continue
            item = json.loads(row)
            word = item.get("word")
            if item.get("lang_code") != "ja" or not word:
                continue
            gloss = [g for sense in item.get("senses", []) for g in sense.get("glosses", [])
                     if isinstance(g, str) and g.strip()]
            if gloss:
                yield {"id": "ruwiktionary-" + word, "forms": [word], "readings": readings.get(word, []),
                       "en": [], "ru": list(dict.fromkeys(gloss)),
                       "source": "Russian Wiktionary (via Kaikki), CC BY-SA 4.0",
                       "sourceUrl": "https://ru.wiktionary.org/wiki/" + quote(word, safe="")}


def kanji(path):
    for e in xml_rows(path, "character"):
        literal = e.findtext("literal")
        if not literal:
            continue
        g = e.find("reading_meaning/rmgroup")
        if g is None:
            continue
        typed = lambda kind: [x.text for x in g.findall("reading") if x.text and x.get("r_type") == kind]
        strokes = e.findtext("misc/stroke_count")
        yield literal, {"on": typed("ja_on"), "kun": typed("ja_kun"),
                        "en": [x.text for x in g.findall("meaning") if x.text and x.get("m_lang", "en") == "en"],
                        "strokes": int(strokes) if strokes and strokes.isdigit() else None}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--jmdict", type=Path)
    p.add_argument("--kanjidic", type=Path)
    p.add_argument("--russian-wiki", type=Path)
    p.add_argument("--out", type=Path, default=Path("extension/data"))
    args = p.parse_args()
    if not (args.jmdict or args.kanjidic or args.russian_wiki):
        p.error("Provide one or more locally saved dictionaries.")
    args.out.mkdir(parents=True, exist_ok=True)
    words = list(english(args.jmdict)) if args.jmdict else []
    if args.russian_wiki:
        readings = {}
        for entry in words:
            for form in entry['forms']:
                readings[form] = list(dict.fromkeys(readings.get(form, []) + entry['readings']))
        words.extend(russian(args.russian_wiki, readings))
    if args.jmdict or args.russian_wiki:
        (args.out / "imported-words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    if args.kanjidic:
        (args.out / "imported-kanji.json").write_text(json.dumps(dict(kanji(args.kanjidic)), ensure_ascii=False), encoding="utf-8")
    attribution_path = args.out / "imported-attribution.json"
    previous = json.loads(attribution_path.read_text(encoding="utf-8")) if attribution_path.exists() else {}
    attribution = {
        "JMdict": (args.jmdict, "https://www.edrdg.org/edrdg/licence.html"),
        "KANJIDIC2": (args.kanjidic, "https://www.edrdg.org/edrdg/licence.html"),
        "Russian Wiktionary via Kaikki": (args.russian_wiki, "https://kaikki.org/ruwiktionary/"),
    }
    if args.jmdict or args.russian_wiki:
        for k in ["JMdict", "Russian Wiktionary via Kaikki"]:
            previous.pop(k, None)
    previous.update({name: {"input": p.name, "attribution": url, "converted": str(date.today()),
                            "license": "https://creativecommons.org/licenses/by-sa/4.0/"}
                    for name, (p, url) in attribution.items() if p})
    attribution_path.write_text(json.dumps(previous, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Imported", len(words), "word entries.")


if __name__ == "__main__":
    main()

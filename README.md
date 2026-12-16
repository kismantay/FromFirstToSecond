# From First to Second

An open-source Japanese reading companion for Chrome. Look up Japanese words, readings and kanji; search English or Russian words in the other direction. Phrase translation can run entirely on your computer through an optional local Argos Translate helper.

## Install from GitHub

```sh
git clone https://github.com/kismantay/FromFirstToSecond.git
cd FromFirstToSecond
```

1. Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the `extension` folder.
2. Select text on a regular web page and open the extension, or paste text into its search box. To look up Japanese directly on a page, click **Enable Alt-click on this page**, then Alt-click (Option-click on Mac) Japanese text. Activation is per page and ends when you reload or navigate.

The included starter set works without internet or accounts. It includes original English and Russian glosses and examples, including a separately marked colloquial set with contractions, Kansai speech and sound effects. It is not a comprehensive dictionary. Pronunciation playback uses an installed local Japanese system voice. Selectable manga text works like other text; pictures and scanned pages require OCR, which is not included. The extension currently supports Japanese, English and Russian. Kazakh and microphone dictation are not implemented.

## Add the full offline dictionaries

Download the dictionary files once, then import them locally. The extension does not download data itself. You can transfer the files from another device for an offline setup.

- [EDRDG JMdict and KANJIDIC2 downloads](https://www.edrdg.org/pub/Nihongo/): use `JMdict_e.gz` and `kanjidic2.xml.gz`.
- [Japanese entries from Russian Wiktionary via Kaikki](https://kaikki.org/ruwiktionary/): you can also use its raw JSONL dump. Only Japanese entries are imported.

```sh
mkdir -p sources
curl -fL --retry 2 https://www.edrdg.org/pub/Nihongo/JMdict_e.gz -o sources/JMdict_e.gz
curl -fL --retry 2 https://www.edrdg.org/pub/Nihongo/kanjidic2.xml.gz -o sources/kanjidic2.xml.gz
curl -fL --retry 2 'https://kaikki.org/ruwiktionary/%D0%AF%D0%BF%D0%BE%D0%BD%D1%81%D0%BA%D0%B8%D0%B9/kaikki.org-dictionary-%D0%AF%D0%BF%D0%BE%D0%BD%D1%81%D0%BA%D0%B8%D0%B9.jsonl' -o sources/russian-ja.jsonl
python3 tools/import_dictionaries.py --jmdict sources/JMdict_e.gz \
  --kanjidic sources/kanjidic2.xml.gz --russian-wiki sources/russian-ja.jsonl
```

Reload the extension after importing. Exact English and Russian headwords or glosses are searchable in reverse. Japanese in-page lookup matches a dictionary word starting at the clicked character. Full Japanese morphological analysis is not included. A Russian result is preferred for the same match when Russian is selected; any English-only fallback is labelled. The colloquial examples are original. The [Japan Foundation’s Japanese in Anime & Manga](https://anime-manga.jp/en/about_anime-manga/) is a useful reading reference, not bundled content. Keep one word or expression per lookup. The machine translator may lose slang, dialect and tone; use the context notes as a second check.

## Translate phrases offline (optional)

On macOS or Linux, install [Argos Translate](https://github.com/argosopentech/argos-translate) once and download `ja → en`, `en → ja`, `ru → en` and `en → ru` packs from the [official Argos package index](https://github.com/argosopentech/argospm-index/blob/main/index.json). For an air-gapped machine, transfer the packs and a compatible Python wheelhouse from another machine. Check each model’s terms before redistributing it.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install argostranslate
.venv/bin/python native/install_models.py ~/Downloads/*.argosmodel
.venv/bin/python native/install_host.py --extension-id YOUR_EXTENSION_ID
```

Use the 32-character extension ID from `chrome://extensions`. Keep this checkout and virtual environment where they are after registration. Open the extension and choose **Translate phrase**. The browser gives the text to a local process, not to a web service. There is no Chrome translation API, account or API key. Russian–Japanese can translate via English and the interface marks this route. Only language directions with the needed models work. Model setup is optional; it is not needed for the dictionary.

## Checks and attribution

```sh
node --test tests/dictionary.test.mjs
python3 -m unittest discover -s tests
```

- Original source code and the hand-written starter set are MIT licensed. The extension is inspired by the interaction in [10ten Japanese Reader](https://github.com/birchill/10ten-ja-reader); it does not copy its implementation.
- External data is separate. Generated assets from JMdict's Japanese/English data and KANJIDIC2 retain the [EDRDG CC BY-SA 4.0 terms](https://www.edrdg.org/edrdg/licence.html), including attribution and keeping datasets current. The importer does not use JMdict's separately licensed third-party non-English glosses or KANJIDIC2 lookup codes.
- Imported Russian Wiktionary text remains CC BY-SA 4.0, attributed to [Wiktionary contributors](https://ru.wiktionary.org/wiki/Викисловарь:Описание) via [Kaikki / Wiktextract](https://kaikki.org/ruwiktionary/). To locate the source page and history, use the source word at `https://ru.wiktionary.org/wiki/<word>`. If redistributing generated files, keep their source attribution, date of extraction and license separate from the code. The generated data is not committed to this repository.

import io
from types import SimpleNamespace
import unittest
from native.translate import (read_message, write_message, validate, translate_request)


class PackageTranslation:
    def __init__(self, target):
        self.to_lang = SimpleNamespace(code=target)

    def translate(self, text):
        return text + "[" + self.to_lang.code + "]"


class CachedTranslation:
    def __init__(self, model):
        self.underlying = model
        self.to_lang = model.to_lang

    def translate(self, text):
        return self.underlying.translate(text)


def lang(code, *targets):
    return SimpleNamespace(code=code, translations_from=[
        CachedTranslation(PackageTranslation(t)) for t in targets])


class NativeChecks(unittest.TestCase):
    def test_native_protocol_roundtrip(self):
        stream = io.BytesIO()
        m = {"text": "日本語", "source": "ja", "target": "en"}
        write_message(stream, m)
        stream.seek(0)
        self.assertEqual(read_message(stream), m)

    def test_payload_validation(self):
        for bad in ({}, {"text": "x", "source": "en", "target": "ru"},
                    {"text": "x", "source": [], "target": "ja"}):
            with self.assertRaises(ValueError):
                validate(bad)

    def test_direct_model(self):
        r = translate_request({"text": "one", "source": "en", "target": "ja"}, [lang("en", "ja")])
        self.assertEqual(r, {"ok": True, "translation": "one[ja]", "via": None})

    def test_english_pivot_is_explicit(self):
        r = translate_request({"text": "猫", "source": "ja", "target": "ru"},
                              [lang("ja", "en"), lang("en", "ru")])
        self.assertEqual(r, {"ok": True, "translation": "猫[en][ru]", "via": "en"})

    def test_missing_model(self):
        r = translate_request({"text": "one", "source": "en", "target": "ja"}, [])
        self.assertFalse(r["ok"])


if __name__ == "__main__":
    unittest.main()

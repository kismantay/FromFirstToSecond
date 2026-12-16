"""One-request native messaging host. Model inference is local."""
import contextlib
import json
import struct
import sys

MAX_MESSAGE = 24_000
MAX_CHARS = 1500
LANGUAGES = {"ja", "en", "ru"}


def read_message(stream):
    header = stream.read(4)
    if not header:
        return None
    if len(header) != 4:
        raise ValueError("Invalid message header.")
    size = struct.unpack("=I", header)[0]
    if not 2 <= size <= MAX_MESSAGE:
        raise ValueError("Invalid message size.")
    body = stream.read(size)
    if len(body) != size:
        raise ValueError("Incomplete message.")
    return json.loads(body.decode("utf-8"))


def write_message(stream, message):
    data = json.dumps(message, ensure_ascii=False).encode("utf-8")
    stream.write(struct.pack("=I", len(data)))
    stream.write(data)
    stream.flush()


def validate(message):
    if not isinstance(message, dict):
        raise ValueError("Invalid translation request.")
    text, source, target = (message.get(k) for k in ("text", "source", "target"))
    if (not isinstance(text, str) or not text.strip() or len(text) > MAX_CHARS
            or not isinstance(source, str) or not isinstance(target, str)
            or source not in LANGUAGES or target not in LANGUAGES
            or source == target or "ja" not in (source, target)):
        raise ValueError("Enter 1–1500 characters and select a Japanese language pair.")
    return text.strip(), source, target


def translate_request(message, languages):
    text, source, target = validate(message)
    by_code = {lang.code: lang for lang in languages}

    def direct(a, b):
        lang = by_code.get(a)
        if lang is None:
            return None
        # Argos enumerates direct installed models here and may add composite routes.
        # Select a direct installed package independently of any composite route.
        return next((t for t in lang.translations_from
                     if t.to_lang.code == b and type(getattr(t, "underlying", t)).__name__ == "PackageTranslation"), None)

    model = direct(source, target)
    if model:
        return {"ok": True, "translation": model.translate(text), "via": None}
    first, second = direct(source, "en"), direct("en", target)
    if "en" not in (source, target) and first and second:
        return {"ok": True, "translation": second.translate(first.translate(text)), "via": "en"}
    return {"ok": False, "error": "No local model is installed for this direction."}


def main():
    output = sys.stdout.buffer
    try:
        message = read_message(sys.stdin.buffer)
        if message is None:
            return
        validate(message)
        def offline(event, _args):
            if event in {"socket.connect", "socket.getaddrinfo", "socket.gethostbyname"}:
                raise RuntimeError("Network is disabled in the translator.")
        sys.addaudithook(offline)
        with contextlib.redirect_stdout(sys.stderr):
            from argostranslate import settings
            settings.model_provider = settings.ModelProvider.OPENNMT
            settings.chunk_type = settings.ChunkType.NONE
            from argostranslate.translate import get_installed_languages
            answer = translate_request(message, get_installed_languages())
    except (ValueError, UnicodeError) as error:
        answer = {"ok": False, "error": str(error)}
    except ImportError:
        answer = {"ok": False, "error": "The local Argos Translate helper is not installed."}
    except Exception:
        answer = {"ok": False, "error": "The local engine could not translate. Check the installed models."}
    write_message(output, answer)


if __name__ == "__main__":
    main()

import base64
import hashlib
import json
import re
from pathlib import Path

APP_FOLDER = Path(__file__).resolve().parent.parent / "app"
SKIP_FOLDERS = {"tests", "letters"}
SKIP_FILES = {"offline-files.json", "serviceWorker.js"}
WORKER = APP_FOLDER / "serviceWorker.js"


def offline_files():
    for path in sorted(APP_FOLDER.rglob("*")):
        relative = path.relative_to(APP_FOLDER)
        if path.is_file() and relative.parts[0] not in SKIP_FOLDERS and relative.name not in SKIP_FILES:
            yield relative.as_posix()


def version_of(files):
    digest = hashlib.sha256()
    for name in files:
        digest.update(name.encode())
        digest.update((APP_FOLDER / name).read_bytes().replace(b"\r\n", b"\n"))
    return digest.hexdigest()[:12]


def fingerprint(name):
    digest = hashlib.sha256((APP_FOLDER / name).read_bytes()).digest()
    return f"sha256-{base64.b64encode(digest).decode()}"


if __name__ == "__main__":
    files = list(offline_files())
    listed = [{"file": "./", "integrity": fingerprint("index.html")}]
    listed += [{"file": f"./{name}", "integrity": fingerprint(name)} for name in files]
    (APP_FOLDER / "offline-files.json").write_text(json.dumps(listed, indent=1), encoding="utf-8", newline="\n")
    version = version_of(files)
    worker = re.sub(r"const VERSION = '[^']*'", f"const VERSION = '{version}'", WORKER.read_text(encoding="utf-8"))
    WORKER.write_text(worker, encoding="utf-8", newline="\n")
    print(f"{len(files) + 1} files listed, version {version}")

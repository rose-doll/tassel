import json
import re
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
OUT = TOOLS.parent / "app" / "transitions" / "collection.json"
OPEN_LICENCES = {"MIT", "BSD 2 Clause", "BSD 3 Clause"}
SETTING = re.compile(r"^\s*uniform\s+(?:\w+p\s+)?(\w+)\s+(\w+)\s*(?:;\s*//\s*=\s*(.+?)|/\*\s*=\s*(.+?)\s*\*/\s*;.*)\s*$", re.M)
BRITISH = [("Color", "Colour"), ("color", "colour"), ("Gray", "Grey")]


def heading(source, name):
    found = re.search(rf"^\s*(?://|\*|/\*)?\s*{name}\s*:\s*(.+)$", source, re.M | re.I)
    return found[1].strip() if found else ""


def author_of(source):
    name = re.sub(r"\s*<[^>]*@[^>]*>", "", heading(source, "Author"))
    name = re.sub(r"(\S+)@\S+\.\w+", r"\1", name)
    return re.sub(r",?\s*github\s*@\S+", "", name).strip()


def fixed_setting(match):
    kind, name, value = match[1], match[2], (match[3] or match[4]).rstrip("; ")
    if kind == "float" and re.fullmatch(r"-?\d+", value):
        value += ".0"
    return f"const {kind} {name} = {value};"


def code_of(source):
    code = SETTING.sub(fixed_setting, source)
    code = re.sub(r"/\*.*?\*/", "", code, flags=re.S)
    code = re.sub(r"//[^\n]*", "", code)
    return "\n".join(line.strip() for line in code.splitlines() if line.strip())


def label_of(name, labels):
    if name in labels:
        return labels[name]
    for american, british in BRITISH:
        name = name.replace(american, british)
    words = re.findall(r"[A-Z][a-z]*|\d+", name)
    return " ".join([words[0], *(word.lower() for word in words[1:])])


def group_of(name, tags, groups):
    named = next((group["id"] for group in groups if name in group.get("names", [])), None)
    return named or next((group["id"] for group in groups if tags & set(group.get("tags", []))), groups[-1]["id"])


def packed(choices):
    order = {name: place for place, name in enumerate(choices["popular"])}
    paths = sorted((TOOLS / "transitions").glob("*.glsl"), key=lambda path: (order.get(path.stem, len(order)), path.stem.lower()))
    for path in paths:
        name = path.stem
        if name in choices["leaveOut"]:
            continue
        source = path.read_text(encoding="utf-8")
        licence = heading(source, "License")
        if licence not in OPEN_LICENCES:
            raise SystemExit(f"{name} has an unexpected licence: {licence!r}")
        tags = {tag.strip().lower() for tag in heading(source, "Tags").split(",") if tag.strip()}
        entry = {"id": name, "label": label_of(name, choices["labels"]), "group": group_of(name, tags, choices["groups"]),
                 "words": " ".join([name, *sorted(tags), choices["words"].get(name, "")]).strip(), "author": author_of(source), "licence": licence, "code": code_of(source)}
        if name in choices.get("flashing", []):
            entry["flashing"] = True
        if name in choices.get("heavy", []):
            entry["heavy"] = True
        yield entry


if __name__ == "__main__":
    choices = json.loads((TOOLS / "transition_choices.json").read_text(encoding="utf-8"))
    transitions = list(packed(choices))
    names = {path.stem for path in (TOOLS / "transitions").glob("*.glsl")}
    unknown = [name for key in ("popular", "labels", "words", "flashing", "leaveOut") for name in choices.get(key, []) if name not in names]
    labels = [entry["label"].lower() for entry in transitions]
    groups = [{"id": group["id"], "label": group["label"]} for group in choices["groups"]]
    OUT.write_text(json.dumps({"groups": groups, "transitions": transitions}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(f"{len(transitions)} transitions, {OUT.stat().st_size // 1024} KB; unknown {unknown}; same name {sorted({label for label in labels if labels.count(label) > 1})}")
    print({group["id"]: sum(entry["group"] == group["id"] for entry in transitions) for group in groups})

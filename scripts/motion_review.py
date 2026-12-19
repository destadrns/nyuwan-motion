"""Offline editorial review. Mark relationships for the editor, never infer facts."""
import argparse
import json
import re
from pathlib import Path

from v2_captions import norm
from story_plan import SENSITIVE

# Ordered anchors. Require both sides, not a standalone noun.
CUES = {
    "sequence": (r"pertama|awalnya|mulai|first", r"kedua|ketiga|keempat|kemudian|selanjutnya|lalu|akhirnya|terakhir|next|finally"),
    "contrast": (r"dulu|tadinya|sebelumnya|jarang|before", r"sekarang|setelah|kini|balik|now"),
    "cause": (r"karena|garagara|akibat|because|sebab", r"makanya|akhirnya|jadinya|sehingga|jadi|akibatnya"),
    "branch": (r"pilih|antara|pilihan|apakah|mending|either", r"atau|ataukah|or"),
    "quantity": (r"dari|naik|turun|sekitar", r"persen|juta|ribu|miliar|kali|tahun|%|[0-9]+%"),
    "route": (r"berangkat|pergi|terbang|pindah", r"lewat|menuju|sampai|tiba"),
    "correction": (r"katanya|dikira|kira|kirain|katamu", r"sebenarnya|ternyata|bukan|nggak|enggak"),
    "roles": (r"partner|tim|tugas|peran", r"bidang|bagian|tanggung|ngurus|teknis|tugas"),
}
STYLES = {
    "sequence": ["ink-trail", "match-cut", "stop-motion"],
    "contrast": ["wipe", "double-exposure", "parallel-action"],
    "cause": ["relay", "mechanical-chain", "cross-section"],
    "branch": ["fork", "parallel-endings", "decision-map"],
    "quantity": ["unit-count", "scale-shift", "data-trace"],
    "route": ["map-route", "moving-landscape", "parallax"],
    "correction": ["kinetic-type", "focus-pull", "reverse-reveal"],
    "roles": ["choreography", "exploded-view", "handoff"],
}


CRAFT = {
    "sequence": "Biến đổi cùng một vật qua từng bước. Giữ dấu vết bước trước.",
    "contrast": "Giữ cùng góc nhìn, thay đúng thuộc tính được so sánh.",
    "cause": "Cho thấy tác nhân, điểm tiếp xúc rồi hệ quả có độ trễ.",
    "branch": "Chỉ mở từng hướng khi được nhắc. Đừng tự gán lựa chọn thắng.",
    "quantity": "Dùng đơn vị có thật, giữ mốc so sánh và tỉ lệ nhất quán.",
    "route": "Giữ mốc không gian, bám điểm xuất phát và đích có trong lời kể.",
    "correction": "Giữ điều bất ngờ tới từ khóa sửa lại. Trả hình cho phản ứng.",
    "roles": "Cho thấy thứ được bàn giao, ai giữ nó trước và sau.",
}


def opportunities(words, rows, scenes, used):
    tokens = ([(w["startSec"], w["word"]) for w in words] if words else
              [(t, w) for row in rows for t, w in zip(row["times"], row["text"].split())])
    text = " ".join(w.casefold() for _, w in tokens)
    keys = [norm(w) for _, w in tokens]
    found = []
    for relation, (first, last) in CUES.items():
        start = None
        for j, (t, _) in enumerate(tokens):
            key = keys[j]
            prev = keys[j-1] if j else ""
            if key == "balik" and prev == "di":
                continue
            if relation == "sequence" and key in {"pertama", "kedua", "ketiga", "keempat"}:
                noun = keys[j-2] if prev == "yang" and j >= 2 else prev
                if noun in {"anak", "anakku", "anaknya", "tahun", "kali", "hari"}:
                    continue
            if relation == "cause" and key == "jadi" and start is not None and t - tokens[start][0] > 15:
                continue
            if start is not None and re.fullmatch(last, key) and .35 <= t - tokens[start][0] <= 35:
                a = tokens[start][0]
                options = STYLES[relation]
                found.append(dict(
                    relation=relation, anchors=[round(a, 3), round(t, 3)],
                    direction=CRAFT[relation],
                    context=" ".join(w for _, w in tokens[max(0, start-3):j+6]),
                    styles=sorted(options, key=lambda s: s in used),
                    overlaps=[e["effect"] for e in scenes if e["start"] <= t and e["end"] > a],
                ))
                start = j if relation == "sequence" and key not in {"akhirnya", "terakhir", "finally"} else None
            elif re.fullmatch(first, key):
                start = j
    return dict(sensitive=bool(SENSITIVE.search(text)), hasDialogue=bool(tokens),
                candidates=sorted(found, key=lambda c: c["anchors"]))


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def review(plan, used=None):
    used = set() if used is None else used
    clips = []
    for clip in load(plan)["clips"]:
        def field(key):
            value = clip.get(key, [])
            if isinstance(value, str):
                value = load(plan.parent / value)
                if key == "words":
                    value = value["words"]
            return value

        scenes = clip.get("scenes", [])
        styles = [e.get("style") or e["effect"] for e in scenes]
        info = opportunities(field("words"), field("captions"), scenes, used)
        clips.append(dict(name=clip["name"], styles=styles,
                          repeated=sorted(used.intersection(styles)),
                          faceOnly=clip.get("scenes", clip.get("visuals")) == [],
                          **info))
        used.update(styles)
    return clips


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path, nargs="+")
    args = parser.parse_args()
    used = set()
    print(json.dumps([row for path in args.plans for row in review(path, used)], indent=2, ensure_ascii=False))

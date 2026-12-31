"""Mood, delivery, reacting props, moving sets and style memory for kinetic motion.

Props and sets share one shader, so they keep one light and one material. A prop
arrives in its first state and changes when the punch is spoken.

python scripts/stagecraft.py sheet.jpg        contact sheet of every prop state and set
"""

import json
import re
import subprocess as sp
import sys
from datetime import date
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np

from v2_captions import norm

ROOT = Path(__file__).resolve().parents[1]
MEMORY = ROOT / "projects/motion-memory.json"
PROPS = ("wallet", "coins", "clock", "cup", "phone", "glove", "trophy", "heart", "car", "house", "bowl", "battery", "bike", "globe")
SETS = ("ring", "road", "rain", "stage", "desk")
LOOKS = ("page", "poster", "edge")

# prop -> state -> level before the punch, level after it, recorded sound, spoken words
STATES = {
    "wallet": dict(empty=(1, 0, "paper_flip", "rugi boncos tekor bangkrut bokek"), full=(0, 1, "paper_flip", "gajian cuan untung")),
    "coins": dict(gain=(0, 1, "coin_clink", "nabung tabungan investasi modal"), lose=(1, 0, "coin_clink", "utang hutang cicilan")),
    "clock": dict(late=(0, 1, "clock_tick", "telat terlambat kesiangan deadline")),
    "cup": {"break": (0, 1, "glass_shatter", "pecah hancur berantakan retak")},
    "phone": dict(chat=(0, 1, "notif_double", "chat wa whatsapp dm notif notifikasi")),
    "glove": dict(hit=(0, 1, "thud", "pukul mukul tinju dipukul nonjok berantem ko")),
    "trophy": dict(win=(0, 1, "chime", "juara menang piala"), lose=(1, 2, "thud", "kalah")),
    "heart": {"love": (0, 0, "heartbeat", "cinta sayang jatuh-cinta"), "break": (0, 1, "glass_tap", "putus diputusin selingkuh cerai")},
    "car": dict(go=(0, 1, "whoosh", "mobil nyetir macet")),
    "house": dict(home=(0, 1, "click", "rumah pulang")),
    "bowl": dict(eat=(1, 0, "woodblock", "makan lapar laper kenyang")),
    "battery": dict(drain=(1, 0.12, "crt_static", "capek capai lelah burnout ngantuk"), charge=(0.12, 1, "chime", "semangat")),
    # Nobody means a sofa saddle by the word alone, so only a plan calls it.
    "bike": dict(sofa=(0, 1, "boing", "")),
    "globe": dict(eaten=(0, 1, "woodblock", "")),
}
PLACES = {
    "ring": "tinju ring petinju ronde lawan bertanding mma",
    "road": "jalan perjalanan mobil motor nyetir malam merantau",
    "rain": "hujan sedih nangis menangis kangen kesepian",
    "stage": "panggung konser penonton manggung tampil audiens stand-up",
    "desk": "kerja kantor deadline lembur bos skripsi tugas kuliah",
}
# enter: duration factor. dim: brightness the blurred shot aims for. tap: recorded sound on the punch
MOODS = {
    "neutral": dict(enter=1.0, dim=44, tap=None, words=""),
    "playful": dict(enter=0.85, dim=54, tap="woodblock",
                    words="lucu kocak ngakak ketawa ketawain bercanda becanda haha wkwk receh konyol iseng jail"),
    "calm": dict(enter=1.9, dim=40, tap=None,
                 words="sedih nangis menangis kangen ibu doa berdoa syukur bersyukur maaf ikhlas sabar tenang kehilangan rindu"),
    "tense": dict(enter=0.6, dim=30, tap="sub_boom",
                  words="takut bahaya marah musuh ancam diancam polisi utang hutang bangkrut kasus nipu ditipu bohong khianat"),
    "hype": dict(enter=0.7, dim=48, tap="thud",
                 words="juara menang berani sukses semangat gas mulai bangkit target kejar"),
}
DENIED = set("nggak ngga enggak gak ga tidak tak jangan belum bukan no not never".split())


def vocabulary(rows):
    return [norm(w) for r in rows for w in r["text"].split() if norm(w)]


def said(words, stems):
    """Spoken and not denied: 'nggak rugi' must not empty the wallet."""
    stems = {norm(s) for s in stems.split()}
    return [i for i, w in enumerate(words) if w in stems and not DENIED & set(words[max(0, i - 2) : i])]


def mood(rows):
    """Need two separate hints and a clear lead. Otherwise stay neutral."""
    words = vocabulary(rows)
    score = sorted(((len(said(words, m["words"])), name) for name, m in MOODS.items() if m["words"]), reverse=True)
    return score[0][1] if score[0][0] >= 2 and score[0][0] > score[1][0] else "neutral"


def prop_for(punch, words):
    """Only the punch may call a prop. Other nouns in the sentence stay with the voice."""
    keys = [norm(w) for w in punch.split()]
    for name, states in STATES.items():
        for state, (*_, stems) in states.items():
            if set(keys) & {words[i] for i in said(words, stems)}:
                return dict(kind=name, state=state)
    return None


def place_for(rows):
    """A set needs the topic to come back at least three times in the whole clip."""
    words = vocabulary(rows)
    score = sorted(((len(said(words, stems)), name) for name, stems in PLACES.items()), reverse=True)
    return score[0][1] if score[0][0] >= 3 and score[0][0] > score[1][0] else None


def check_prop(spec):
    if (not isinstance(spec, dict) or spec.get("kind") not in STATES
            or spec.get("state") not in STATES[spec["kind"]] or set(spec) - {"kind", "state"}):
        raise ValueError("Choose object kind and state: " + "; ".join(f"{k} {'/'.join(v)}" for k, v in STATES.items()))


def levels(spec):
    return STATES[spec["kind"]][spec["state"]][:2]


# ---- delivery -------------------------------------------------------------

def audio(path, rate=16000):
    raw = sp.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"],
                 capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4")


def delivery(sound, rows, rate=16000):
    """How hard each word is said, from -1 whisper to 1 shout, against the words around it."""
    onsets = [t for r in rows for t in r["times"]]
    stops = [e for r in rows for e in [*r["times"][1:], r["end"]]]
    level = []
    for a, b in zip(onsets, stops):
        part = sound[int(a * rate) : int(min(b, a + 0.6) * rate)]
        level.append(20 * np.log10(max(1e-4, float(np.sqrt(np.mean(part**2))) if len(part) else 0)))
    level = np.array(level)
    # A local reference keeps a quiet microphone from turning a whole speaker into a whisper.
    return {round(t, 3): round(float(np.clip((level[i] - np.median(level[max(0, i - 12) : i + 13])) / 9, -1, 1)), 2)
            for i, t in enumerate(onsets)}


# ---- drawing --------------------------------------------------------------

@lru_cache(4)
def setup(width, height):
    from v2_motion import gl_context

    ctx = gl_context()
    program = ctx.program(
        vertex_shader="#version 330\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}",
        fragment_shader=Path(__file__).with_name("stagecraft.frag").read_text(encoding="utf-8"))
    return program, ctx.vertex_array(program, []), ctx.simple_framebuffer((width, height), components=4)


def shoot(width, height, layer, kind, k, t, color):
    program, vao, buffer = setup(width, height)
    buffer.use()
    # The compiler may drop a uniform that a branch never reads.
    accent = tuple((v / 255) ** 2.05 for v in bytes.fromhex(color[1:]))
    for name, value in dict(kind=kind, k=k, t=t, accent=accent, res=(width, height), layer=layer).items():
        if name in program:
            program[name] = value
    vao.render(vertices=3)
    image = np.frombuffer(buffer.read(components=4), "uint8").reshape(height, width, 4)[::-1]
    return cv.cvtColor(image, cv.COLOR_RGBA2BGRA)


def prop(name, k, t, color, size=(860, 620)):
    """Premultiplied BGR and alpha as floats, ready for kinetic.ink."""
    image = shoot(*size, 0, PROPS.index(name), k, t, color).astype("f")
    return image[:, :, :3], image[:, :, 3] / 255


def place(name, t, color):
    small = shoot(540, 960, 1, SETS.index(name), 0.0, t, color)[:, :, :3]
    return cv.resize(small, (1080, 1920), interpolation=cv.INTER_CUBIC)


# ---- memory ---------------------------------------------------------------

def recent(limit=6, path=None):
    path = Path(path or MEMORY)
    return json.loads(path.read_text(encoding="utf-8"))[-limit:] if path.is_file() else []


def fresh(options, key, past):
    """Least recently used option first, so the next clip does not wear the last one's clothes."""
    seen = [key_value for row in past for key_value in (row.get(key) if isinstance(row.get(key), list) else [row.get(key)])]
    return min(options, key=lambda o: max((i + 1 for i, v in enumerate(seen) if v == o), default=0))


def style(name, brief):
    beats = [b for b in brief.get("beats", []) if b["kind"] == "kinetic"]
    return dict(clip=name, date=date.today().isoformat(), look=brief.get("look", "page"), mood=brief.get("mood", "neutral"),
                accent=brief.get("accent"), stages=[b["stage"] for b in beats],
                objects=[b["object"]["kind"] for b in beats if "object" in b],
                sets=[b["backdrop"][6:] for b in beats if str(b.get("backdrop", "")).startswith("scene:")])


def remember(name, brief, path=None):
    """Keep one row per clip. A new version replaces its old row."""
    row = style(name, brief)
    if not row["stages"]:
        return
    path = Path(path or MEMORY)
    rows = [r for r in recent(200, path) if r["clip"] != name] + [row]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")


def familiar(name, brief, past):
    """Name what this clip shares with the ones just before it."""
    me, notes = style(name, brief), []
    cards = [b["start"] for b in brief.get("beats", []) if b.get("stage") == "card"]
    if len(cards) > 1:
        notes.append(f"The face shrinks into a window {len(cards)} times (at {', '.join(f'{t:g}s' for t in cards)}). "
                     "Keep the strongest one and stage the others differently.")
    if not me["stages"]:
        return notes
    for row in [r for r in past if r["clip"] != name][-3:]:
        same = [k for k in ("look", "mood", "accent", "stages") if me[k] == row.get(k)]
        same += sorted(set(me["objects"]) & set(row.get("objects", []))) + sorted(set(me["sets"]) & set(row.get("sets", [])))
        if len(same) >= 3:
            notes.append(f"Looks like {row['clip']}: same {', '.join(same)}. Change one if the story allows it.")
    return notes


def sheet(path, color="#e8553d"):
    tiles = []
    for name, states in STATES.items():
        for state in states:
            a, b = levels(dict(kind=name, state=state))
            for k in (a, a + (b - a) * 0.5, b):
                pre, alpha = prop(name, k, 0.35, color)
                page = np.full((620, 860, 3), (46, 40, 38), "f") * (1 - alpha[:, :, None]) + pre
                page = cv.resize(np.clip(page, 0, 255).astype("uint8"), (287, 207), interpolation=cv.INTER_AREA)
                cv.putText(page, f"{name} {state} {k:.1f}", (6, 16), 0, 0.42, (255, 255, 255), 1, cv.LINE_AA)
                tiles.append(page)
    tiles += [np.zeros_like(tiles[0])] * (-len(tiles) % 6)
    props = np.vstack([np.hstack(tiles[i : i + 6]) for i in range(0, len(tiles), 6)])
    sets = np.hstack([cv.resize(place(s, 1.3, color), (344, 612), interpolation=cv.INTER_AREA) for s in SETS])
    sets = cv.copyMakeBorder(sets, 0, 0, 0, props.shape[1] - sets.shape[1], cv.BORDER_CONSTANT)
    cv.imwrite(str(path), np.vstack([props, sets]))


if __name__ == "__main__":
    sheet(sys.argv[1])

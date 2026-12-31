"""Dialogue-led direction and batch review. All timestamps are edit-relative."""
import math
import re

from v2_captions import norm
from story_plan import SENSITIVE, illustrated_cues

# A proposal needs a relationship, not an isolated object name. Never generate facts.
PATTERNS = [
    ("reveal", r"\b(?:dikira|kirain|mengira|kira|halusinasi|kelihatannya)\b.{2,180}?\b(ternyata|rupanya)\b", "ink"),
    ("journey", r"\b(?:berangkat|terbang|mendaki|jalur)\b.{1,150}?\b(?:menuju|tiba di|sampai di) (\w+)\b", "route"),
    ("trail", r"\b(?:sepanjang jalan|menelusuri|mengikuti|ngikutin)\b.{0,70}?\b(jejak \w+)\b", "route"),
    ("transport", r"\b(?:akses|terbang|naik|evakuasi)\b.{0,110}?\b(helikopter|heli)\b", "flight"),
    ("delay", r"\b(?:\d+|satu|dua|tiga|empat|lima) (?:hari|jam|minggu)\b.{1,80}?\b((?:\d+|dua|tiga|empat|lima|enam|tujuh) (?:hari|jam|minggu))\b", "headline"),
    ("expectation", r"\b(?:nggak ikut|tidak ikut|nggak mau)\b.{2,85}?\btapi (?:ingin|pengin|mau) (\w+)\b", "echo"),
    ("contrast", r"\b(?:tadinya|dulu|awalnya)\b.{2,145}?\b(sekarang|kini)\b", "echo"),
    ("sequence", r"\b(?:pertama|awalnya)\b.{2,140}?\b(kedua|kemudian|akhirnya)\b", "ink"),
    ("choice", r"\b(?:pilih|mending|antara)\b.{2,110}?\b(atau)\b", "ink"),
    ("scale", r"\b(?:biaya|harganya|sebanyak|total|sekitar)\b.{0,90}?\b(\d+ (?:ribu|juta|persen|miliar))\b", "headline"),
]
KINDS = {"headline", "echo", "route", "ink", "location", "flight", "surround", "kinetic", "onfootage"}
STAGED = {"surround": "mode", "kinetic": "stage", "onfootage": "mode"}


def design(beat):
    """Name the staging, so two modes of one kind are not mistaken for a repeat."""
    key = STAGED.get(beat["kind"])
    name = beat["kind"]+"-"+str(beat.get(key,"")) if key else beat["kind"]
    return name+"-"+beat["object"]["kind"] if beat["kind"]=="kinetic" and "object" in beat else name


def propose(rows, used=()):
    text = ""
    offsets = {}
    for row in rows:
        for word, at in zip(row["text"].split(), row["times"], strict=True):
            token = norm(word)
            if token:
                offsets[len(text)] = (at, row)
                text += token + " "
    if SENSITIVE.search(text):
        return []
    proposals = []
    for relation, pattern, kind in PATTERNS:
        for match in re.finditer(pattern, text):
            if match.start() not in offsets or match.start(1) not in offsets:
                continue
            start = offsets[match.start()][0]
            at, row = offsets[match.start(1)]
            limit = row.get("end", row["times"][-1])
            if kind in ("headline","flight","route"):
                limit = min(rows[-1].get("end",rows[-1]["times"][-1]), max(limit,at+1.3))
            if not .3 <= at - start <= 14 or limit - at < .65:
                continue
            if any(re.search(r"\b(?:tidak|bukan|nggak|tanpa)(?: pakai| naik)? $", text[:pos])
                   for pos in (match.start(),match.start(1))):
                continue
            if relation == "delay":
                original, changed = match.group().split()[:2], match.group(1).split()
                if original == changed or original[-1] != changed[-1]:
                    continue
            proposals.append(dict(relation=relation, context=match.group().strip(),
                                  anchor=match.group(1), start=at, end=min(at+1.7,limit),
                                  kind=kind, reason=row["text"]))
            break
    return sorted(proposals, key=lambda p: (p["kind"] in used, p["start"]))


def automatic(clip, proposals, dialogue, used):
    if not proposals or clip.get("original") or "scenes" in clip or "visuals" in clip:
        return None
    if any(c["action"] not in used for c in illustrated_cues(dialogue)):
        return None
    picks = []
    for candidate in proposals:
        if candidate["kind"] in used or any(
            p["kind"] == candidate["kind"] or
            (candidate["start"] < p["end"]+3 and candidate["end"]+3 > p["start"]) for p in picks
        ):
            continue
        pick = dict(candidate)
        if pick["kind"] in ("headline","route","flight"):
            pick["behind"] = True
        if pick["kind"] in ("headline","echo") and len(pick["anchor"]) <= 14:
            pick["display"] = True
        picks.append(pick)
    if picks:
        return dict(intent=picks[0]["context"], tone="calm",
                    protect="Pertahankan respons di luar aksen dialog.",
                    beats=sorted(picks,key=lambda p:p["start"]), automatic=True)
    return None


def apply_art(clip):
    """Compile explicit art defaults without changing the submitted plan."""
    brief = clip.get("direction")
    if not isinstance(brief,dict) or not isinstance(brief.get("art"),dict):
        return clip
    art = brief["art"]
    if art.get("videoJoin","blur") not in ("blur","cut","mist","develop"):
        raise ValueError("Choose blur, cut, mist or develop for art.videoJoin")
    if art.get("typeStyle","compact") not in ("compact","display","masked"):
        raise ValueError("Choose compact, display or masked for art.typeStyle")
    result = dict(clip)
    if "videoJoin" in art and "scenes" in clip:
        result["scenes"] = [{"join":art["videoJoin"],**s} if s["effect"]=="video" else s
                            for s in clip["scenes"]]
    if "typeStyle" in art and isinstance(brief.get("beats"),list):
        beats = []
        for beat in brief["beats"]:
            b = dict(beat)
            if b["kind"] in ("headline","echo"):
                b.setdefault("display",art["typeStyle"]!="compact")
            if b["kind"]=="headline" and art["typeStyle"]=="masked":
                b.setdefault("behind",True)
            beats.append(b)
        result["direction"] = dict(brief,beats=beats)
    return result


def validate(direction, rows, duration, scenes):
    if not isinstance(direction, dict):
        raise ValueError("direction must be an object")
    for key in ("intent", "tone", "protect"):
        if not isinstance(direction.get(key), str) or not direction[key].strip():
            raise ValueError("Describe intent, tone and the reaction to protect")
    beats = direction.get("beats")
    if "art" in direction:
        art = direction["art"]
        if (not isinstance(art,dict) or not re.fullmatch(r"#[0-9a-fA-F]{6}",str(art.get("shadow","")))
            or not all(isinstance(art.get(k),str) and art[k].strip()
                       for k in ("motif","material","motion","transition","alternative"))):
            raise ValueError("Describe the visual motif, material, motion, transition, rejected alternative and shadow color")
    if not isinstance(beats, list) or len(beats) > 64:
        raise ValueError("Expected an ordered list of up to 64 beats")
    if direction.get("camera", "drift") != "drift":
        raise ValueError("Choose drift for direction.camera or leave it out")
    import stagecraft
    if direction.get("mood", "neutral") not in stagecraft.MOODS or direction.get("look", "page") not in stagecraft.LOOKS:
        raise ValueError("Choose mood "+", ".join(stagecraft.MOODS)+" and look "+", ".join(stagecraft.LOOKS))
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", direction.get("accent", "#ffcc53")):
        raise ValueError("Expected hex accent")
    tokens = [(norm(w), t) for r in rows for w,t in zip(r["text"].split(), r["times"], strict=True) if norm(w)]
    last = 0
    quiet = direction.get("quiet", [])
    for start, end in quiet:
        if not 0 <= start < end <= duration:
            raise ValueError("Protected reactions must lie inside the edit")
        if any(start < e["end"] and end > e["start"] for e in beats + scenes):
            raise ValueError("Keep protected reactions free of graphics")
    for beat in beats:
        a, b = beat["start"], beat["end"]
        if "gesture" in beat and beat["kind"]!="surround":
            raise ValueError("A hand gesture requires a masked surround shot")
        if "trajectory" in beat:
            points = beat["trajectory"]
            if (beat["kind"] not in ("route","flight") or "photo" in beat
                    or not isinstance(points,list) or not 2 <= len(points) <= 256
                    or any(not isinstance(p,list) or len(p)!=2
                           or not all(type(v) in (int,float) for v in p)
                           or not (125 <= p[0] <= 955 and 260 <= p[1] <= 490) for p in points)
                    or all(p==points[0] for p in points)):
                raise ValueError("Use a moving trajectory within the portrait overlay safe area")
        if "sound" in beat and beat["sound"] not in ("air","tap","rotor"):
            raise ValueError("Use air, tap or rotor or supply a licensed mix")
        if beat.get("sound")=="rotor" and beat["kind"]!="flight":
            raise ValueError("Rotor belongs to a flight")
        if "camera" in beat and (beat["camera"]!="approach" or beat["kind"]!="flight"
                                 or "photo" not in beat or beat.get("behind")):
            raise ValueError("Approach needs a full-screen flight photo")
        if "transition" in beat and (beat["transition"]!="mist" or "photo" not in beat):
            raise ValueError("Mist requires a photo")
        if "holdEnd" in beat and (type(beat["holdEnd"]) is not bool or "photo" not in beat
                                  or (beat["holdEnd"] and abs(b-duration)>.016)):
            raise ValueError("Only the last photo touching the end can hold through the cut")
        if not last <= a < b <= duration or b-a < .3 or not math.isfinite(b):
            raise ValueError("Order beats and allow reading time inside the edit")
        last = b
        if "layout" in beat:
            from shot_type import FACES
            if beat["kind"] not in ("headline","echo") or beat["layout"] not in FACES:
                raise ValueError("Invalid typographic layout")
        if "emphasis" in beat:
            label = beat.get("label",beat["anchor"])
            stress = beat["emphasis"]
            if (beat["kind"]!="echo" or not isinstance(stress,str) or not stress.strip()
                or not label.endswith(" "+stress) or not any(
                    row["text"]==label and abs(row["times"][0]-a)<.04 and abs(row["end"]-b)<.04
                    for row in rows)):
                raise ValueError("Match echo to the full timed caption and emphasize its final phrase")
        if beat["kind"] not in KINDS or not beat.get("reason"):
            raise ValueError("Explain each supported motion choice")
        if beat["kind"]=="kinetic":
            import kinetic
            kinetic.validate({**{k:direction[k] for k in ("mood","look") if k in direction}, **beat}, rows)
        if beat["kind"]=="onfootage":
            import on_footage
            on_footage.validate(beat)
        if beat["kind"]=="surround":
            import subject_motion
            subject_motion.validate(beat)
            if beat.get("label") and norm(beat["label"]) not in [norm(w) for w in beat["anchor"].split()]:
                raise ValueError("Use a spoken anchor word for the surround label")
        if not isinstance(beat.get("behind",False),bool):
            raise ValueError("behind must be boolean")
        if "keep" in beat and (not beat.get("behind") or not isinstance(beat["keep"],list)
                or not 3 <= len(beat["keep"]) <= 256
                or not all(isinstance(p,list) and len(p)==2 and all(type(x) is int for x in p)
                           and 0 <= p[0] <= 1080 and 0 <= p[1] <= 1920 for p in beat["keep"])):
            raise ValueError("keep requires a fixed foreground polygon on the portrait frame")
        if "display" in beat and (type(beat["display"]) is not bool or
                                  beat["kind"] not in ("headline","echo")):
            raise ValueError("Display type requires headline or echo")
        if "takeoff" in beat and (beat["kind"] != "flight" or "photo" not in beat or
                type(beat["takeoff"]) not in (float,int) or not a <= beat["takeoff"] <= b-.6):
            raise ValueError("Allow at least 0.6 seconds after flight takeoff")
        if "photo" in beat:
            photo = beat["photo"]
            if (beat["kind"] not in ("location","flight") or not isinstance(photo,dict)
                or not all(isinstance(photo.get(k),str) and photo[k].strip() for k in ("src","credit"))
                or not isinstance(photo.get("focus"),list) or len(photo["focus"]) != 2
                or not all(type(v) in (int,float) and .05 <= v <= .95 for v in photo["focus"])
                or (beat["kind"]=="location" and not beat.get("label","").strip())):
                raise ValueError("Photo requires location label or flight, src, credit and interior focus [x,y]")
        anchor = [norm(w) for w in beat["anchor"].split() if norm(w)]
        if not anchor or not any(
            a-.45 <= t <= min(a+.35,b) and [w for w,_ in tokens[i:i+len(anchor)]] == anchor
            for i,(_,t) in enumerate(tokens)
        ):
            raise ValueError(f"Anchor must be spoken near {a}: {beat['anchor']}")
        for key in ("label","kicker"):
            value = beat.get(key, beat["anchor"] if key == "label" else "")
            if not isinstance(value,str) or len(value)>32 or "\n" in value:
                raise ValueError("Use short single-line accents")
        if any(a < e["end"] and b > e["start"] for e in scenes):
            raise ValueError("One focal action at a time: separate overlays and inserts")


def composition(direction, scenes, duration):
    # Ignore palette, decorative style names, asset filenames and subject labels.
    spans = [(b["start"], b["end"], design(b)) for b in direction.get("beats", [])]
    spans += [(s["start"], s["end"], s.get("style") if s["effect"]=="editorial"
               else "cutaway" if s["effect"] in ("video","photo","plate") else s["effect"]) for s in scenes]
    return [dict(kind=k, at=round(a/duration,3), span=round((b-a)/duration,3))
            for a,b,k in sorted(spans)] if duration else []


def repetition(first, second):
    if not first or not second:
        return []
    from difflib import SequenceMatcher
    sequence = SequenceMatcher(None,[a["kind"] for a in first],[b["kind"] for b in second],autojunk=False)
    shared = sequence.find_longest_match().size
    partial = ["shared sequence"] if shared>=3 and shared>=min(len(first),len(second))*.6 else []
    if len(first) != len(second):
        return partial
    same = all(a["kind"] == b["kind"] for a,b in zip(first,second))
    rhythm = all(abs(a["at"]-b["at"]) < .07 and abs(a["span"]-b["span"]) < .07
                 for a,b in zip(first,second))
    return (["same composition"] if same else partial) + (["same rhythm"] if rhythm and (same or len(first)>1) else [])

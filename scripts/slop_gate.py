"""Anti-slop gate untuk plan motion (improve 2026-12-20).

Boss membatalkan batch 11-13 karena motion v2 masih terasa slop. Gate ini
menandai pola penyebabnya SEBELUM render, sebagai kandidat untuk editor —
bukan vonis. Mekanisme yang memang linier (rel, piston, penunjuk data)
boleh dipertahankan dengan `linearReason` tercatat di scene. Bendera lain
yang disengaja memakai `slopReason`. motion_review.py --check menolak
bendera tanpa alasan.
"""
import re

from v2_captions import norm

GENERIC_PANEL = re.compile(r"(?<![a-z0-9])(?:card|panel|band|banner|lower[-_ ]?third|hud[-_ ]?tag)(?![a-z0-9])", re.I)
TRANSLATION_ONLY = {"translate", "translation", "slide", "geser", "straight", "linear-translate"}
LINEAR_OK = {"rail", "piston", "data-pointer", "rel", "penunjuk-data"}


def _tokens(text):
    return [norm(w) for w in re.findall(r"[\w%]+", str(text).casefold()) if len(norm(w)) > 2]


def _scene_text(scene):
    parts = [scene.get(k, "") for k in
             ("title", "tag", "subtitle", "highlightPhrase", "label", "text")]
    parts += [str(item.get("label", "")) for item in scene.get("items", [])
              if isinstance(item, dict)]
    return " ".join(str(p) for p in parts if p)


def slop_flags(scenes, words, rows, batch_signatures, batch_assets=None):
    """Tandai pola slop per scene.

    batch_signatures: set komposisi clip-clip sebelumnya dalam batch yang
    sama; fungsi ini menambahkannya agar pengulangan antarclip tertangkap.
    batch_assets: set path aset (src/image/asset) clip-clip sebelumnya agar
    foto/B-roll identik tidak didaur ulang antar klip dalam satu batch.
    """
    flags = []
    timed = ([(w["startSec"], w["word"]) for w in words] if words else
             [(t, w) for row in rows for t, w in zip(row["times"], row["text"].split())])
    for scene in scenes:
        first = len(flags)
        name = scene.get("style") or scene.get("effect") or "scene"
        start, end = scene.get("start", 0), scene.get("end", 0)
        mechanism = str(scene.get("mechanism") or scene.get("path") or "").casefold()
        motion = scene.get("motion") if isinstance(scene.get("motion"), dict) else {}

        if GENERIC_PANEL.search(str(name)) or GENERIC_PANEL.search(str(scene.get("surface", ""))):
            flags.append(dict(
                scene=name, start=start, flag="generic-panel",
                detail="Permukaan panel/band generik; ganti benda spesifik cerita dengan material+kontak."))

        if (mechanism in TRANSLATION_ONLY
                or str(motion.get("type", "")).casefold() in TRANSLATION_ONLY):
            if mechanism not in LINEAR_OK and not scene.get("linearReason"):
                flags.append(dict(
                    scene=name, start=start, flag="translation-only",
                    detail="Gerak hanya geser lurus; beri lintasan melengkung, kontak, atau gerak relatif."))

        easing = str(scene.get("easing") or motion.get("easing") or "").casefold()
        if easing == "linear" and mechanism not in LINEAR_OK and not scene.get("linearReason"):
            flags.append(dict(
                scene=name, start=start, flag="linear-easing",
                detail="Easing linear; pakai spring material/ancang-ancang kecuali rel/piston/data."))

        is_prop = bool(scene.get("prop")) or str(scene.get("anchor", "")).casefold() in {
            "overlay", "lower", "upper", "side", "prop"}
        if is_prop and scene.get("contactShadow") is not True:
            flags.append(dict(
                scene=name, start=start, flag="no-contact-shadow",
                detail="Prop overlay tanpa bayangan kontak reaktif; prop akan terasa melayang."))

        overlay_tokens = _tokens(_scene_text(scene))
        if len(overlay_tokens) >= 3:
            caption_tokens = {norm(w) for t, w in timed if start - 0.5 <= t <= end + 0.5}
            overlap = sum(1 for t in overlay_tokens if t in caption_tokens)
            if overlap / len(overlay_tokens) >= 0.6:
                flags.append(dict(
                    scene=name, start=start, flag="caption-repeat",
                    detail="Teks overlay mengulang caption; tunjukkan benda/aksi/bukti, bukan kalimat yang sama."))

        signature = (str(scene.get("composition") or ""),
                     str(scene.get("anchorZone") or scene.get("anchor") or ""))
        if signature != ("", ""):
            if signature in batch_signatures:
                flags.append(dict(
                    scene=name, start=start, flag="same-composition",
                    detail=f"Komposisi {signature} sudah dipakai clip lain di batch; "
                           "ubah keluarga/komposisi/bahasa gerak."))
            batch_signatures.add(signature)

        dur = float(end) - float(start)
        if dur > 4.5 and not (scene.get("multiPhase") or scene.get("phases") or scene.get("motionReason")):
            flags.append(dict(
                scene=name, start=start, flag="static-hold",
                detail=f"Adegan berlangsung {dur:.1f}s (>4.5s) tanpa multiPhase/phases/motionReason; "
                       "pecah sub-beat atau catat alasan gerak kontinu."))

        asset = str(scene.get("src") or scene.get("image") or scene.get("asset") or "").strip().casefold()
        if batch_assets is not None and asset and not scene.get("allowAssetReuse"):
            if asset in batch_assets:
                flags.append(dict(
                    scene=name, start=start, flag="asset-dup",
                    detail=f"Aset '{asset}' dipakai ulang antar klip di batch yang sama; "
                           "pakai aset unik atau catat allowAssetReuse dengan alasan dialog."))
            batch_assets.add(asset)

        reason = scene.get("slopReason")
        if isinstance(reason, str) and reason.strip():
            for flag in flags[first:]:
                flag["reason"] = reason.strip()
    return flags

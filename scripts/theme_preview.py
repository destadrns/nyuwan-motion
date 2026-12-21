"""WCAG 2.1 contrast checker and 1-frame HTML theme preview generator for Faceless Explainer."""
import argparse
from pathlib import Path

PRESETS = {
    "obsidian-lavender": ("#09080E", "#A78BFA", "Obsidian + Lavender (Tech / AI)"),
    "midnight-amber": ("#0A0907", "#F59E0B", "Midnight + Amber (Finance / Bisnis)"),
    "slate-emerald": ("#070D0B", "#34D399", "Slate + Emerald (Productivity / Growth)"),
    "void-cyan": ("#060A10", "#38BDF8", "Void + Cyan (Engineering / Coding)"),
    "espresso-coral": ("#0E0909", "#FB7185", "Espresso + Coral (Storytelling / Opini)"),
}


def hex_to_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))


def luminance(hex_color: str) -> float:
    def ch(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = hex_to_rgb(hex_color)
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast_ratio(c1: str, c2: str) -> float:
    l1, l2 = luminance(c1), luminance(c2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def main() -> None:
    parser = argparse.ArgumentParser(description="Preview & validate 2-color explainer theme")
    parser.add_argument("--list-presets", action="store_true")
    parser.add_argument("--preset", choices=list(PRESETS.keys()))
    parser.add_argument("--bg", help="Custom dark hex background e.g. #09080E")
    parser.add_argument("--accent", help="Custom bright hex accent e.g. #A78BFA")
    parser.add_argument("--out", default="projects/demo/render-work/theme-preview.html")
    args = parser.parse_args()

    if args.list_presets:
        for k, (bg, acc, desc) in PRESETS.items():
            ratio = contrast_ratio(bg, acc)
            print(f"- {k:18s} bg={bg} accent={acc} contrast={ratio:.2f}:1  ({desc})")
        return

    if args.preset:
        bg, accent, label = PRESETS[args.preset]
    elif args.bg and args.accent:
        bg, accent, label = args.bg, args.accent, "Custom Brand Theme"
    else:
        bg, accent, label = PRESETS["obsidian-lavender"]

    ratio_accent = contrast_ratio(bg, accent)
    ratio_white = contrast_ratio(bg, "#F8FAFC")
    verdict = "PASS AA" if ratio_accent >= 4.5 else ("PASS LARGE ONLY" if ratio_accent >= 3.0 else "LOW CONTRAST")
    print(f"Theme: {label} | bg={bg} accent={accent}")
    print(f"Contrast bg vs accent: {ratio_accent:.2f}:1 ({verdict}) | bg vs white: {ratio_white:.2f}:1")

    html = f"""<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Clip Studio Theme Preview</title>
<style>
  body {{ margin:0; min-height:100vh; display:grid; place-items:center; background:#020305; font-family:system-ui,sans-serif; color:#F8FAFC; }}
  .phone {{ width:360px; height:640px; border-radius:28px; background:{bg}; border:2px solid {accent}; position:relative; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; padding:44px 28px 64px; box-sizing:border-box; box-shadow:0 24px 80px rgba(0,0,0,0.75); }}
  .glow {{ position:absolute; top:-40px; left:50%; transform:translateX(-50%); width:280px; height:240px; background:radial-gradient(circle, {accent}44 0%, transparent 72%); pointer-events:none; }}
  .eyebrow {{ color:{accent}; font:700 12px monospace; letter-spacing:2px; text-transform:uppercase; text-align:center; }}
  h1 {{ font-size:26px; line-height:1.15; text-align:center; margin:10px 0 0; }}
  .card {{ background:rgba(255,255,255,0.04); border:1.5px solid {accent}; border-radius:16px; padding:18px; text-align:center; }}
  .pill {{ display:inline-block; margin-top:12px; padding:8px 16px; border-radius:999px; background:{accent}; color:{bg}; font:800 12px monospace; }}
  .meta {{ font:12px monospace; color:#94A3B8; text-align:center; }}
</style></head><body>
  <div class="phone">
    <div class="glow"></div>
    <div><div class="eyebrow">{label}</div><h1>Preview 1-Frame 9:16 Explainer</h1></div>
    <div class="card"><div>Contrast Accent: <strong>{ratio_accent:.2f}:1 ({verdict})</strong></div><div class="pill">SAFE ZONE READY</div></div>
    <div class="meta">bg {bg} · accent {accent} · white {ratio_white:.2f}:1</div>
  </div>
</body></html>"""
    out_path = Path(args.out)
    from media_prep import check_work_path
    check_work_path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    print(f"Wrote 1-frame preview: {out_path}")


if __name__ == "__main__":
    main()

"""Build synthetic, channel-free integration plans. Does not perform network I/O."""

import sys, json
from pathlib import Path
from demo_v2 import generate

LINES = [
    "Mobil pertama saya melaju melewati lembah",
    "Terjadi erupsi di lereng sebelah selatan",
    "Setiap pagi menyeduh secangkir kopi panas",
    "Menabung itu bisa dimulai dari recehan",
    "Kita menanam bibit sejak awal musim",
    "Planet mengitari matahari pada jalurnya",
    "Pesawat itu lepas landas saat sore",
    "Saya suka mendengar suara ombak pagi",
    "Membaca buku membuat imajinasi berkembang",
    "Jaringan komputer menghubungkan banyak tempat",
    "Kita merekam musik dari suara sekitar",
    "Saya menunggu sebelum berangkat ke sana",
    "Pendakian dimulai saat matahari baru terbit",
    "Setiap pagi ada yang bersepeda bersama",
    "Mereka berkumpul di tengah halaman luas",
]


def pinwheel():
    # A subject outside the cue vocabulary. Pivot all four blades around the axle.
    layers = [
        dict(
            color="#493527",
            points=[[0, 0], [0, 214]],
            stroke=10,
            keys=[[0, 267, 349, 1, 0]],
        )
    ]
    for j, col in enumerate(["#fc8654", "#fee59a", "#51cbbc", "#2075a0"]):
        layers.append(
            dict(
                color=col,
                points=[[0, 0], [-32, -89], [0, -132], [58, -114], [30, -54]],
                keys=[[0, 267, 349, 1, 90 * j], [1, 267, 349, 1, 90 * j + 630]],
            )
        )
    return layers


def make(folder):
    generate(folder, False)
    clips = []
    for i, line in enumerate(LINES, 1):
        words = [
            dict(word=w, startSec=0.34 + j * 0.5, endSec=0.81 + j * 0.5)
            for j, w in enumerate(line.split())
        ]
        clips.append(dict(name=f"topic-{i:02d}", source="source.mp4", words=words))
    clips[-1]["visuals"] = [dict(at=0.5, layers=pinwheel(), query="pinwheel")]
    for j in range(3):
        (folder / f"topics-{j + 1}.json").write_text(
            json.dumps(
                dict(online=False, watermark=None, clips=clips[5 * j : 5 * j + 5]),
                indent=2,
            )
        )
    # Send only a generic, public subject. Offline fallback is procedural.
    online = dict(clips[2], visuals=[dict(at=1, query="coffee", action="brew")])
    (folder / "online.json").write_text(
        json.dumps(dict(watermark=None, clips=[online]), indent=2)
    )


if __name__ == "__main__":
    make(Path(sys.argv[1]))

"""Render a trusted, locally authored GLSL scene to a silent 30 fps portrait insert."""
import argparse
from pathlib import Path
import subprocess
from v2_motion import gl_context


def render(scene, path, seconds, width=1080):
    if not .5 <= seconds <= 60 or width not in (360,540,720,1080):
        raise ValueError("Choose 0.5–60 seconds at 360, 540, 720 or 1080 pixels")
    ctx = gl_context()
    code = Path(__file__).with_suffix(".frag").read_text(encoding="utf-8-sig")
    program = ctx.program(
        vertex_shader="#version 330\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}",
        fragment_shader=code.replace("// SCENE",scene.read_text(encoding="utf-8-sig")))
    vao = ctx.vertex_array(program,[])
    size = width,width*16//9
    buf = ctx.simple_framebuffer(size)
    buf.use()
    program["resolution"] = size
    count = round(seconds*30)
    with subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24",
                           "-s",f"{size[0]}x{size[1]}","-r","30","-i","-","-vf","vflip",
                           "-c:v","libx264","-preset","veryfast","-crf","14","-pix_fmt","yuv420p",str(path)],
                          stdin=subprocess.PIPE) as process:
        for i in range(count):
            if "u" in program:
                program["u"] = i/(count-1)
            if "t" in program:
                program["t"] = i/30
            vao.render(vertices=3)
            process.stdin.write(buf.read(components=3,alignment=1))
    if process.returncode:
        raise RuntimeError("Insert encode failed")


if __name__=="__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("scene",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("seconds",type=float)
    p.add_argument("--width",type=int,default=1080)
    args = p.parse_args()
    render(args.scene,args.output,args.seconds,args.width)

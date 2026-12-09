"""Render the visual lessons with Pillow + Matplotlib mathtext + FFmpeg.
This is explicitly the fallback backend, not Manim. Outputs the same storyboards.
"""
import argparse
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import math
import subprocess
import tempfile
from PIL import Image, ImageDraw, ImageFont
from matplotlib import rc_context
from matplotlib.mathtext import math_to_image
from matplotlib.font_manager import FontProperties, findfont
from visual_storyboards import BG, W, H, LESSONS, layout, deriv_objects

FONT = findfont('DejaVu Sans')
ROOT = Path(__file__).resolve().parent.parent
FPS = 24
TRANSITION = 1.25

@lru_cache(maxsize=512)
def font(size):
    return ImageFont.truetype(FONT, size)

@lru_cache(maxsize=1024)
def glyph(value, size, color, kind, max_width):
    if kind == 'math':
        buf=BytesIO()
        with rc_context({'savefig.transparent': True, 'savefig.facecolor': 'none'}):
            math_to_image('$'+value+'$',buf,prop=FontProperties(size=size*72/100),dpi=100,format='png',color=color)
        im=Image.open(buf).convert('RGBA'); im=im.crop(im.getbbox())
        if im.width>max_width:im=im.resize((max_width,round(im.height*max_width/im.width)),Image.Resampling.LANCZOS)
        return im
    ft=font(size)
    words=value.split(); rows=[]; row=''
    for word in words:
        trial=(row+' '+word).strip()
        if ft.getlength(trial)>max_width and row:rows.append(row);row=word
        else:row=trial
    rows.append(row)
    pitch=round(size*1.42); im=Image.new('RGBA',(max(1,math.ceil(max(ft.getlength(r) for r in rows))+5),pitch*len(rows)+4))
    d=ImageDraw.Draw(im)
    for i,r in enumerate(rows):d.text((0,i*pitch),r,font=ft,fill=color)
    return im


def dashed(draw, points, color, width):
    for a,b in zip(points,points[1:]):
        dx,dy=b[0]-a[0],b[1]-a[1];d=math.hypot(dx,dy)
        if d<.01:continue
        for i in range(0,math.ceil(d),14):
            j=min(i+8,d);draw.line([(a[0]+dx*i/d,a[1]+dy*i/d),(a[0]+dx*j/d,a[1]+dy*j/d)],fill=color,width=width)


def render(objects):
    im=Image.new('RGB',(W,H),BG);draw=ImageDraw.Draw(im)
    for obj in objects.values():
        kind=obj['kind'];color=obj['color'];width=obj.get('width',1)
        if kind=='polygon':
            draw.polygon(obj['points'],fill=obj['fill']);draw.line(obj['points']+[obj['points'][0]],fill=color,width=width,joint='curve')
        elif kind=='line':
            if obj['dash']:dashed(draw,obj['points'],color,width)
            else:draw.line(obj['points'],fill=color,width=width,joint='curve')
        elif kind=='ellipse':draw.ellipse(obj['box'],fill=obj['fill'],outline=color,width=width)
        else:
            g=glyph(obj['value'],obj['size'],color,kind,obj['max_width']); x,y=obj['xy']
            im.paste(g,(round(x if obj['align']=='left' else x-g.width/2),round(y if obj.get('valign')=='top' else y-g.height/2)),g)
    return im


def mix(a,b,t):
    # Interpolate only corresponding geometric coordinates; crossfade other changes.
    if a['kind']!=b['kind']:return None
    if a.get('value')!=b.get('value'):return None
    if a.get('fill')!=b.get('fill') or a.get('color')!=b.get('color'):return None
    out=dict(a)
    for prop in ['xy','box','points']:
        if prop not in a:continue
        av,bv=a[prop],b[prop]
        if len(av)!=len(bv):return None
        if prop=='points':out[prop]=[tuple(x+(y-x)*t for x,y in zip(p,q)) for p,q in zip(av,bv)]
        else:out[prop]=tuple(x+(y-x)*t for x,y in zip(av,bv))
    return out


def transition(a,b,t,name,index):
    t=t*t*(3-2*t)
    l,r={},{}
    for key in a.keys()|b.keys():
        if name=='riemann' and key.startswith(('low','gap')):
            if key in a:l[key]=a[key]
            if key in b:r[key]=b[key]
            continue
        if key in a and key in b:
            m=mix(a[key],b[key],t)
            if m is not None:l[key]=r[key]=m;continue
        if key in a:l[key]=a[key]
        if key in b:r[key]=b[key]
    left={k:l[k] for k in a if k in l};right={k:r[k] for k in b if k in r}
    if name=='derivative' and index<=4:
        offsets=[1,.5,-.25,.15,0]
        h=offsets[index-1]+(offsets[index]-offsets[index-1])*t
        diagram=deriv_objects(h,abs(h)<1e-5)
        old_diagram=set(deriv_objects(offsets[index-1]))|set(deriv_objects(offsets[index],index==4))
        for view in (left,right):
            for key in old_diagram:view.pop(key,None)
            view.update(diagram)
    return Image.blend(render(left),render(right),t)


def main():
    ap=argparse.ArgumentParser();ap.add_argument('lessons',nargs='*',choices=None);ap.add_argument('--preview',action='store_true');args=ap.parse_args()
    for name in args.lessons or LESSONS:
        lesson=LESSONS[name]();dest=ROOT/'public'/'videos';dest.mkdir(exist_ok=True)
        frames=[layout(lesson,i) for i in range(len(lesson.frames))]
        if args.preview:
            for i,frame in enumerate(frames):render(frame).save(f'/tmp/axion-{name}-{i+1}.png')
            continue
        render(frames[0]).save(dest/f'visual-{name}.jpg',quality=91)
        with tempfile.TemporaryDirectory(prefix='axion-video-') as td:
            root=Path(td);entries=[]
            def write(img,duration):
                path=root/f'{len(entries):04d}.png';img.save(path,compress_level=1);entries.append((path,duration))
            for i,frame in enumerate(frames):
                if i:
                    for j in range(1,round(FPS*TRANSITION)):
                        write(transition(frames[i-1],frame,j/(FPS*TRANSITION),name,i),TRANSITION/(round(FPS*TRANSITION)-1))
                write(render(frame),lesson.frames[i].hold)
            playlist=root/'frames.txt';playlist.write_text(''.join(f"file '{p.as_posix()}'\nduration {d:.8f}\n" for p,d in entries)+f"file '{entries[-1][0].as_posix()}'\n")
            target=dest/f'visual-{name}.mp4'
            subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(playlist),'-vf',f'fps={FPS},format=yuv420p','-t',str(sum(f.hold for f in lesson.frames)+TRANSITION*(len(frames)-1)),'-c:v','libx264','-preset','fast','-crf','23','-threads','3','-movflags','+faststart',str(target)],check=True)
            print(name,target.stat().st_size,flush=True)

if __name__=='__main__':main()

"""Native Manim Community rendering of the Axion visual lesson storyboards."""
from pathlib import Path
import sys
import numpy as np
from manim import Scene, VGroup, VMobject, Polygon, Ellipse, Text, MathTex, Transform, FadeIn, FadeOut, DashedLine, DOWN, LEFT

sys.path.insert(0, str(Path(__file__).resolve().parent))
from visual_storyboards import BG, W, H, LESSONS, layout

SCALE = 8 / H


def position(point):
    return np.array([(point[0] - W/2)*SCALE, (H/2-point[1])*SCALE, 0])


def mobject(spec):
    kind, color = spec['kind'], spec['color']
    stroke = spec.get('width', 1) * 0.8
    if kind == 'polygon':
        return Polygon(*(position(p) for p in spec['points']), color=color, stroke_width=stroke, fill_color=spec['fill'], fill_opacity=1)
    if kind == 'ellipse':
        x0,y0,x1,y1=spec['box']
        return Ellipse(width=(x1-x0)*SCALE,height=(y1-y0)*SCALE,color=color,stroke_width=stroke,fill_color=spec['fill'],fill_opacity=1).move_to(position(((x0+x1)/2,(y0+y1)/2)))
    if kind == 'line':
        points=[position(p) for p in spec['points']]
        if spec['dash']:
            return VGroup(*(DashedLine(a,b,dash_length=.085,color=color,stroke_width=stroke) for a,b in zip(points,points[1:]) if np.linalg.norm(a-b)>1e-8))
        return VMobject(color=color,stroke_width=stroke).set_points_as_corners(points)
    if kind == 'math':
        obj = MathTex(spec['value'],color=color,font_size=spec['size']*1.25)
    else:
        # Wrap prose using Manim's actual text width instead of fixed character counts.
        rows=[]; current=''; limit=spec['max_width']*SCALE
        def label(s):return Text(s,color=color,font_size=spec['size']*1.1)
        for word in spec['value'].split():
            trial=(current+' '+word).strip()
            if current and label(trial).width>limit:
                rows.append(label(current));current=word
            else:current=trial
        if current:rows.append(label(current))
        obj=VGroup(*rows).arrange(DOWN,aligned_edge=LEFT,buff=spec['size']*.25*SCALE)
    if obj.width>spec['max_width']*SCALE:obj.scale_to_fit_width(spec['max_width']*SCALE)
    p=position(spec['xy']);obj.move_to(p)
    if spec['align']=='left':obj.shift(np.array([obj.width/2,0,0]))
    if spec.get('valign')=='top':obj.shift(np.array([0,-obj.height/2,0]))
    return obj


class VisualLesson(Scene):
    lesson_key = 'square'

    def construct(self):
        self.camera.background_color=BG
        lesson=LESSONS[self.lesson_key]()
        old_specs=layout(lesson,0)
        current={key:mobject(spec).set_z_index(i) for i,(key,spec) in enumerate(old_specs.items())}
        self.add(*current.values())
        self.wait(lesson.frames[0].hold)
        for i,frame in enumerate(lesson.frames[1:],1):
            new_specs=layout(lesson,i)
            new={key:mobject(spec).set_z_index(j) for j,(key,spec) in enumerate(new_specs.items())}
            animations=[]; next_current={}
            for key,obj in current.items():
                if key not in new:animations.append(FadeOut(obj));continue
                if old_specs[key]==new_specs[key]:
                    next_current[key]=obj;continue
                if old_specs[key]['kind'] in ('text','math') and old_specs[key].get('value')!=new_specs[key].get('value'):
                    animations.extend([FadeOut(obj),FadeIn(new[key])]);next_current[key]=new[key]
                else:
                    animations.append(Transform(obj,new[key]));next_current[key]=obj
            for key,obj in new.items():
                if key not in current:animations.append(FadeIn(obj));next_current[key]=obj
            if animations:self.play(*animations,run_time=1.25)
            else:self.wait(1.25)
            current,old_specs=next_current,new_specs
            for j,key in enumerate(new_specs):current[key].set_z_index(j)
            self.wait(frame.hold)


class CompletingSquare(VisualLesson):lesson_key='square'
class LimitPointValue(VisualLesson):lesson_key='limits'
class SecantDerivative(VisualLesson):lesson_key='derivative'
class RiemannBounds(VisualLesson):lesson_key='riemann'
class VectorVolume(VisualLesson):lesson_key='vectors'
class SphereVolume(VisualLesson):lesson_key='sphere'

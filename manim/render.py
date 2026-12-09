from pathlib import Path
import argparse
import importlib.util
import shutil
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parent.parent
LEGACY_SCENES = (
    ('limits_scene.py', 'LimitsApproach', 'limits-intro.mp4'),
    ('derivative_scene.py', 'DerivativeTangent', 'derivative-tangent.mp4'),
    ('integral_scene.py', 'IntegralRectangles', 'integral-sums.mp4'),
)


SCENES = tuple(('visual_scenes.py', scene, f'visual-{key}.mp4') for key, scene in (
    ('square', 'CompletingSquare'), ('limits', 'LimitPointValue'),
    ('derivative', 'SecantDerivative'), ('riemann', 'RiemannBounds'),
    ('vectors', 'VectorVolume'), ('sphere', 'SphereVolume'),
))

def valid_video(file):
    if not file.exists() or file.stat().st_size < 10000:
        return False
    with file.open('rb') as video:
        video.seek(4)
        return video.read(4) == b'ftyp'


def main():
    parser = argparse.ArgumentParser(description='Render Axion Manim lessons')
    parser.add_argument('--intro', action='store_true', help='Render the original archived Limits video')
    parser.add_argument('--legacy', action='store_true', help='Render the three original archived videos')
    parser.add_argument('--lesson', choices=('square', 'limits', 'derivative', 'riemann', 'vectors', 'sphere'), help='Render one new visual explanation')
    args = parser.parse_args()
    if args.lesson and (args.legacy or args.intro):
        parser.error('--lesson cannot be combined with legacy options')
    scenes = LEGACY_SCENES[:1] if args.intro else LEGACY_SCENES if args.legacy else SCENES
    if args.lesson:
        scenes = tuple(scene for scene in scenes if scene[2] == f'visual-{args.lesson}.mp4')
    if importlib.util.find_spec('manim') is None:
        print('Manim is not installed in this Python environment.')
        print('Install it using: python -m pip install manim')
        return 1

    destination = ROOT / 'public' / 'videos'
    destination.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix='axion-manim-') as folder:
        media = Path(folder)
        rendered = []
        for filename, scene, output in scenes:
            command = [
                sys.executable, '-m', 'manim',
                '-qm', '--disable_caching',
                '--media_dir', str(media),
                '-o', Path(output).stem,
                str(ROOT / 'manim' / filename), scene,
            ]
            print(f'\nRendering {scene} with Manim...', flush=True)
            result = subprocess.run(command, cwd=ROOT, check=False)
            if result.returncode:
                print(f'Manim failed to render {scene}; existing videos are unchanged.')
                return result.returncode

            matches = [item for item in media.rglob(output) if valid_video(item)]
            if len(matches) != 1:
                print(f'Could not verify exactly one rendered MP4 for {scene}.')
                return 1
            rendered.append((matches[0], destination / output))

        for source, target in rendered:
            shutil.copyfile(source, target)
            print(f'Saved Manim video: {target.relative_to(ROOT)}')

    print('\nManim videos rendered and updated successfully.')
    return 0


if __name__ == '__main__':
    sys.exit(main())

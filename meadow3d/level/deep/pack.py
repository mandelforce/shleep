# packs the pictures of the dark walk into wood.json and house.json, because one version of the page may only hold 512 files.
# Run it here after changing something in art/: python3 pack.py
import base64, json, os, re
here = os.path.dirname(os.path.abspath(__file__)); sizes = json.load(open(here + '/art/sizes.json')); stage = open(here + '/stage.js').read()
late = set(re.findall(r"'([a-z_0-9]+)'", ' '.join(re.findall(r'(?:BOOTH_ART|HQ_ART) = \[(.*?)\]', stage)))) - {'capin', 'capout'}
for name, want in (('wood', [n for n in sizes if n not in late]), ('house', [n for n in sizes if n in late])):
    pics = {n: [*sizes[n], base64.b64encode(open(f'{here}/art/{n}.{sizes[n][2]}', 'rb').read()).decode()] for n in want}
    json.dump(pics, open(f'{here}/{name}.json', 'w'), separators=(',', ':')); print(name, len(pics), os.path.getsize(f'{here}/{name}.json'))

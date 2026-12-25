# go.sh scale name... : render scenes, then lay them side by side
cd /home/user/deep; k=$1; shift; timeout 110 node shots.mjs scenes.html scene $k "$@" 2>&1 | grep -v 404; python3 - "$@" <<'P'
import sys; from PIL import Image
I=[Image.open(f'/home/user/deep/out/{n}.jpg') for n in sys.argv[1:]]; o=Image.new('RGB',(sum(i.width for i in I),max(i.height for i in I))); x=0
for i in I: o.paste(i,(x,0)); x+=i.width
o.thumbnail((1900,1150)); o.save('/home/user/deep/sheet.jpg',quality=90)
P

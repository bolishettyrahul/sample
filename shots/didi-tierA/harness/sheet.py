import sys
from PIL import Image, ImageDraw
def sheet(files, out, h=420, labels=None):
    ims=[Image.open(f).convert('RGB') for f in files]; ims=[im.resize((int(im.width*h/im.height),h)) for im in ims]
    top=24 if labels else 0
    s=Image.new('RGB',(sum(i.width for i in ims)+8*(len(ims)-1),h+top),(20,20,20)); x=0; d=ImageDraw.Draw(s)
    for i,im in enumerate(ims):
        s.paste(im,(x,top))
        if labels: d.text((x+6,5),labels[i],fill=(235,235,235))
        x+=im.width+8
    s.save(out)
if __name__=='__main__':
    mode, d, out = sys.argv[1], sys.argv[2], sys.argv[3]
    if mode=='frames': sheet([f'{d}/{n}.png' for n in ('head_0','head_-15','waist_-10','full_0')], out, labels=['head 0','head -15','waist -10','full'])
    else:
        F=["neutral","happy","reassure","think","concern","worried","sorry","listening"]
        sheet([f'{d}/face_{n}.png' for n in F], out, 300, F)

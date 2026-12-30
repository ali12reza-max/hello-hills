"""Turns Poly Haven photos (CC0) into the game's small textures. Usage: make-photos.py <folder with t/ and k/> <out>
Surfaces keep their detail but get the same average brightness, so the game can colour them per country."""
import sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
src,out=sys.argv[1:3]
SURF=dict(plaster=('painted_plaster_wall',.3,1.5),brick=('red_brick_03',.45,1),stone=('castle_brick_07',.25,.8),wood=('weathered_brown_planks',.3,1.1),mud=('rough_plaster_broken',.45,.9),tile=('roof_09',.5,1),slate=('grey_roof_tiles_02',.3,1.1),grass=('leafy_grass',.55,1),sand=('sand_01',.5,1.1),snow=('snow_02',.2,.5),rock=('rock_face_03',.35,1.2),asphalt=('asphalt_04',.2,1.3))
for n,(f,sat,con) in SURF.items():
    a=np.asarray(Image.open(f'{src}/t/{f}.jpg').convert('RGB').resize((512,512),Image.LANCZOS),float)/255
    g=a.mean(2,keepdims=True);a=g+(a-g)*sat
    if n=='grass': # the photo has autumn leaves: keep the grain, drop the red
        a=g+(a-g)*.25
    a=a/a.mean((0,1))*.70;a=.70+(a-.70)*con
    Image.fromarray((a.clip(0,1)*255).astype('uint8')).save(f'{out}/{n}.jpg',quality=80,optimize=True)
SKY=dict(clear='kloofendal_48d_partly_cloudy_puresky',sunset='belfast_sunset_puresky',night='qwantani_night_puresky',dusk='qwantani_dusk_2_puresky',cloudy='kloofendal_overcast_puresky',golden='kloppenheim_06_puresky',desert='syferfontein_1d_clear_puresky',winter='autumn_field_puresky',lagoon='table_mountain_2_puresky')
info=[]
for n,f in SKY.items():
    im=Image.open(f'{src}/k/{f}.jpg').convert('RGB');w,h=im.size;im=im.crop((0,0,w,h//2)).resize((2048,640),Image.LANCZOS)
    if n=='night': # the photo has brown town light: turn it into a deep blue night
        a=np.asarray(im,float)/255;g=a.mean(2,keepdims=True);im=Image.fromarray(((g**1.35*np.array([.62,.78,1.25])*.95+.02).clip(0,1)*255).astype('uint8'))
    a=np.asarray(im,float)/255;l=a.mean(2);col=l[80:].mean(0);col=np.convolve(np.r_[col,col,col],np.ones(120)/120,'same')[2048:4096];info.append(f"{n}:{col.argmax()/2048:.3f}")
    im.save(f'{out}/sky-{n}.jpg',quality=84,optimize=True)
print('sun at',', '.join(info))

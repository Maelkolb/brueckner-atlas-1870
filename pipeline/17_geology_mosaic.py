"""Mosaic of the geognostic map of 1846 (sections XVIII–XX): 17_geology_mosaic.py <zoom>"""
import sys
from lib import *
z=int(sys.argv[1]); s=2**(Z-z); im=np.full((H//s,W//s,3),255,np.uint8)
for n in ("0001","0009","0005"):
    for f in (RAW/"sheets"/f"gl_df_dk_0010002_{n}").glob(f"{z}_*.png"):
        if f.stat().st_size==0: continue
        _,x,y=f.stem.split("_"); cx,cy=int(x)*256-X0*256//s,int(y)*256-Y0*256//s
        if cx<0 or cy<0 or cx>=im.shape[1] or cy>=im.shape[0]: continue
        a=cv2.imread(str(f),cv2.IMREAD_UNCHANGED); 
        if a.shape[2]==4: m=a[...,3]>200; t=im[cy:cy+256,cx:cx+256]; h,w=t.shape[:2]; t[m[:h,:w]]=a[:h,:w,:3][m[:h,:w]]
        else: im[cy:cy+256,cx:cx+256]=a
cv2.imwrite(str(BUILD/f"geo1846_z{z}.png"),im); print(im.shape,(im.min(2)<250).mean())



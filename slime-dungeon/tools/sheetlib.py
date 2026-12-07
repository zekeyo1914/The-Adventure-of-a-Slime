"""Shared helpers for turning the JPG sprite sheets (checkerboard baked in) into clean RGBA frames."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import colorsys

def load(path):
    return np.array(Image.open(path).convert('RGB')).astype(np.float32)

def hsv(a):
    mx=a.max(2); mn=a.min(2); v=mx/255.0
    s=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0)
    return s,v

def masks(a):
    """Return (bg, shadow, fg) boolean masks for a sheet with a light bluish checkerboard behind it."""
    R,G,B=a[...,0],a[...,1],a[...,2]
    s,v=hsv(a)
    bg=(v>.74)&(B>=R-4)&(s<.18)
    sh=(v>.42)&(v<.74)&(s<.32)&(B>R+8)&(B>G+6)&~bg
    sh=ndi.binary_opening(sh,structure=np.ones((3,3)),iterations=2)   # drop thin anti-alias halos
    lab,n=ndi.label(sh)
    if n:
        area=ndi.sum(sh,lab,range(1,n+1)); keep=np.isin(lab,[i+1 for i,x in enumerate(area) if x>=60])
        sh=keep
    fg=~bg&~sh
    fg=ndi.binary_opening(fg,structure=np.ones((2,2)))
    return bg,sh,fg

def components(mask,grow=3,min_area=250):
    """Bounding boxes (x0,y0,x1,y1,area) of connected blobs, merging blobs closer than `grow` px."""
    m=ndi.binary_dilation(mask,iterations=grow)
    lab,n=ndi.label(m)
    out=[]
    for i,sl in enumerate(ndi.find_objects(lab),1):
        area=int((mask[sl]&(lab[sl]==i)).sum())
        if area>=min_area: out.append((sl[1].start,sl[0].start,sl[1].stop,sl[0].stop,area))
    return sorted(out,key=lambda b:(b[1]//60,b[0]))

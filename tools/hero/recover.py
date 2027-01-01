# 1000x1000 원본 그림에서 원래의 픽셀을 되찾아 native.npy로 저장한다: python3 recover.py <원본.png>
import sys
from PIL import Image,ImageDraw;import numpy as np
a=np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(float)
pm=a.copy();pm[...,:3]*=a[...,3:]/255
def ker(t,kind):
    t=np.abs(t)
    if kind=='lin':return np.maximum(0,1-t)
    A=-.5 if kind=='cub' else -.75
    return np.where(t<=1,(A+2)*t**3-(A+3)*t**2+1,np.where(t<2,A*t**3-5*A*t**2+8*A*t-4*A,0))
def mat(n,p,o,k0,k1,kind):
    u=(np.arange(n)+.5-o)/p-.5
    M=ker(u[:,None]-np.arange(k0,k1)[None],kind);return M
g=pm.sum(2)
P=1000/131
r=[]
for kind in('lin','cub','cub75'):
    M=mat(1000,P,0,0,131,kind);Mi=np.linalg.pinv(M,1e-3);r.append((np.sqrt(((M@(Mi@g@Mi.T)@M.T-g)**2).mean()),kind))
r.sort();print(r);K=r[0][1]
Ms=[]
best={0:((0,K,P,0),0,131,0,1000),1:((0,K,P,0),0,131,0,1000)}
Ms=[]
for ax in(0,1):
    (e,kind,p,o),k0,k1,lo,hi=best[ax];Ms.append((mat(hi,p,o,k0,k1,kind)[lo:],lo,hi))
(My,l0,h0),(Mx,l1,h1)=Ms
Py,Px=np.linalg.pinv(My,1e-3),np.linalg.pinv(Mx,1e-3)
X=np.stack([Py@pm[l0:h0,l1:h1,c]@Px.T for c in range(4)],2)
al=X[...,3].clip(0,255);rgb=np.where(al[...,None]>8,X[...,:3]*255/np.maximum(al[...,None],1),0)
o=np.dstack([rgb,al]).clip(0,255).round().astype('uint8')
ys,xs=np.where(al>60);print(ys.min(),ys.max(),xs.min(),xs.max(),np.histogram(al,10)[0])
o=o[ys.min():ys.max()+1,xs.min():xs.max()+1];np.save('native.npy',o);print(o.shape)
W=14
b=Image.new('RGBA',(o.shape[1]*W,o.shape[0]*W),(120,140,130,255));b.alpha_composite(Image.fromarray(o).resize(b.size,0))
d=ImageDraw.Draw(b)
for i in range(0,o.shape[1],10):d.line([(i*W,0),(i*W,b.height)],fill=(255,0,0,255));d.text((i*W+2,0),str(i),fill='white')
for i in range(0,o.shape[0],10):d.line([(0,i*W),(b.width,i*W)],fill=(255,0,0,255));d.text((1,i*W),str(i),fill='yellow')
b.crop((0,0,b.width,60*W)).save('n1.png');b.crop((0,58*W,b.width,b.height)).save('n2.png')

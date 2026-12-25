# 이야기마다 지도 바탕(산, 강, 바다)을 그린다.
# 쓰는 법은 README.md에 있다
import json,math,os,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
# 가까이 보는 지도의 강: 강 위의 한 점(위도, 경도)과 물 높이(m). 그 점에서 물이 차오르듯 이어진 낮은 곳을 강으로 칠한다
RIVER={'strike':(25.70,32.632,70.7),'jodk':(37.515,126.955,9.1),'families':(37.515,126.955,9.1),'june87':(37.515,126.955,9.1)}
V,T,N,C,M,O,*only=sys.argv[1:]
W,H=800,720
V=json.load(open(V))
merc=lambda o,a:((o+180)/360,.5-math.log(math.tan(math.pi/4+max(-85,min(85,a))*math.pi/360))/2/math.pi)
def rings_topo(f):
    t=json.load(open(f));s=t['transform'];(sx,sy),(tx,ty)=s['scale'],s['translate'];A=[]
    for a in t['arcs']:
        x=y=0;p=[]
        for dx,dy in a:x+=dx;y+=dy;p.append(merc(x*sx+tx,y*sy+ty))
        A.append(p)
    out=[]
    for g in t['objects']['countries']['geometries']:
        for P in([g['arcs']] if g['type']=='Polygon' else g.get('arcs',[])):
            R=[]
            for r in P:
                o=[]
                for i in r:
                    p=A[i] if i>=0 else A[~i][::-1];o+=p if not o else p[1:]
                q=np.array(o);q[1:,0]-=np.cumsum(np.round(np.diff(q[:,0])));R.append(q)  # 날짜 변경선에서 끊기지 않게 잇는다
            out.append(R)
    return out
def lines(f,poly):
    out=[]
    for g in json.load(open(f,encoding='utf8'))['features']:
        G=g['geometry'];pr=g['properties']
        if not G:continue
        c=G['coordinates']
        if poly:L=[r for P in([c] if G['type']=='Polygon' else c) for r in P[:1]]
        else:L=[c] if G['type']=='LineString' else c
        for l in L:out.append((pr.get('scalerank') or 0,np.array([merc(p[0],p[1]) for p in l])))
    return out
LAND=rings_topo(C);RIV=lines(N+'/ne_10m_rivers_lake_centerlines.geojson',0);LAKE=lines(N+'/ne_10m_lakes.geojson',1)
def near(p,v,d):return p[:,0].max()+d>=v['x'] and p[:,0].min()+d<=v['x']+v['w'] and p[:,1].max()>=v['y'] and p[:,1].min()<=v['y']+v['h']
def elev(v):
    z=max(0,int(math.floor(math.log2(800/256/v['w']))));n=2**z
    a0,a1=math.floor(v['x']*n),math.floor((v['x']+v['w'])*n);b0,b1=math.floor(v['y']*n),math.floor((v['y']+v['h'])*n)
    M=np.zeros(((b1-b0+1)*256,(a1-a0+1)*256),np.float32)
    for a in range(a0,a1+1):
        for b in range(b0,b1+1):
            if 0<=b<n:
                q=np.asarray(Image.open(f'{T}/{z}_{a%n}_{b}.png').convert('RGB'),np.float32);M[(b-b0)*256:(b-b0+1)*256,(a-a0)*256:(a-a0+1)*256]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
    x,y=(v['x']*n-a0)*256,(v['y']*n-b0)*256;s=v['w']*n*256
    return np.asarray(Image.fromarray(M).transform((W,H),Image.AFFINE,(s/W,0,x,0,s/W,y),Image.BICUBIC))
def ramp(e,P):
    xs=[p[0] for p in P];return np.stack([np.interp(e,xs,[p[1][i] for p in P]) for i in range(3)],-1)
def osm(i):
    f=f'{M}/{i}.json'
    if not os.path.exists(f):return None
    P=lambda g:[merc(p['lon'],p['lat']) for p in g if p]
    W_,R_,A_=[],[],[]
    for e in json.load(open(f,encoding='utf8'))['elements']:
        t=e.get('tags',{})
        if e['type']=='way':
            p=P(e.get('geometry',[]))
            if len(p)<2:continue
            if 'highway' in t:R_.append((t['highway'],p))
            elif 'waterway' in t:W_.append(p)
            elif len(p)>2:A_.append(('outer',p))
        else:
            for role in('outer','inner'):
                S=[P(m.get('geometry',[])) for m in e['members'] if m.get('role')==role];S=[q for q in S if len(q)>1]
                while S:
                    r=S.pop(0);go=True
                    while go and r[0]!=r[-1]:
                        go=False
                        for k,q in enumerate(S):
                            if q[0]==r[-1]:r+=q[1:]
                            elif q[-1]==r[-1]:r+=q[::-1][1:]
                            else:continue
                            S.pop(k);go=True;break
                    A_.append((role,r))
    return W_,A_,R_
LR=[(0,(205,219,186)),(150,(219,226,190)),(500,(233,224,184)),(1200,(219,196,155)),(2500,(192,165,136)),(4200,(224,217,211)),(6500,(250,250,250))]
SR=[(-6000,(134,172,196)),(-2000,(156,191,210)),(-200,(183,210,222)),(0,(203,224,231))]
for i,v in V.items():
    if only and i not in only:continue
    e=elev(v);km=v['km'];px=lambda p,d:[(float((x+d-v['x'])/v['w']*W),float((y-v['y'])/v['w']*W)) for x,y in p]
    wide=km>=250;ss=2
    m=Image.new('L',(W*ss,H*ss),0);D=ImageDraw.Draw(m);B=Image.new('RGBA',(W*ss,H*ss),(0,0,0,0));BD=ImageDraw.Draw(B);sc=lambda P:[(x*ss,y*ss) for x,y in P]
    for R in LAND:
        for d in(-1,0,1):
            if near(R[0],v,d):
                for k,r in enumerate(R):
                    q=sc(px(r,d));D.polygon(q,fill=0 if k else 255);BD.line(q+q[:1],fill=(120,90,80,150),width=2)
    ne=np.asarray(m.resize((W,H),Image.LANCZOS),np.float32)/255
    land=ne if wide else (e>(1.6 if i=='ganghwa' else .5)).astype(np.float32)
    if not wide:land=np.asarray(Image.fromarray((land*255).astype(np.uint8)).resize((W*2,H*2),Image.BICUBIC).resize((W,H),Image.LANCZOS),np.float32)/255
    eg=np.where(land>.5,np.maximum(e,0),0);m_px=km*1000/W
    gy,gx=np.gradient(eg,m_px);k=1.3*(m_px/60)**.38;gx*=k;gy*=k
    sh=(1+(gx+gy)*.707*1.0)/np.sqrt(1+gx*gx+gy*gy)  # 북서쪽 45도에서 오는 빛
    f=np.clip(.62+.38*np.clip(sh,0,2.0),.45,1.16)[...,None]
    top=np.percentile(eg[land>.5],99) if (land>.5).any() else 1
    col=ramp(eg*(1 if top>900 else 900/max(top,120)),LR)*f
    sea=ramp(np.minimum(e,0),SR);L=land[...,None];img=Image.fromarray(np.clip(col*L+sea*(1-L),0,255).astype(np.uint8)).convert('RGBA')
    R2=Image.new('RGBA',(W*ss,H*ss),(0,0,0,0));RD=ImageDraw.Draw(R2);lim=99 if km<1300 else 7 if km<3000 else 5 if km<6000 else 3
    X=osm(i)
    if X:
        q=lambda p:sc(px(p,0))
        for kind,p in X[2]:
            big=kind in('motorway','trunk');RD.line(q(p),fill=(255,250,235,235) if big else (250,246,232,190),width=5 if big else 3,joint='curve')
        for p in X[0]:RD.line(q(p),fill=(140,182,206,255),width=5,joint='curve')
        for role,p in X[1]:
            if p[0]==p[-1]:RD.polygon(q(p),fill=(172,204,220,255) if role=='outer' else (214,224,190,255))
    elif i=='ganghwa':pass  # 강어귀라 바다로 이미 그려진다
    elif i in RIVER or i=='berlin':
        if i=='berlin':  # 물은 수평이라 둘레와 높낮이 차이가 없는 넓은 면이 호수다
            l,_=ndimage.label(ndimage.maximum_filter(e,3)-ndimage.minimum_filter(e,3)<.08);c=np.bincount(l.ravel());c[0]=0;w=c[l]>150
        else:
            a,o,lv=RIVER[i];x,y=px([merc(o,a)],0)[0];x,y=int(x),int(y);l,_=ndimage.label((e<=lv));c=np.bincount(l[max(0,y-15):y+16,max(0,x-15):x+16].ravel(),minlength=2);c[0]=0;w=ndimage.binary_opening(l==c.argmax(),iterations=1)
        w=Image.fromarray((w*255).astype(np.uint8)).resize((W*ss,H*ss),Image.BICUBIC);R2.paste((150,192,214,255),(0,0),w)
    elif km>=45 or i=='france':
        for s,p in LAKE:
            if s<=lim:
                for d in(-1,0,1):
                    if near(p,v,d):RD.polygon(sc(px(p,d)),fill=(178,208,222,255))
        for s,p in RIV:
            if s<=lim:
                for d in(-1,0,1):
                    if near(p,v,d):RD.line(sc(px(p,d)),fill=(112,160,190,235),width=int(max(2,5-s//3)) if km<1300 else 3 if s<3 else 2,joint='curve')
    A=np.asarray(R2.resize((W,H),Image.LANCZOS)).copy();A[...,3]=(A[...,3]*(land if wide else 1)).astype(np.uint8);img.alpha_composite(Image.fromarray(A))
    if km>120:
        A=np.asarray(B.resize((W,H),Image.LANCZOS)).copy();
        from PIL import ImageFilter
        inner=np.asarray(Image.fromarray((ne*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)),np.float32)/255
        img.alpha_composite(Image.fromarray(A))
    img.convert('RGB').save(f'{O}/m-{i}.webp',quality=62,method=6)

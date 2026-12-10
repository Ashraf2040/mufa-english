import numpy as np, sys, subprocess

# post768.py - SadTalker full-mode (768x768) post-processing on Colab.
# Usage: python3 post768.py <in.mp4> <ref_face.jpg> <out.mp4>
# Steps: decode frames+audio -> Reinhard color match face region to reference ->
# temporal mouth smoothing + relaxed-part warp + dark parting band (speech-gated) ->
# subtle smile corner lift -> procedural blinks -> encode h264+aac.

inp, ref, outp = sys.argv[1], sys.argv[2], sys.argv[3]
W = H = 768
FPS = 25

raw = subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',inp,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1,H,W,3).astype(np.float32)
n = frames.shape[0]

aud = subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',inp,'-f','s16le','-ar','16000','-ac','1','-'],capture_output=True).stdout
a = np.frombuffer(aud, dtype=np.int16).astype(np.float32)/32768
spf = 640
rms = np.array([np.sqrt((a[i*spf:(i+1)*spf]**2).mean()) if (i+1)*spf <= len(a) else 0.0 for i in range(n)])
rmax = max(rms.max(), 1e-6)
speech = (rms > 0.15*rmax).astype(np.float32)
gate = np.convolve(speech, np.ones(9)/9, mode='same')
gate[:8] = 0; gate[-8:] = 0

# ---- calibration (768x768 full mode) ----
FACE = (270,140,530,470)     # face region for color stats x0,y0,x1,y1
MX0,MY0,MX1,MY1 = 325,340,460,420   # mouth box
LIP = 34                      # lip line row within mouth box (abs ~374)
EYES = [(285,190,370,240,208),(440,190,525,240,208)]  # x0,y0,x1,y1,lid_row
SM = [(300,360,350,400,'L'),(430,360,480,400,'R')]    # smile corner boxes
SMILE_MAX = 2.8
PART_MAX = 4.0
BLINKS = [0.45,0.8,0.9,0.8,0.45]

def feather(h,w,m=10):
    fy=np.ones(h,np.float32); fx=np.ones(w,np.float32)
    r=np.linspace(0,1,m); fy[:m]=r; fy[-m:]=r[::-1]; fx[:m]=r; fx[-m:]=r[::-1]
    return fy[:,None]*fx[None,:]

def smoothstep(x):
    x=np.clip(x,0,1); return x*x*(3-2*x)

# ---- color match (Reinhard per channel on face region) ----
import cv2
refimg = cv2.imread(ref)[:,:,::-1].astype(np.float32)
refimg = cv2.resize(refimg,(W,H))
fx0,fy0,fx1,fy1 = FACE
refreg = refimg[fy0:fy1, fx0:fx1].reshape(-1,3)
rmean, rstd = refreg.mean(0), refreg.std(0)+1e-3
# use median frame's face as source stats
mid = frames[n//2, fy0:fy1, fx0:fx1].reshape(-1,3)
smean, sstd = mid.mean(0), mid.std(0)+1e-3
gain = rstd/sstd; bias = rmean - smean*gain
gain = 0.7*gain + 0.3*1.0   # soften
bias = 0.7*bias
out = frames*gain + bias

# smile ramp
smile = np.zeros(n, np.float32)
t0, t1, t2, t3 = 15, 35, n-45, n-20
for i in range(n):
    if i < t0: smile[i]=0
    elif i < t1: smile[i]=smoothstep((i-t0)/max(1,t1-t0))
    elif i < t2: smile[i]=1
    elif i < t3: smile[i]=1-smoothstep((i-t2)/max(1,t3-t2))

def vshift(box, dy):
    h,w = box.shape[:2]
    ys = np.clip(np.arange(h,dtype=np.float32)-dy,0,h-1)
    y0i=np.floor(ys).astype(int); y1i=np.minimum(y0i+1,h-1); wy=(ys-y0i)[:,None,None]
    return box[y0i]*(1-wy)+box[y1i]*wy

# temporal mouth smoothing (speech-gated)
for t in range(1,n-1):
    if gate[t] > 0.05:
        out[t,MY0:MY1,MX0:MX1] = (0.25*out[t-1,MY0:MY1,MX0:MX1] + 0.5*out[t,MY0:MY1,MX0:MX1] + 0.25*out[t+1,MY0:MY1,MX0:MX1])

mmask = feather(MY1-MY0, MX1-MX0, 10)[:,:,None]
for t in range(n):
    s = float(smile[t]); g = float(gate[t])
    if s > 0.01:
        for (x0,y0,x1,y1,side) in SM:
            box = out[t,y0:y1,x0:x1]; h,w = box.shape[:2]
            xs = np.arange(w,dtype=np.float32)
            fall = ((1-xs/w) if side=='L' else (xs/w))**1.5
            ys = np.arange(h,dtype=np.float32)[:,None].repeat(w,axis=1)
            dy2 = np.clip(ys - (-SMILE_MAX*s*fall[None,:]),0,h-1)
            y0i=np.floor(dy2).astype(int); y1i=np.minimum(y0i+1,h-1); wy=(dy2-y0i)[:,:,None]
            xi=np.arange(w)[None,:]
            sq = box[y0i,xi]*(1-wy)+box[y1i,xi]*wy
            m = feather(h,w,8)[:,:,None]
            out[t,y0:y1,x0:x1] = box*(1-m)+sq*m
    if g > 0.05:
        box = out[t,MY0:MY1,MX0:MX1]; h,w = box.shape[:2]
        rows = np.arange(h,dtype=np.float32)
        dy = np.where(rows > LIP-1, PART_MAX*g*np.clip((rows-LIP+1)/6.0,0,1), 0.0).astype(np.float32)
        sq = vshift(box, dy)
        box2 = box*(1-mmask)+sq*mmask
        br = np.arange(LIP-1, LIP+4)
        band = box2[br]
        lum = band.mean(axis=2,keepdims=True)
        dark = np.clip(lum*0.45 + np.array([25.,12.,18.]),0,255)
        xs = np.arange(w,dtype=np.float32)
        hf = np.clip(1-np.abs(xs-w/2)/(w*0.42),0,1)**1.5
        wr = 0.55*g*hf[None,:,None]*(lum<130)
        box2[br] = band*(1-wr)+dark*wr
        out[t,MY0:MY1,MX0:MX1] = box2

# blinks: every ~3-5s, avoid first/last 10 frames
blink_starts = list(range(60, n-15, 90))
for st in blink_starts:
    for j,amt in enumerate(BLINKS):
        f = st+j
        if f >= n: break
        fr = out[f]
        for (x0,y0,x1,y1,lid) in EYES:
            box = fr[y0:y1,x0:x1]; h,w = box.shape[:2]
            top, bot = lid-y0-4, lid-y0+2
            rows = np.arange(h)
            dy = np.where((rows>=top)&(rows<=bot), amt*14*((rows-top)/max(1,bot-top)), 0.0)
            dy = np.where(rows>bot, amt*14, dy); dy = np.clip(dy,0,None)
            sq = vshift(box, dy)
            m = feather(h,w,8)[:,:,None]
            fr[y0:y1,x0:x1] = box*(1-m)+sq*m
        out[f] = fr

np.clip(out,0,255,out=out)
vid = out.astype(np.uint8).tobytes()
p = subprocess.Popen(['ffmpeg','-nostdin','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',inp,'-map','0:v','-map','1:a','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','medium','-c:a','aac','-b:a','96k','-shortest',outp], stdin=subprocess.PIPE)
p.communicate(vid)
print('WROTE', outp, n, 'frames')

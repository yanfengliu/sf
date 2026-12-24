# Processor time that Microsoft's shader compiler needs for every .hlsl file of a folder, called as the browser calls it: python tools/lib/fxc.py <folder> [processes]. tools/shadertime.mjs writes the files.
import ctypes as C, re, os, sys
from multiprocessing import Pool
D=(sys.argv[1] if len(sys.argv)>1 else '.')+'/'
# A shader that never changes is built before and after every measurement, both counted in cycles of the thread. QUIET is what it takes on a fast core with nothing else to do, so the result is the time on such a core, however busy the computer is.
REF=('float h(float2 p){float3 q=frac(p.xyx*0.1031);q+=dot(q,q.yzx+33.33);return frac((q.x+q.y)*q.z);}float n(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3-2*f);return lerp(lerp(h(i),h(i+float2(1,0)),f.x),lerp(h(i+float2(0,1)),h(i+float2(1,1)),f.x),f.y);}'
 'float4 main(float2 p:TEXCOORD0):SV_TARGET{float a=0;'+''.join(f'if(p.x>{k}.5)a+=n(p*{k}.7+a);else a-=n(p.yx*{k}.3)*n(p+{k});' for k in range(1,15))+'return a;}').encode()
QUIET=0.155
K=C.WinDLL('kernel32'); K.GetCurrentThread.restype=C.c_void_p
def cycles():
    n=C.c_uint64(); K.QueryThreadCycleTime(C.c_void_p(K.GetCurrentThread()),C.byref(n)); return n.value
def build(text):
    code=C.c_void_p(); err=C.c_void_p(); t=cycles(); hr=C.WinDLL('d3dcompiler_47').D3DCompile(text,C.c_size_t(len(text)),None,None,None,b'main',b'ps_5_0',C.c_uint((1<<14)|(1<<15)),C.c_uint(0),C.byref(code),C.byref(err)); return cycles()-t,hr,code,err
def one(f):
    s=open(D+f,encoding='utf8',errors='replace').read()
    v=re.findall(r'^static\s+(nointerpolation\s+)?(\w+) (_v\w+) = \{',s,re.M); out=re.findall(r'^static (\w+) (out_\w+) = ',s,re.M)
    dep='gl_Depth' in s
    if not out: return f'{f[:-5]}\t0\t0\t0'
    ins=''.join(f'  {"nointerpolation " if a or t.startswith(("int","uint")) else ""}{t} {n}_ : TEXCOORD{i};\n' for i,(a,t,n) in enumerate(v))
    o=f'struct PS_INPUT {{ float4 dx_Position : SV_Position;\n{ins} bool f : SV_IsFrontFace; }};\nstruct PS_OUTPUT {{ {"".join(f"{t} o{i} : SV_TARGET{i}; " for i,(t,_) in enumerate(out))}{" float d : SV_Depth;" if dep else ""} }};\nPS_OUTPUT generateOutput() {{ PS_OUTPUT r; {"".join(f"r.o{i} = {n}; " for i,(_,n) in enumerate(out))}{" r.d = gl_Depth;" if dep else ""} return r; }}\n'
    s=s.replace('@@ PIXEL OUTPUT @@',o).replace('@@ PIXEL MAIN PARAMETERS @@','PS_INPUT input').replace('@@ MAIN PROLOGUE @@',''.join(f'{n} = input.{n}_;\n' for a,t,n in v)+('gl_FragCoord = input.dx_Position; ' if 'float4 gl_FragCoord' in s else '')+('gl_FrontFacing = input.f;\n' if 'bool gl_FrontFacing' in s else '\n'))
    d=C.WinDLL('d3dcompiler_47'); before=build(REF)[0]; t,hr,code,err=build(s.encode('utf8')); t*=QUIET*2/(before+build(REF)[0])
    def blob(p):
        vt=C.cast(C.cast(p,C.POINTER(C.c_void_p))[0],C.POINTER(C.c_void_p)); ptr=C.WINFUNCTYPE(C.c_void_p,C.c_void_p)(vt[3])(p); n=C.WINFUNCTYPE(C.c_size_t,C.c_void_p)(vt[4])(p); return C.string_at(ptr,n),ptr,n
    if hr<0: return f'{f[:-5]}\t-1\t0\t0\t'+blob(err)[0].decode(errors='replace').split('\n')[0][-160:]
    _,ptr,n=blob(code); txt=C.c_void_p(); d.D3DDisassemble(C.c_void_p(ptr),C.c_size_t(n),C.c_uint(0),None,C.byref(txt)); a=blob(txt)[0].decode(errors='replace'); m=re.search(r'Approximately (\d+) instruction',a)
    return f'{f[:-5]}\t{t:.2f}\t{m[1] if m else 0}\t{len(re.findall(r"^ *[0-9]*:? *(?:if_|switch)",a,re.M))}'
if __name__=='__main__':
    fs=sorted(os.listdir(D)); n=int(sys.argv[2]) if len(sys.argv)>2 else 4
    with Pool(n) as p:
        for r in p.imap(one,fs): print(r,flush=True)

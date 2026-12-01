import struct, zlib
from pathlib import Path

def make_png(size, maskable=False):
    scale = size
    pad = int(size * .20) if maskable else int(size * .06)
    canvas = bytearray((size * size * 4))
    def setpx(x,y,r,g,b,a=255):
        if 0 <= x < size and 0 <= y < size:
            i=(y*size+x)*4; canvas[i:i+4]=bytes((r,g,b,a))
    for y in range(size):
        for x in range(size):
            setpx(x,y,245,247,250)
    def rect(x0,y0,x1,y1,c):
        for y in range(max(0,y0),min(size,y1)):
            for x in range(max(0,x0),min(size,x1)):
                setpx(x,y,*c)
    rect(pad,pad,size-pad,size-pad,(255,255,255))
    rect(pad,pad+int(size*.08),size-pad,pad+int(size*.11),(37,99,235))
    # rounded visual suggestion: diagonal pen stroke
    for k in range(-int(size*.28), int(size*.30)):
        cx=int(size*.53)+k//2
        cy=int(size*.56)-k
        for dy in range(-int(size*.025),int(size*.025)+1):
            for dx in range(-int(size*.025),int(size*.025)+1):
                setpx(cx+dx,cy+dy,37,99,235)
    raw=bytearray()
    for y in range(size):
        raw.append(0)
        raw.extend(canvas[y*size*4:(y+1)*size*4])
    def chunk(name,data):
        return struct.pack(">I",len(data))+name+data+struct.pack(">I",zlib.crc32(name+data)&0xffffffff)
    data=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",size,size,8,6,0,0,0))+chunk(b"IDAT",zlib.compress(bytes(raw),9))+chunk(b"IEND",b"")
    return data

out=Path(__file__).resolve().parents[1]/"app"/"icons"; out.mkdir(parents=True,exist_ok=True)
(out/"icon-512.png").write_bytes(make_png(512))
(out/"icon-maskable-512.png").write_bytes(make_png(512,True))
(out/"icon-192.png").write_bytes(make_png(192))

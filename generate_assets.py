import os
import zlib
import struct

def make_png(width, height, color):
    # color is (R, G, B)
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0) # filter byte none
        for x in range(width):
            raw_data.extend(color)
    
    compressed = zlib.compress(bytes(raw_data))
    
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    
    # IHDR
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    png.extend(struct.pack('>I', len(ihdr_data)))
    png.extend(b'IHDR')
    png.extend(ihdr_data)
    png.extend(struct.pack('>I', ihdr_crc))
    
    # IDAT
    idat_crc = zlib.crc32(b'IDAT' + compressed)
    png.extend(struct.pack('>I', len(compressed)))
    png.extend(b'IDAT')
    png.extend(compressed)
    png.extend(struct.pack('>I', idat_crc))
    
    # IEND
    iend_crc = zlib.crc32(b'IEND')
    png.extend(struct.pack('>I', 0))
    png.extend(b'IEND')
    png.extend(struct.pack('>I', iend_crc))
    
    return bytes(png)

os.makedirs('assets', exist_ok=True)

# Dark navy background color #10151F -> (16, 21, 31)
navy_png = make_png(512, 512, (16, 21, 31))
with open('assets/icon.png', 'wb') as f:
    f.write(navy_png)

with open('assets/splash-icon.png', 'wb') as f:
    f.write(navy_png)

with open('assets/adaptive-icon.png', 'wb') as f:
    f.write(navy_png)

with open('assets/favicon.png', 'wb') as f:
    f.write(make_png(48, 48, (183, 243, 74)))

print("Assets generated successfully!")

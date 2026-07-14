import zlib
import struct
import collections

def parse_png(filename):
    with open(filename, 'rb') as f:
        if f.read(8) != b'\x89PNG\r\n\x1a\n':
            print("Not a valid PNG file")
            return

        width = 0
        height = 0
        bit_depth = 0
        color_type = 0
        idat_data = b''

        while True:
            chunk_header = f.read(8)
            if len(chunk_header) < 8:
                break
            length, chunk_type = struct.unpack('>I4s', chunk_header)
            content = f.read(length)
            crc = f.read(4)

            if chunk_type == b'IHDR':
                width, height, bit_depth, color_type = struct.unpack('>IIBB', content[:10])
                print(f"IHDR: {width}x{height}, bit_depth={bit_depth}, color_type={color_type}")
            elif chunk_type == b'IDAT':
                idat_data += content
            elif chunk_type == b'IEND':
                break

        if color_type != 6 or bit_depth != 8:
            print("Only 8-bit RGBA PNG files are supported")
            return

        decompressed = zlib.decompress(idat_data)
        
        # Recon (reconstruction) of filtered PNG data
        bytes_per_pixel = 4
        stride = width * bytes_per_pixel
        recon = bytearray(height * stride)
        
        def paeth_predictor(a, b, c):
            p = a + b - c
            pa = abs(p - a)
            pb = abs(p - b)
            pc = abs(p - c)
            if pa <= pb and pa <= pc:
                return a
            elif pb <= pc:
                return b
            else:
                return c

        decomp_idx = 0
        for y in range(height):
            filter_type = decompressed[decomp_idx]
            decomp_idx += 1
            
            for x in range(stride):
                recon_idx = y * stride + x
                filt_val = decompressed[decomp_idx]
                decomp_idx += 1
                
                # left
                a = recon[recon_idx - bytes_per_pixel] if x >= bytes_per_pixel else 0
                # up
                b = recon[recon_idx - stride] if y >= 1 else 0
                # up-left
                c = recon[recon_idx - stride - bytes_per_pixel] if (x >= bytes_per_pixel and y >= 1) else 0
                
                if filter_type == 0: # None
                    recon[recon_idx] = filt_val
                elif filter_type == 1: # Sub
                    recon[recon_idx] = (filt_val + a) & 0xFF
                elif filter_type == 2: # Up
                    recon[recon_idx] = (filt_val + b) & 0xFF
                elif filter_type == 3: # Average
                    recon[recon_idx] = (filt_val + (a + b) // 2) & 0xFF
                elif filter_type == 4: # Paeth
                    recon[recon_idx] = (filt_val + paeth_predictor(a, b, c)) & 0xFF
                else:
                    raise ValueError(f"Unknown filter type: {filter_type}")

        # Count actual colors
        colors = collections.Counter()
        for y in range(height):
            for x in range(width):
                idx = (y * width + x) * 4
                r = recon[idx]
                g = recon[idx+1]
                b = recon[idx+2]
                a = recon[idx+3]
                # Filter out transparent or background pixels (dark background or white)
                if a > 200 and not (r == g == b) and not (r > 240 and g > 240 and b > 240):
                    colors[(r, g, b)] += 1

        print("Most common colors (R, G, B):")
        for color, count in colors.most_common(10):
            hex_color = f"#{color[0]:02x}{color[1]:02x}{color[2]:02x}"
            print(f"Color: {hex_color} (RGB: {color}) - Count: {count}")

if __name__ == '__main__':
    parse_png('d:/RTN-Taxi-App/frontend/public/assets/logo.png')

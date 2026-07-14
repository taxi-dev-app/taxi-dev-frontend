import zlib
import struct
import collections

def parse_png(filename):
    with open(filename, 'rb') as f:
        # Check signature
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
            print("Only 8-bit RGBA PNG files are supported for simple parsing")
            return

        try:
            decompressed = zlib.decompress(idat_data)
        except Exception as e:
            print(f"Failed to decompress IDAT: {e}")
            return

        # RGBA scanlines
        # Each scanline has a filter byte followed by width * 4 bytes of pixel data
        stride = width * 4 + 1
        colors = collections.Counter()
        
        # Sample pixels
        for y in range(0, height, min(5, height)):
            row_start = y * stride
            filter_type = decompressed[row_start]
            # Skip filter adjustments for simple dominant color approximation of solid colors
            for x in range(0, width, min(5, width)):
                idx = row_start + 1 + x * 4
                if idx + 3 < len(decompressed):
                    r = decompressed[idx]
                    g = decompressed[idx+1]
                    b = decompressed[idx+2]
                    a = decompressed[idx+3]
                    # Filter out transparent or black/white pixels to find brand color
                    if a > 200 and not (r == g == b) and not (r > 240 and g > 240 and b > 240):
                        colors[(r, g, b)] += 1

        print("Most common colors (R, G, B):")
        for color, count in colors.most_common(10):
            hex_color = f"#{color[0]:02x}{color[1]:02x}{color[2]:02x}"
            print(f"Color: {hex_color} (RGB: {color}) - Count: {count}")

if __name__ == '__main__':
    parse_png('d:/RTN-Taxi-App/frontend/public/assets/logo.png')

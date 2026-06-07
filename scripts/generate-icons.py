"""Generate PWA icons — simple pixel cat face."""
from PIL import Image, ImageDraw
import os

def draw_pet_icon(size):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = size // 16  # pixel scale
    cx, cy = size // 2, size // 2

    body_color = (255, 159, 243, 255)  # pink
    ear_inner = (255, 200, 250, 255)
    eye_color = (51, 51, 51, 255)
    blush_color = (255, 170, 170, 200)
    mouth_color = (102, 102, 102, 255)

    def px(x, y, color):
        draw.rectangle([x * s, y * s, (x + 1) * s - 1, (y + 1) * s - 1], fill=color)

    # Body
    body = [
        (3, -3), (4, -3), (5, -3),  # top row
        (2, -2), (3, -2), (4, -2), (5, -2), (6, -2),
        (1, -1), (2, -1), (3, -1), (4, -1), (5, -1), (6, -1), (7, -1),
        (1, 0), (2, 0), (3, 0), (4, 0), (5, 0), (6, 0), (7, 0),
        (1, 1), (2, 1), (3, 1), (4, 1), (5, 1), (6, 1), (7, 1),
        (2, 2), (3, 2), (4, 2), (5, 2), (6, 2),
        (3, 3), (4, 3), (5, 3),
    ]

    # Translate body by center
    for (bx, by) in body:
        px(cx // s + bx, cy // s + by, body_color)

    # Belly highlight
    belly = [(cx // s + 3, cy // s), (cx // s + 3, cy // s + 1), (cx // s + 4, cy // s), (cx // s + 4, cy // s + 1)]
    for (bx, by) in belly:
        px(bx, by, (255, 255, 255, 80))

    # Ears
    px(cx // s - 4, cy // s - 5, body_color)
    px(cx // s - 3, cy // s - 5, body_color)
    px(cx // s - 4, cy // s - 4, body_color)
    px(cx // s - 3, cy // s - 4, body_color)
    px(cx // s + 2, cy // s - 5, body_color)
    px(cx // s + 3, cy // s - 5, body_color)
    px(cx // s + 2, cy // s - 4, body_color)
    px(cx // s + 3, cy // s - 4, body_color)

    # Inner ears
    px(cx // s - 3, cy // s - 4, ear_inner)
    px(cx // s + 2, cy // s - 4, ear_inner)

    # Eyes
    px(cx // s - 3, cy // s - 1, eye_color)
    px(cx // s - 2, cy // s - 1, eye_color)
    px(cx // s - 3, cy // s, eye_color)
    px(cx // s - 2, cy // s, eye_color)
    px(cx // s + 1, cy // s - 1, eye_color)
    px(cx // s + 2, cy // s - 1, eye_color)
    px(cx // s + 1, cy // s, eye_color)
    px(cx // s + 2, cy // s, eye_color)

    # Eye shine
    px(cx // s - 2, cy // s - 1, (255, 255, 255, 255))
    px(cx // s + 2, cy // s - 1, (255, 255, 255, 255))

    # Blush
    px(cx // s - 4, cy // s + 1, blush_color)
    px(cx // s + 3, cy // s + 1, blush_color)

    # Mouth
    px(cx // s - 1, cy // s + 2, mouth_color)
    px(cx // s, cy // s + 2, mouth_color)

    # Feet
    px(cx // s - 3, cy // s + 3, body_color)
    px(cx // s - 2, cy // s + 3, body_color)
    px(cx // s - 3, cy // s + 4, body_color)
    px(cx // s - 2, cy // s + 4, body_color)
    px(cx // s + 1, cy // s + 3, body_color)
    px(cx // s + 2, cy // s + 3, body_color)
    px(cx // s + 1, cy // s + 4, body_color)
    px(cx // s + 2, cy // s + 4, body_color)

    return img

os.makedirs('../assets', exist_ok=True)
for size in [192, 512]:
    img = draw_pet_icon(size)
    path = f'../assets/icon-{size}.png'
    img.save(path)
    print(f'Generated {path} ({size}x{size})')
print('Done!')

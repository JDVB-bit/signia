from pathlib import Path
import shutil
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
VIEWS = {
    'innerscene': {'palmar': 'back', 'dorsal': 'palm', 'lateral': 'side', 'three_quarter': 'three_quarter'},
    'mint': {'palmar': 'back', 'dorsal': 'palm', 'lateral': 'side', 'three_quarter': 'three_quarter'},
    'willit': {'palmar': 'palm', 'dorsal': 'back', 'lateral': 'side', 'three_quarter': 'three_quarter'},
}
LABELS = {'palmar': 'Palmar (crease side)', 'dorsal': 'Dorsal (nail side)', 'lateral': 'Lateral', 'three_quarter': 'Three-quarter'}
FONT_PATH = 'C:/Windows/Fonts/arial.ttf'

def main():
    font = ImageFont.truetype(FONT_PATH, 20)
    margin, thumb, header, rowhead = 22, 360, 54, 36
    sheet = Image.new('RGB', (margin + 4 * (thumb + margin), margin + header + 3 * (rowhead + thumb + margin)), '#f4efe5')
    draw = ImageDraw.Draw(sheet)
    for ci, view in enumerate(LABELS):
        draw.text((margin + ci * (thumb + margin), margin), LABELS[view], font=font, fill='#293638')
    for ri, (model, mapping) in enumerate(VIEWS.items()):
        y = margin + header + ri * (rowhead + thumb + margin)
        draw.text((margin, y), model.capitalize(), font=font, fill='#293638')
        y += rowhead
        for ci, view in enumerate(LABELS):
            source = ROOT / f'{model}_{mapping[view]}.png'
            target = ROOT / f'{model}_{view}.png'
            if source != target:
                shutil.copyfile(source, target)
            image = Image.open(target).convert('RGB')
            image.thumbnail((thumb, thumb), Image.Resampling.LANCZOS)
            x = margin + ci * (thumb + margin) + (thumb - image.width) // 2
            sheet.paste(image, (x, y))
    sheet.save(ROOT / 'comparison_all_views.png', quality=95)

    width = 500
    palm = Image.new('RGB', (3 * (width + margin) + margin, 560), '#f4efe5')
    draw = ImageDraw.Draw(palm)
    for i, model in enumerate(VIEWS):
        x = margin + i * (width + margin)
        draw.text((x, 12), f'{model.capitalize()} — palmar', font=font, fill='#293638')
        image = Image.open(ROOT / f'{model}_palmar.png').convert('RGB')
        image.thumbnail((width, width), Image.Resampling.LANCZOS)
        palm.paste(image, (x, 50))
    palm.save(ROOT / 'comparison_palmar.png', quality=95)

if __name__ == '__main__':
    main()

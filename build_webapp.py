"""Tạo webapp.html (bản cho Apps Script) từ index.html: nhúng ảnh trong assets/ thành data URI."""
import base64, re, pathlib
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
def inline(m):
    f = root / m.group(1)
    data = f.read_bytes()
    if f.name == 'logo-lhu-cntt.png':  # logo chỉ hiện cao 42px → thu nhỏ cho nhẹ
        from PIL import Image; import io
        im = Image.open(f); im = im.resize((round(im.width * 96 / im.height), 96), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'PNG'); data = b.getvalue()
    mime = 'image/png' if f.suffix == '.png' else 'image/jpeg'
    return 'src="data:%s;base64,%s"' % (mime, base64.b64encode(data).decode())
html = re.sub(r'src="(assets/[^"]+)"', inline, html)
html = re.sub(r'\s*<link rel="icon"[^>]*>', '', html)
(root / 'webapp.html').write_text(html, encoding='utf-8')
print(len(html))

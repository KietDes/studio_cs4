"""Tạo webapp.html (bản cho Apps Script) từ index.html: nhúng ảnh trong assets/ thành data URI."""
import base64, re, pathlib
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
# Ảnh trình chiếu trong index.html chỉ dành cho GitHub Pages; Web App lấy ảnh từ trang Cấu hình
# → thay bằng 1 ảnh dự phòng nhỏ để webapp.html không nặng.
html = re.sub(r'<!--TRINH-CHIEU-->.*?<!--/TRINH-CHIEU-->',
              '<img class="on" src="assets/studio-phong-vo-cuc.jpg" alt="Phông vô cực trắng của phòng Studio">',
              html, flags=re.S)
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

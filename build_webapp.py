"""Tạo webapp.html (bản cho Apps Script) từ index.html: nhúng ảnh trong assets/ thành data URI."""
import base64, hashlib, re, pathlib, sys
root = pathlib.Path(__file__).parent

# Bản gốc nội dung dùng cho trang tĩnh, chép từ apps-script/NoiDung.gs để chỉ có một nguồn
goc = (root / 'apps-script/NoiDung.gs').read_text(encoding='utf-8')
goc = re.sub(r'^/\*\*.*?\*/\n', '', goc, flags=re.S)
(root / 'he-thong/noi-dung-goc.js').write_text('/* TỰ TẠO từ apps-script/NoiDung.gs bằng build_webapp.py. Đừng sửa file này. */\n(() => {\n' + goc +
    'window.NOI_DUNG_GOC = { muc: NOI_DUNG_DAU, hoiDap: HOI_DAP_DAU, so: ND_SO_GOC };\n})();\n', encoding='utf-8', newline='\n')
# Đóng dấu phiên bản vào link JS, CSS: đưa bản mới lên là máy người dùng lấy ngay, không dùng bản cũ còn nhớ
v = hashlib.sha1(b''.join(f.read_bytes().replace(b'\r\n', b'\n') for f in sorted((root / 'he-thong').iterdir()) if f.suffix in ('.js', '.css'))).hexdigest()[:8]
for t in ('index.html', 'muon/index.html', 'admin/index.html', 'rieng-tu/index.html'):
    f = root / t; cu = f.read_text(encoding='utf-8')
    moi = re.sub(r'((?:src|href)="(?:\.\./)?he-thong/[\w-]+\.(?:js|css))(?:\?v=\w+)?"', r'\1?v=' + v + '"', cu)
    if moi != cu: f.write_text(moi, encoding='utf-8', newline='\n')
if '--noi-dung' in sys.argv:
    sys.exit()

# Từ đây trở xuống ghi đè webapp.html = đổi Web App đang chạy. Chỉ chạy khi đã triển khai apps-script mới.
html = (root / 'index.html').read_text(encoding='utf-8')
# Ảnh trình chiếu trong index.html chỉ dành cho GitHub Pages; Web App lấy ảnh từ trang Cấu hình
# → thay bằng 1 ảnh dự phòng nhỏ để webapp.html không nặng.
html = re.sub(r'(he-thong/[\w-]+\.(?:js|css))\?v=\w+', r'\1', html)
html = html.replace('<script src="he-thong/giao-dien.js"></script>\n', '').replace('<span data-gd-cho></span>', '')   # nút sáng/tối, Việt/Anh chỉ có ở bản GitHub Pages
html = re.sub(r'<!--TRINH-CHIEU-->.*?<!--/TRINH-CHIEU-->',
              '<img class="on" src="assets/studio-phong-vo-cuc.jpg" alt="Phông vô cực trắng của phim trường">',
              html, flags=re.S)
def inline(m):
    f = root / m.group(1)
    data = f.read_bytes()
    if f.name == 'logo-phim-truong.png':  # logo chỉ hiện cao 42px → thu nhỏ cho nhẹ
        from PIL import Image; import io
        im = Image.open(f); im = im.resize((round(im.width * 96 / im.height), 96), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'PNG'); data = b.getvalue()
    mime = 'image/png' if f.suffix == '.png' else 'image/jpeg'
    return 'src="data:%s;base64,%s"' % (mime, base64.b64encode(data).decode())
html = re.sub(r'src="(assets/[^"]+)"', inline, html)
html = re.sub(r'<script src="(he-thong/[^"]+)"></script>', lambda m: '<script>' + (root / m.group(1)).read_text(encoding='utf-8') + '</script>', html)
html = re.sub(r'<link rel="stylesheet" href="(he-thong/[^"]+)">', lambda m: '<style>' + (root / m.group(1)).read_text(encoding='utf-8') + '</style>', html)
html = re.sub(r'\s*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>', '', html)
# Web App chạy trong khung của Google → link sang trang mượn, admin phải là link đầy đủ, mở ở cửa sổ ngoài
html = re.sub(r'href="((?:muon|admin|rieng-tu)/[^"]*)"', r'href="https://kietdes.github.io/studio_cs4/\1" target="_top"', html)
(root / 'webapp.html').write_text(html, encoding='utf-8')
print(len(html))

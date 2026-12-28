"""Tạo bản PDF nội quy (A3) và mã QR từ apps-script/NoiDung.gs. Cần Chrome và opencv-python."""
import pathlib, re, subprocess, sys, tempfile, cv2, numpy as np
root = pathlib.Path(__file__).parent.resolve()
subprocess.run([sys.executable, str(root / 'build_webapp.py'), '--noi-dung'], check=True)
pb = re.search(r"phienBan: '([^']+)'", (root / 'apps-script/NoiDung.gs').read_text(encoding='utf-8')).group(1)
qr = cv2.QRCodeEncoder_create().encode('https://kietdes.github.io/studio_cs4/muon/#huong-dan/noi-quy')
qr = cv2.resize(cv2.copyMakeBorder(qr, 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=255), None, fx=12, fy=12, interpolation=cv2.INTER_NEAREST)
(root / 'assets/qr-xac-nhan-noi-quy.png').write_bytes(cv2.imencode('.png', qr)[1].tobytes())
ra = root / 'tai-lieu/phim-truong' / f'Nội quy phòng Studio v{pb}.pdf'
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    subprocess.run([r'C:\Program Files\Google\Chrome\Application\chrome.exe', '--headless=new', '--disable-gpu', f'--user-data-dir={t}', '--no-pdf-header-footer',
                    '--virtual-time-budget=8000', f'--print-to-pdf={ra}', (root / 'tai-lieu/phim-truong/ban-in.html').as_uri()], check=True, capture_output=True)
print(ra.name, ra.stat().st_size)

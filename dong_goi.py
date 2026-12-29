"""Đóng gói cả hệ thống thành du-lieu/goi-cai-dat/studio_cs4-<ngày>.zip để cài ở tài khoản khác (xem CAI-DAT-MOI.md).
Không đưa vào gói: dữ liệu người mượn, bản sao lưu, ảnh lúc trả, góp ý, lối tắt Drive."""
import datetime, pathlib, re, sys, zipfile
goc = pathlib.Path(__file__).parent
BO = ('.git/', '.claude/', 'du-lieu/', 'tai-lieu/thiet-bi/', 'tai-lieu/video/nguon/', 'Feedback/')
GIU = ('du-lieu/anh-thiet-bi/',)
DUOI_BO = {'.gsheet', '.gform', '.gdoc', '.pyc'}
KHOA = re.compile(rb'sk-ant-[\w-]{20,}|AIza[\w-]{30,}|GOCSPX-[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_\w{30,}')
ds = []
for f in sorted(goc.rglob('*')):
    ten = f.relative_to(goc).as_posix()
    if not f.is_file() or f.suffix in DUOI_BO or f.name == 'desktop.ini' or (ten.startswith(BO) and not ten.startswith(GIU)): continue
    if f.suffix not in ('.mp4', '.jpg', '.png', '.webp', '.pdf') and KHOA.search(f.read_bytes()): sys.exit('Dừng: có khóa bí mật trong ' + ten)
    ds.append((f, ten))
ra = goc / 'du-lieu/goi-cai-dat'; ra.mkdir(parents=True, exist_ok=True)
z = ra / f'studio_cs4-{datetime.date.today():%Y-%m-%d}.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as g:
    for f, ten in ds: g.write(f, 'studio_cs4/' + ten)
print(z.name, len(ds), 'tệp,', round(z.stat().st_size / 1e6, 1), 'MB')

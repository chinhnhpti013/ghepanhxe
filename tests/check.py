# -*- coding: utf-8 -*-
"""Trích các khối <script> nội tuyến của index.html ra file rời để node --check,
báo tên khai báo top-level bị trùng giữa các khối (các <script> cổ điển dùng
chung một phạm vi toàn cục nên khai lại là lỗi), và soát các hằng THIẾT KẾ PDF
phải khớp nhau giữa index.html và ghep_anh.py."""
import io, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
IDX = os.path.join(ROOT, 'index.html')
PY  = os.path.join(ROOT, 'ghep_anh.py')
OUT = os.path.join(HERE, '.out', 'blocks')
os.makedirs(OUT, exist_ok=True)
s = io.open(IDX, encoding='utf-8').read()

blocks = []
for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S):
    line = s.count('\n', 0, m.start(1)) + 1
    blocks.append((line, m.group(1)))

print('so khoi script noi tuyen:', len(blocks))
decl = {}
dup = []
for i, (line, code) in enumerate(blocks):
    p = os.path.join(OUT, 'b%02d.js' % i)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(code)
    print('  b%02d.js  dong %d  %d ky tu' % (i, line, len(code)))
    for dm in re.finditer(r'^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)',
                          code, re.M):
        name = dm.group(1)
        if name in decl and decl[name] != i:
            dup.append((name, decl[name], i))
        decl.setdefault(name, i)

# Chạy node --check cho từng khối. Trước đây bước này chỉ được NÊU trong chú thích
# và phải gõ tay, nên một chuỗi bị xuống dòng giữa chừng vẫn lọt qua cả bộ kiểm.
node = shutil.which('node')
if not node:
    print('\n(khong thay node — bo qua buoc node --check)')
else:
    bad = []
    for i, _ in enumerate(blocks):
        f = os.path.join(OUT, 'b%02d.js' % i)
        r = subprocess.run([node, '--check', f], capture_output=True, text=True)
        if r.returncode:
            bad.append((i, (r.stderr or r.stdout).strip().splitlines()))
    if bad:
        print('\n!! LOI CU PHAP JavaScript:')
        for i, lines in bad:
            print('   b%02d.js' % i)
            for ln in lines[:6]:
                print('      ' + ln)
        sys.exit(1)
    print('node --check: %d khoi deu dung cu phap.' % len(blocks))

if dup:
    print('\n!! TEN KHAI BAO TRUNG giua cac khoi script:')
    for n, a, b in dup:
        print('   %-22s b%02d <-> b%02d' % (n, a, b))
    sys.exit(1)
print('\nkhong co ten top-level trung giua cac khoi.')


# ── Hằng thiết kế PDF phải khớp giữa web app và luồng Python ──────────────────
#  Bản ảnh xuất ra từ hai bên phải giống hệt nhau; CLAUDE.md ghi rõ các hằng này
#  "tồn tại 2 nơi và phải luôn khớp". Soát bằng regex, không nạp module (ghep_anh
#  cần Pillow/reportlab, mà bộ check thì phải chạy được trên máy trần).
pysrc = io.open(PY, encoding='utf-8').read()

def grab(src, pat, what):
    m = re.search(pat, src, re.M)
    if not m:
        print('!! khong doc duoc %s' % what)
        sys.exit(1)
    return m.group(1).strip()

PAIRS = [
    ('co chu chan trang',
     r'FOOTER_FS:\s*([0-9*/ .]+),',          r'^FOOTER_FS\s*=\s*([0-9*/ .]+)$',  'num'),
    ('do nghieng chan trang',
     r'FOOT_SKEW:\s*([0-9.]+)',               r'^FOOT_SKEW_DEG\s*=\s*([0-9.]+)',   'num'),
    ('dia chi trang web',
     r"const SITE_URL\s*=\s*'([^']+)'",       r'^SITE_URL\s*=\s*"([^"]+)"',        'txt'),
]

print('\nhang thiet ke PDF dung chung (index.html <-> ghep_anh.py):')
bad = 0
for what, rw, rp, kind in PAIRS:
    a = grab(s, rw, what + ' (index.html)')
    b = grab(pysrc, rp, what + ' (ghep_anh.py)')
    if kind == 'num':
        ok = abs(eval(a) - eval(b)) < 1e-9
        shown = '%s = %.4f' % (a, eval(a))
    else:
        ok = a == b
        shown = a
    print('  %-24s %-28s %s' % (what, shown, 'khop' if ok else '!! LECH: ' + b))
    if not ok:
        bad += 1
if bad:
    print('\n!! %d hang KHONG khop giua index.html va ghep_anh.py' % bad)
    sys.exit(1)

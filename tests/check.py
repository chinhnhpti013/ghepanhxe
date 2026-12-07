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

#  Bề ngang / chiều cao đong bằng mm ở cả hai bên, nên so thẳng con số mm.
#  Tên hằng hai bên KHÁC nhau ở vài chỗ (LOGO <-> LOGO_SIZE_MM, LINE_SP <->
#  HEAD_LINE_SP) — đó là lý do bảng này phải ghi rõ từng cặp.
PAIRS = [
    ('co chu chan trang',
     r'(?<![A-Z_])FOOTER_FS:\s*([0-9*/ .]+),',          r'^FOOTER_FS\s*=\s*([0-9*/ .]+)$',  'num'),
    ('do nghieng chan trang',
     r'(?<![A-Z_])FOOT_SKEW:\s*([0-9.]+)',               r'^FOOT_SKEW_DEG\s*=\s*([0-9.]+)',   'num'),
    ('dia chi trang web',
     r"const SITE_URL\s*=\s*'([^']+)'",       r'^SITE_URL\s*=\s*"([^"]+)"',        'txt'),
    # ── Bố cục trang bản ảnh (mm, trừ HEAD_PAD/LINE_SP tính bằng point) ──
    ('le trang',
     r'(?<![A-Z_])MARGIN:\s*([0-9.]+)\s*\*\s*MM',        r'^MARGIN_MM\s*=\s*([0-9.]+)',       'num'),
    ('cao header',
     r'(?<![A-Z_])HEADER_H:\s*([0-9.]+)\s*\*\s*MM',      r'^HEADER_H_MM\s*=\s*([0-9.]+)',     'num'),
    ('header -> anh',
     r'(?<![A-Z_])HEADER_GAP:\s*([0-9.]+)\s*\*\s*MM',    r'^HEADER_GAP_MM\s*=\s*([0-9.]+)',   'num'),
    ('cao chan trang',
     r'(?<![A-Z_])FOOTER_H:\s*([0-9.]+)\s*\*\s*MM',      r'^FOOTER_H_MM\s*=\s*([0-9.]+)',     'num'),
    ('cao chu thich',
     r'(?<![A-Z_])CAPTION_H:\s*([0-9.]+)\s*\*\s*MM',     r'^CAPTION_H_MM\s*=\s*([0-9.]+)',    'num'),
    ('khoang cach o anh',
     r'(?<![A-Z_])GAP:\s*([0-9.]+)\s*\*\s*MM',           r'^GAP_MM\s*=\s*([0-9.]+)',          'num'),
    ('co logo',
     r'(?<![A-Z_])LOGO:\s*([0-9.]+)\s*\*\s*MM',          r'^LOGO_SIZE_MM\s*=\s*([0-9.]+)',    'num'),
    ('logo -> chu tieu de',
     r'(?<![A-Z_])HEAD_X:\s*([0-9.]+)\s*\*\s*MM',        r'^HEAD_X_MM\s*=\s*([0-9.]+)',       'num'),
    ('2 doan cung dong header',
     r'(?<![A-Z_])SEG_GAP:\s*([0-9.]+)\s*\*\s*MM',       r'^HEAD_SEG_MM\s*=\s*([0-9.]+)',     'num'),
    ('chua tren/duoi khoi chu',
     r'(?<![A-Z_])HEAD_PAD:\s*([0-9.]+)',                 r'^HEAD_PAD\s*=\s*([0-9.]+)',        'num'),
    ('gian dong header',
     r'(?<![A-Z_])LINE_SP:\s*([0-9.]+)',                  r'^HEAD_LINE_SP\s*=\s*([0-9.]+)',    'num'),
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


# ── Bảng tra cứu phải khớp giữa web app và luồng Python ──────────────────────
#  Khác PAIRS ở trên: đây là bảng nhiều dòng, lệch một dòng là bản ảnh hai bên
#  ra số trang khác nhau. Chuẩn hóa cả hai bên về cùng một cấu trúc Python rồi so.
print('\nbang tra cuu dung chung (index.html <-> ghep_anh.py):')
tb_bad = 0

def report(what, a, b):
    global tb_bad
    if a == b:
        print('  %-26s khop  (%s muc)' % (what, len(a) if hasattr(a, '__len__') else 1))
    else:
        tb_bad += 1
        print('  %-26s !! LECH' % what)
        print('       index.html  : %r' % (a,))
        print('       ghep_anh.py : %r' % (b,))

# 1) GRID — so anh/trang -> (cols, rows), cho ca 2 kho giay
def grid_web(src):
    blk = re.search(r'const GRID = \{(.*?)\n\};', src, re.S).group(1)
    out = {}
    for lay in ('doc', 'ngang'):
        seg = re.search(lay + r'\s*:\s*\{(.*?)\}', blk, re.S).group(1)
        out[lay] = {int(k): (int(c), int(r))
                    for k, c, r in re.findall(r'(\d+)\s*:\s*\[\s*(\d+)\s*,\s*(\d+)\s*\]', seg)}
    return out

def grid_py(src):
    blk = re.search(r'^GRID = \{(.*?)^\}', src, re.S | re.M).group(1)
    out = {}
    for lay in ('doc', 'ngang'):
        seg = re.search(r'"' + lay + r'"\s*:\s*\{(.*?)\}', blk, re.S).group(1)
        out[lay] = {int(k): (int(c), int(r))
                    for k, c, r in re.findall(r'(\d+)\s*:\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)', seg)}
    return out

report('GRID (so anh -> luoi)', grid_web(s), grid_py(pysrc))

# 2) PERPAGE_DEFAULT
def perpage(src, q):
    blk = re.search(r'PERPAGE_DEFAULT\s*=\s*\{(.*?)\}', src, re.S).group(1)
    return {m[0]: int(m[1]) for m in re.findall(q + r'\s*:\s*(\d+)', blk)}
report('PERPAGE_DEFAULT',
       perpage(s, r'(doc|ngang)'), perpage(pysrc, r'"(doc|ngang)"'))

# 3) GIAYTO_RULES + GIAYTO_BIG — bo cuc tu dong theo tien to
rules_web = [(int(a), int(b), int(c), d, int(e)) for a, b, c, d, e in re.findall(
    r"maj:\s*(\d+),\s*lo:\s*(\d+),\s*hi:\s*(\d+),\s*lay:\s*'(\w+)',\s*per:\s*(\d+)", s)]
rules_py = [(int(a), int(b), int(c), d, int(e)) for a, b, c, d, e in re.findall(
    r'\(\s*(\d+),\s*(\d+),\s*(\d+),\s*"(\w+)",\s*(\d+),', pysrc)]
report('GIAYTO_RULES', rules_web, rules_py)

big_web = re.search(r"GIAYTO_BIG\s*=\s*\{\s*lay:\s*'(\w+)',\s*per:\s*(\d+)", s)
big_py = re.search(r'GIAYTO_BIG\s*=\s*\(\s*"(\w+)",\s*(\d+)', pysrc)
report('GIAYTO_BIG',
       (big_web.group(1), int(big_web.group(2))),
       (big_py.group(1), int(big_py.group(2))))

# 4) Ten file PDF + tieu de header theo kieu ban anh
def jsmap(src, name):
    blk = re.search(r'const ' + name + r' = \{(.*?)\n\};', src, re.S).group(1)
    return dict(re.findall(r"(\w+)\s*:\s*'([^']*)'", blk))

def pymap(src, name):
    blk = re.search(r'^' + name + r' = \{(.*?)^\}', src, re.S | re.M).group(1)
    return dict(re.findall(r'"(\w+)"\s*:\s*"([^"]*)"', blk))

report('ten file PDF', jsmap(s, 'PDF_NAME'), pymap(pysrc, 'PDF_NAME_MAP'))
report('tieu de header', jsmap(s, 'LOAI_MAP'), pymap(pysrc, 'LOAI_GD_MAP'))

if tb_bad:
    print('\n!! %d bang KHONG khop giua index.html va ghep_anh.py' % tb_bad)
    sys.exit(1)


# ── Mau IN RA PDF phai khop o ca 5 cho ───────────────────────────────────────
#  Token --print (giao dien) · 3 hang so trong CSS cua trang A4 xem truoc ·
#  BLUE() cua pdf-lib · BLUE_HEADER/BLUE_CAPTION cua reportlab. CLAUDE.md ghi ro
#  "4 noi va phai luon khop nhau"; xem truoc co 3 rule nen thuc te la 5 cho.
print('\nmau in ra PDF (--print / preview A4 / BLUE() / reportlab):')
tok = re.search(r'--print:\s*(#[0-9A-Fa-f]{6})', s).group(1).upper()
css = [m.upper() for m in re.findall(
    r'\.(?:pvh|pv-cap)\{background:(#[0-9A-Fa-f]{6})|\.pvf \.pn\{color:(#[0-9A-Fa-f]{6})', s)
    for m in m if m]
rgb = re.search(r'const BLUE\s*=\s*\(\)\s*=>\s*PDFLib\.rgb\(\s*(\d+)/255,\s*(\d+)/255,\s*(\d+)/255', s)
blue_js = '#%02X%02X%02X' % tuple(int(g) for g in rgb.groups())
py_cols = [c.upper() for c in re.findall(
    r'BLUE_(?:HEADER|CAPTION)\s*=\s*colors\.HexColor\("(#[0-9A-Fa-f]{6})"\)', pysrc)]

found = {'--print': tok, 'BLUE() pdf-lib': blue_js}
for i, c in enumerate(css):
    found['preview A4 #%d' % (i + 1)] = c
for i, c in enumerate(py_cols):
    found['reportlab #%d' % (i + 1)] = c
if len(css) != 3 or len(py_cols) != 2:
    print('  !! khong doc du 5 cho (preview=%d, reportlab=%d)' % (len(css), len(py_cols)))
    sys.exit(1)
for k, v in found.items():
    print('  %-20s %s' % (k, v))
if len(set(found.values())) != 1:
    print('\n!! mau in KHONG khop nhau giua cac noi tren')
    sys.exit(1)
print('  => ca %d cho deu la %s' % (len(found), tok))

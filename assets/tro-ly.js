/* ══════════════════════════════════════════════════════════════════════════════
   TRỢ LÝ HƯỚNG DẪN (chatbot)  —  assets/tro-ly.js
   ──────────────────────────────────────────────────────────────────────────────
   Nạp bằng MỘT dòng duy nhất trong trang:

       <script src="assets/tro-ly.js" defer></script>

   Nó tự nạp assets/tro-ly.css và assets/tro-ly-kb.js (kho hỏi đáp) rồi dựng
   bong bóng nổi ở góc dưới-phải. Trang chat toàn màn hình tro-ly.html đặt
   window.TL_PAGE = '#id-vùng-chứa' TRƯỚC khi nạp file này, lúc đó không có
   bong bóng mà bảng chat được gắn thẳng vào vùng chứa đó.

   ⚠️ KHÔNG dùng thư viện ngoài — đúng quy tắc của dự án. Đọc/nghe tiếng dùng
   speechSynthesis và SpeechRecognition có sẵn của trình duyệt (thiếu thì nút
   tự ẩn), không phải thư viện.

   ⚠️ KHÔNG gọi ra internet: câu hỏi của người dùng chỉ được so với kho hỏi đáp
   nằm ngay trong trang. Đừng thêm nhánh gọi API — repo này là repo công khai và
   app cam kết dữ liệu không rời khỏi máy.

   Mọi tên trong file mang tiền tố tl / TL.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* Tăng số này mỗi lần sửa kho hỏi đáp đáng kể → chấm cam nhắc lại trên bong bóng */
const TL_BUILD = '2026-12-08.1';
const TL_SEEN  = 'pti_tl_seen';
const TL_VOICE = 'pti_tl_voice';
/* Máy Windows mặc định KHÔNG có giọng tiếng Việt. Lúc đó speechSynthesis vẫn đọc,
   nhưng bằng giọng tiếng Anh nên mọi dấu đều sai. Nói thẳng ra và chỉ đường cài,
   thay vì để người dùng tưởng ứng dụng hỏng. */
const TL_VI_NOTE =
  '⚠️ <b>Máy chưa có giọng tiếng Việt</b> — vẫn đọc được nhưng phát âm sẽ sai. ' +
  'Windows: <b>Cài đặt → Thời gian &amp; ngôn ngữ → Giọng nói → Thêm giọng tiếng Việt</b>.';

/* Đường dẫn thư mục của chính file này — nhờ vậy nạp được từ trang nằm ở thư
   mục khác, và không phải sửa gì khi đổi tên thư mục assets. */
const TL_BASE = (function () {
  try {
    const s = document.currentScript && document.currentScript.src;
    if (s) return s.replace(/[^/]*$/, '');
  } catch (e) {}
  return 'assets/';
})();

/* ══════════════════════════════════════════════════════════════════════════════
   ① LINH VẬT — SVG NỀN TRONG SUỐT
   ──────────────────────────────────────────────────────────────────────────────
   Cố ý vẽ bằng SVG trong mã chứ không dùng file ảnh:
     · nền TRONG SUỐT thật (không có hình chữ nhật nền nào), nên nó nổi trên mọi
       nền — trang sáng, trang tối, ảnh xem trước — mà không có viền hộp;
     · không thêm một lượt tải file nào, và không hỏng khi mở bằng file://;
     · đổi màu theo sáng/tối được, vì màu lấy từ currentColor và token.
   ══════════════════════════════════════════════════════════════════════════════ */
function tlBotSvg(cls) {
  return '<svg class="tl-bot ' + (cls || '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
    '<defs>' +
      '<linearGradient id="tlG1" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#4E9BE8"/><stop offset="1" stop-color="#1565C0"/>' +
      '</linearGradient>' +
    '</defs>' +
    /* ăng-ten */
    '<path d="M32 6v5" stroke="#1565C0" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
    '<circle cx="32" cy="5" r="3.1" fill="#F2C86A"/>' +
    /* đầu */
    '<rect x="11" y="11" width="42" height="33" rx="11" fill="url(#tlG1)"/>' +
    /* kính bảo hộ / màn mặt */
    '<rect x="16.5" y="18" width="31" height="17" rx="8.5" fill="#0C2E52" opacity=".92"/>' +
    /* hai mắt */
    '<circle cx="25" cy="26.5" r="3.5" fill="#7FE3F5"/>' +
    '<circle cx="39" cy="26.5" r="3.5" fill="#7FE3F5"/>' +
    '<circle cx="26.1" cy="25.3" r="1.2" fill="#fff"/>' +
    '<circle cx="40.1" cy="25.3" r="1.2" fill="#fff"/>' +
    /* tai */
    '<rect x="7"  y="23" width="4" height="10" rx="2" fill="#1565C0"/>' +
    '<rect x="53" y="23" width="4" height="10" rx="2" fill="#1565C0"/>' +
    /* cổ + vai */
    '<path d="M27 44h10v3h-10z" fill="#0D47A1"/>' +
    '<path d="M16 58c0-7.2 7.2-11 16-11s16 3.8 16 11z" fill="#1976D2"/>' +
    /* bảng kẹp giấy — đây là trợ lý GIÁM ĐỊNH, không phải robot chung */
    '<rect x="37" y="46" width="15" height="17" rx="2.2" fill="#FFFCF2" stroke="#0D47A1" stroke-width="1.6"/>' +
    '<rect x="42" y="44.4" width="5" height="3.2" rx="1.1" fill="#F2C86A" stroke="#0D47A1" stroke-width="1.1"/>' +
    '<path d="M40 52.5h9M40 56h9M40 59.5h5.5" stroke="#1565C0" stroke-width="1.5" stroke-linecap="round"/>' +
  '</svg>';
}

/* ══════════════════════════════════════════════════════════════════════════════
   ② CHUẨN HÓA CHỮ TIẾNG VIỆT
   ══════════════════════════════════════════════════════════════════════════════ */
/** Bỏ dấu + hạ chữ thường + bỏ ký tự không phải chữ/số. CHỈ để so khớp, không
 *  để hiển thị. 'đ' không tách dấu được bằng NFD nên phải đổi riêng. */
function tlKey(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

let _tlStop = null;
function tlStop() {
  if (!_tlStop) _tlStop = new Set((window.TL_KB && window.TL_KB.boqua) || []);
  return _tlStop;
}

/** Chuỗi → mảng từ đã bỏ dấu, bỏ những từ có trong mọi câu hỏi. */
function tlTok(s) {
  const st = tlStop();
  return tlKey(s).split(' ').filter(w => w && !st.has(w));
}

/* ── Từ đồng nghĩa = KHÁI NIỆM, không phải thêm từ khóa ─────────────────────
   Bản đầu cộng MỌI từ của nhóm đồng nghĩa vào câu hỏi (có hạ trọng số). Nó sai
   hẳn: nhóm nào cũng 4–6 cụm, nên một câu 3 từ phình thành 20 từ chung chung
   ('file', 'anh', 'du lieu'…) rồi những mục có câu trả lời DÀI thắng mọi câu
   hỏi. Đo thật: "tách pdf" và "xoay ảnh" đều ra mục *Ảnh của tôi có bị tải lên
   mạng không*.

   Nay một nhóm được coi là MỘT KHÁI NIỆM: câu hỏi và mục cùng chạm vào nhóm nào
   thì mục đó được **một khoản thưởng có hạn** (TL_CON_TK / TL_CON_A), còn túi từ
   khóa giữ đúng những từ người dùng tự gõ. Khớp khái niệm vì vậy chỉ xoay thứ
   tự giữa các mục đã liên quan, không tự dựng được quan hệ từ con số không.    */
const TL_CON_TK = 2.2;   // khái niệm xuất hiện ở câu hỏi / cách hỏi khác của mục
const TL_CON_A  = 0.7;   // khái niệm chỉ xuất hiện trong phần trả lời

let _tlSynIdx = null;
function tlSynIdx() {
  if (_tlSynIdx) return _tlSynIdx;
  _tlSynIdx = ((window.TL_KB && window.TL_KB.tudien) || [])
    .map(g => g.map(p => tlKey(p)).filter(Boolean));
  return _tlSynIdx;
}

/** Chuỗi đã bỏ dấu có chứa cụm c đứng trọn từ không? */
function tlCoCum(key, c) {
  if (!c) return false;
  return key === c || (' ' + key + ' ').indexOf(' ' + c + ' ') >= 0;
}

/** Chuỗi → tập chỉ số nhóm đồng nghĩa mà nó chạm tới. */
function tlKhaiNiem(s) {
  const key = tlKey(s), out = new Set();
  const gs = tlSynIdx();
  for (let i = 0; i < gs.length; i++)
    for (const c of gs[i]) if (tlCoCum(key, c)) { out.add(i); break; }
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════════
   ③ BỘ TÌM KIẾM — BM25F ba trường + thưởng cho khớp cụm
   ──────────────────────────────────────────────────────────────────────────────
   Ba trường của một mục có vai trò rất khác nhau, nên phải cân riêng:
     t (câu hỏi chính) · k (các cách hỏi khác — nguồn chính để dò trúng) ·
     a (câu trả lời — dài, nên chỉ để vớt những câu hỏi dùng từ trong bài)
   ══════════════════════════════════════════════════════════════════════════════ */
const TL_FW = { t: 3.4, k: 4.2, a: 1.0 };   // trọng số từng trường
const TL_B  = 0.60;                          // mức chuẩn hóa theo độ dài
const TL_K1 = 1.30;

let _tlIdx = null;

function tlIndex() {
  if (_tlIdx) return _tlIdx;
  const muc = (window.TL_KB && window.TL_KB.muc) || [];
  const docs = [], df = new Map(), sum = { t: 0, k: 0, a: 0 };

  for (const m of muc) {
    const d = { m: m, tf: { t: new Map(), k: new Map(), a: new Map() }, len: {}, key: {}, all: new Set() };
    d.conTK = tlKhaiNiem(m.t + ' · ' + m.k);
    d.conA  = tlKhaiNiem(m.a);
    for (const f of ['t', 'k', 'a']) {
      const toks = tlTok(m[f]);
      d.len[f] = toks.length || 1;
      sum[f] += d.len[f];
      for (const w of toks) {
        d.tf[f].set(w, (d.tf[f].get(w) || 0) + 1);
        d.all.add(w);
      }
      d.key[f] = tlKey(m[f]);
    }
    /* mỗi cách hỏi trong k là một CỤM riêng — khớp trọn một cụm là dấu hiệu
       mạnh nhất có thể, mạnh hơn mọi phép đếm từ */
    d.alias = String(m.k || '').split('·').map(x => tlKey(x)).filter(x => x.length > 3);
    for (const w of d.all) df.set(w, (df.get(w) || 0) + 1);
    docs.push(d);
  }

  const N = docs.length || 1;
  _tlIdx = {
    docs: docs, N: N, df: df,
    avg: { t: sum.t / N, k: sum.k / N, a: sum.a / N },
    idf: w => {
      const n = df.get(w) || 0;
      return Math.log(1 + (N - n + 0.5) / (n + 0.5));
    }
  };
  return _tlIdx;
}

/** Điểm của một mục với một câu hỏi đã tách từ + đã rút khái niệm. */
function tlScore(d, qs, key, con, ix) {
  let s = 0;
  for (const w of qs) {
    let wtf = 0;
    for (const f of ['t', 'k', 'a']) {
      const tf = d.tf[f].get(w);
      if (!tf) continue;
      wtf += TL_FW[f] * tf / (1 - TL_B + TL_B * d.len[f] / (ix.avg[f] || 1));
    }
    if (wtf) s += ix.idf(w) * wtf / (TL_K1 + wtf);
  }

  /* ── thưởng khái niệm, CÓ TRẦN ──
     Một câu dài chạm vào 3–4 nhóm ("quét giấy tờ mất con dấu đỏ" chạm quét ·
     giấy tờ · dấu), và mục giới thiệu chung của màn hình thì nhắc đủ cả ba nên
     ăn trọn khoản thưởng, vượt cả mục trả lời đúng. Trần = hai khái niệm. */
  let bonus = 0;
  for (const i of con) bonus += d.conTK.has(i) ? TL_CON_TK : (d.conA.has(i) ? TL_CON_A : 0);
  s += Math.min(bonus, 2 * TL_CON_TK);
  if (!s) return 0;

  /* ── thưởng khớp cụm ── */
  if (key.length > 3) {
    if (d.key.t.indexOf(key) >= 0) s += 3.2;                 // câu hỏi chứa trọn câu người dùng gõ
    /* Cụm càng dài thì càng riêng: "mất con dấu" (3 từ) là dấu hiệu mạnh hơn
       "xoay ảnh" (2 từ) nhiều, nên thưởng theo SỐ TỪ chứ không một mức chung. */
    let best = 0;
    for (const al of d.alias) if (key.indexOf(al) >= 0)
      best = Math.max(best, Math.min(4.6, 1.2 + 0.9 * al.split(' ').length));
    s += best;
    for (const al of d.alias) if (al.indexOf(key) >= 0) { s += 1.6; break; }
  }
  /* hai từ đi liền nhau cũng đi liền trong câu hỏi / cách hỏi khác */
  for (let i = 0; i + 1 < qs.length; i++) {
    const bi = qs[i] + ' ' + qs[i + 1];
    if (d.key.t.indexOf(bi) >= 0 || d.key.k.indexOf(bi) >= 0) s += 1.15;
  }
  return s;
}

/**
 * Tìm trong kho.
 * @param {string} q    câu hỏi của người dùng
 * @param {object} opt  { mh: lọc theo mảng, n: số kết quả }
 * @returns {{kq:Array<{m,diem,cov}>, chac:boolean}}
 *          chac = có tin được kết quả đầu hay không (xem TL_MIN / TL_COV)
 */
const TL_MIN = 1.15;   // điểm sàn của kết quả đầu
/* Tỉ lệ từ người dùng tự gõ phải xuất hiện trong mục. 0,45 chứ không phải 0,30:
   ở 0,30 thì "giá vàng hôm nay" khớp đúng một từ ('hôm') với mục *Điền ngày
   giám định* và app trả lời chắc nịch một câu ngoài phạm vi. Thà nói "chưa chắc"
   rồi mời vài mục gần nhất — đây là hướng dẫn nghiệp vụ, đoán sai tai hơn. */
const TL_COV = 0.45;

function tlTim(q, opt) {
  opt = opt || {};
  const ix = tlIndex();
  const key = tlKey(q);
  const qs = tlTok(q);
  const con = tlKhaiNiem(q);
  if (!qs.length && !con.size) return { kq: [], chac: false };

  const out = [];
  for (const d of ix.docs) {
    if (opt.mh && d.m.mh !== opt.mh) continue;
    const s = tlScore(d, qs, key, con, ix);
    if (s <= 0) continue;
    const hit = qs.filter(w => d.all.has(w)).length;
    out.push({ m: d.m, diem: s, cov: qs.length ? hit / qs.length : 1 });
  }
  out.sort((a, b) => b.diem - a.diem || a.m.id.localeCompare(b.m.id));
  const kq = out.slice(0, opt.n || 5);
  const chac = !!kq.length && kq[0].diem >= TL_MIN && kq[0].cov >= TL_COV;
  return { kq: kq, chac: chac };
}

function tlMucId(id) {
  const muc = (window.TL_KB && window.TL_KB.muc) || [];
  for (const m of muc) if (m.id === id) return m;
  return null;
}
function tlBaiId(id) {
  const bai = (window.TL_KB && window.TL_KB.bai) || [];
  for (const b of bai) if (b.id === id) return b;
  return null;
}
function tlMangTen(mh) {
  const g = ((window.TL_KB && window.TL_KB.mang) || []).find(x => x.id === mh);
  return g ? g.ico + ' ' + g.t : '';
}

/* ══════════════════════════════════════════════════════════════════════════════
   ④ MARKDOWN-LITE → HTML
   ──────────────────────────────────────────────────────────────────────────────
   Chỉ đúng những thứ kho hỏi đáp dùng tới. Chữ được ESCAPE TRƯỚC, nên không có
   đường nào cho thẻ HTML trong kho (hay trong câu người dùng gõ) chạy được.
   ══════════════════════════════════════════════════════════════════════════════ */
function tlEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** `mã` · **đậm** · [[id|nhãn]] · {{di|hd|bai:…|nhãn}} — chạy trên chữ ĐÃ escape. */
function tlInline(s) {
  /* mã chữ cất ra chỗ khác trước, kẻo ** hay [[ ]] bên trong nó bị đổi */
  const hold = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    hold.push('<code>' + c + '</code>');
    return '\u0000' + (hold.length - 1) + '\u0000';
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]*))?\]\]/g, (_, id, lb) => {
    const m = tlMucId(id);
    return '<button type="button" class="tl-chip q sm" data-tl-go="' + id + '">' +
           tlEsc(lb || (m ? m.t : id)) + '</button>';
  });
  s = s.replace(/\{\{di:([1-5])\|([^}]*)\}\}/g,
    (_, n, lb) => '<button type="button" class="tl-chip act" data-tl-di="' + n + '">' + lb + '</button>');
  s = s.replace(/\{\{hd:([a-z0-9-]+)\|([^}]*)\}\}/g,
    (_, a, lb) => '<button type="button" class="tl-chip act" data-tl-hd="' + a + '">' + lb + '</button>');
  s = s.replace(/\{\{bai:([a-z0-9-]+)\|([^}]*)\}\}/g,
    (_, b, lb) => '<button type="button" class="tl-chip lesson" data-tl-bai="' + b + '">' + lb + '</button>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => hold[+i]);
}

function tlMd(src) {
  const lines = String(src == null ? '' : src).split('\n');
  const out = [];
  let i = 0;

  const para = buf => { if (buf.length) out.push('<p>' + tlInline(buf.join(' ')) + '</p>'); };

  while (i < lines.length) {
    const raw = lines[i];
    const t = raw.trim();

    /* khối mã ``` */
    if (t.slice(0, 3) === '```') {
      const body = [];
      i++;
      while (i < lines.length && lines[i].trim().slice(0, 3) !== '```') body.push(tlEsc(lines[i]), '\n'), i++;
      i++;
      out.push('<pre><code>' + body.join('').replace(/\n$/, '') + '</code></pre>');
      continue;
    }
    /* tiêu đề nhỏ */
    if (/^###\s+/.test(t)) { out.push('<h4>' + tlInline(tlEsc(t.replace(/^###\s+/, ''))) + '</h4>'); i++; continue; }
    /* bảng — mọi dòng liền nhau bắt đầu và kết thúc bằng | */
    if (/^\|.*\|$/.test(t)) {
      const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        const cells = lines[i].trim().slice(1, -1).split('|').map(c => c.trim());
        if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);   // bỏ dòng gạch ngăn
        i++;
      }
      if (rows.length) {
        const h = rows.shift();
        out.push('<table><thead><tr>' + h.map(c => '<th>' + tlInline(tlEsc(c)) + '</th>').join('') +
          '</tr></thead><tbody>' +
          rows.map(r => '<tr>' + r.map(c => '<td>' + tlInline(tlEsc(c)) + '</td>').join('') + '</tr>').join('') +
          '</tbody></table>');
      }
      continue;
    }
    /* khối lưu ý > */
    if (/^>\s?/.test(t)) {
      const body = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) { body.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
      out.push('<blockquote>' + tlMd(body.join('\n')) + '</blockquote>');
      continue;
    }
    /* gạch đầu dòng — dòng tiếp theo thụt lề là phần tiếp của cùng một mục */
    if (/^-\s+/.test(t)) {
      const items = [];
      while (i < lines.length) {
        const l = lines[i];
        if (/^-\s+/.test(l.trim())) { items.push(l.trim().replace(/^-\s+/, '')); i++; }
        else if (/^\s+\S/.test(l) && items.length) { items[items.length - 1] += ' ' + l.trim(); i++; }
        else break;
      }
      out.push('<ul>' + items.map(x => '<li>' + tlInline(tlEsc(x)) + '</li>').join('') + '</ul>');
      continue;
    }
    /* danh sách đánh số */
    if (/^\d+\.\s+/.test(t)) {
      const items = [];
      while (i < lines.length) {
        const l = lines[i];
        if (/^\d+\.\s+/.test(l.trim())) { items.push(l.trim().replace(/^\d+\.\s+/, '')); i++; }
        else if (/^\s+\S/.test(l) && items.length) { items[items.length - 1] += ' ' + l.trim(); i++; }
        else break;
      }
      out.push('<ol>' + items.map(x => '<li>' + tlInline(tlEsc(x)) + '</li>').join('') + '</ol>');
      continue;
    }
    /* đoạn chữ thường */
    if (!t) { i++; continue; }
    const buf = [];
    while (i < lines.length) {
      const l = lines[i].trim();
      if (!l || /^(```|###|[|>-])/.test(l) || /^\d+\.\s/.test(l)) break;
      buf.push(tlEsc(l)); i++;
    }
    para(buf);
  }
  return out.join('');
}

/** Markdown-lite → chữ trơn, cho bộ đọc thành tiếng. */
function tlPlain(src) {
  return String(src == null ? '' : src)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\{\{[a-z]+:[a-z0-9-]+\|([^}]*)\}\}/g, '$1')
    .replace(/\[\[[a-z0-9-]+(?:\|([^\]]*))?\]\]/g, '$1')
    .replace(/[|#>*`]/g, ' ')
    .replace(/^\s*[-\d]+\.?\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ══════════════════════════════════════════════════════════════════════════════
   ⑤ GIAO DIỆN
   ══════════════════════════════════════════════════════════════════════════════ */
let el = null;        // { fab, panel, log, input, sub, voice, mic, send }
let _tlLs = null;     // lộ trình đang đi: { id, i }

function tlEl(id) { return document.getElementById(id); }

function tlPanelHtml() {
  return '' +
  '<div class="tl-head">' +
    tlBotSvg() +
    '<div class="tl-ttl"><b>Trợ lý hướng dẫn</b><span class="tl-sub" id="tlSub">Đang nạp kho hỏi đáp…</span></div>' +
    '<button type="button" class="tl-hbtn" id="tlVoiceBtn" title="Giọng đọc" hidden>🔊</button>' +
    '<button type="button" class="tl-hbtn" data-tl-act="home" title="Về màn hình đầu">🏠</button>' +
    '<button type="button" class="tl-hbtn" data-tl-act="clear" title="Xóa hội thoại">🧹</button>' +
    '<button type="button" class="tl-hbtn" data-tl-act="close" title="Đóng (Esc)" id="tlClose">✕</button>' +
  '</div>' +
  '<div class="tl-voice" id="tlVoiceBar" hidden>' +
    '<label>Giọng <select id="tlGiong"></select></label>' +
    '<label>Tốc độ <input type="range" id="tlToc" min="0.6" max="1.6" step="0.1" value="1"/></label>' +
    '<label><input type="checkbox" id="tlTuDoc"/> tự đọc</label>' +
    '<button type="button" class="tl-chip sm" data-tl-act="stopsay">⏹ Ngừng đọc</button>' +
    '<p class="tl-vnote" id="tlVoiceNote" hidden>' + TL_VI_NOTE + '</p>' +
  '</div>' +
  '<div class="tl-log" id="tlLog" role="log" aria-live="polite"></div>' +
  '<form class="tl-form" id="tlForm">' +
    '<textarea class="tl-input" id="tlInput" rows="1" autocomplete="off" ' +
      'placeholder="Hỏi bất cứ điều gì về ứng dụng…" aria-label="Câu hỏi"></textarea>' +
    '<button type="button" class="tl-btn" id="tlMic" title="Nói câu hỏi" hidden>🎤</button>' +
    '<button type="submit" class="tl-btn p" id="tlSend" title="Gửi (Enter)">Gửi</button>' +
  '</form>';
}

function tlBuild(host) {
  const panel = document.createElement('section');
  panel.className = 'tl-panel tl-wrap';
  panel.id = 'tlPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Trợ lý hướng dẫn');
  panel.innerHTML = tlPanelHtml();

  let fab = null;
  if (host) {
    host.appendChild(panel);                       // trang chat toàn màn hình
    host.classList.add('tl-page');
    tlEl('tlClose').hidden = true;
  } else {
    panel.hidden = true;
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'tl-fab tl-wrap';
    fab.id = 'tlFab';
    fab.setAttribute('aria-controls', 'tlPanel');
    fab.setAttribute('aria-expanded', 'false');
    fab.title = 'Trợ lý hướng dẫn — hỏi gì cũng được';
    fab.innerHTML = tlBotSvg() + '<span class="tl-fab-txt">Trợ lý</span>';
    try { if (localStorage.getItem(TL_SEEN) !== TL_BUILD) fab.classList.add('new'); } catch (e) {}
    document.body.appendChild(fab);
    document.body.appendChild(panel);
    /* Thanh nút cố định của index.html cao ~61px; trang không có nó thì bong bóng
       hạ sát đáy. Đặt bằng biến để media query còn đổi được — xem tro-ly.css. */
    document.documentElement.style.setProperty(
      '--tl-b', document.querySelector('.actbar') ? '74px' : '16px');
    fab.addEventListener('click', tlToggle);
  }

  el = {
    fab: fab, panel: panel,
    log: tlEl('tlLog'), input: tlEl('tlInput'), sub: tlEl('tlSub'),
    bar: tlEl('tlVoiceBar'), mic: tlEl('tlMic'), send: tlEl('tlSend')
  };

  tlEl('tlForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = el.input.value.trim();
    if (!q) return;
    el.input.value = '';
    el.input.style.height = '';
    tlAsk(q);
  });
  /* Enter gửi, Shift+Enter xuống dòng — nếp chung của mọi khung chat */
  el.input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); tlEl('tlForm').requestSubmit
      ? tlEl('tlForm').requestSubmit() : tlEl('tlForm').dispatchEvent(new Event('submit')); }
  });
  el.input.addEventListener('input', () => {
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(el.input.scrollHeight, 104) + 'px';
  });

  /* MỘT handler cho mọi nút trong bảng — chip do tlMd() dựng ra sau, nên gắn
     listener cho từng nút là không làm được. */
  panel.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('button') : null;
    if (!b || !panel.contains(b)) return;
    if (b.dataset.tlGo)   return tlShow(b.dataset.tlGo, true);
    if (b.dataset.tlAsk)  return tlAsk(b.dataset.tlAsk);
    if (b.dataset.tlMang) return tlMang(b.dataset.tlMang);
    if (b.dataset.tlBai)  return tlBai(b.dataset.tlBai, 0);
    if (b.dataset.tlStep) return tlBai(_tlLs ? _tlLs.id : '', +b.dataset.tlStep);
    if (b.dataset.tlDi)   return tlDi(+b.dataset.tlDi);
    if (b.dataset.tlHd)   return tlHd(b.dataset.tlHd);
    if (b.dataset.tlSay)  return tlSay(b.dataset.tlSay === '-' ? '' : tlPlain(b.dataset.tlSay));
    const act = b.dataset.tlAct;
    if (act === 'home')    return tlHome(true);
    if (act === 'clear')   { el.log.innerHTML = ''; _tlLs = null; return tlHome(false); }
    if (act === 'close')   return tlClose();
    if (act === 'stopsay') return tlStopSay();
  });

  tlVoiceInit();
  tlMicInit();
  tlHome(false);
  tlSub();
}

function tlSub() {
  const n = ((window.TL_KB && window.TL_KB.muc) || []).length;
  const b = ((window.TL_KB && window.TL_KB.bai) || []).length;
  if (el && el.sub) el.sub.textContent = n + ' câu hỏi · ' + b + ' lộ trình · trả lời ngay trên máy';
}

/* ── mở / đóng ───────────────────────────────────────────────────────────── */
function tlOpen() {
  if (!el || !el.fab) return;
  el.panel.hidden = false;
  el.fab.setAttribute('aria-expanded', 'true');
  el.fab.classList.remove('new');
  try { localStorage.setItem(TL_SEEN, TL_BUILD); } catch (e) {}
  if (window.innerWidth > 700) setTimeout(() => el.input && el.input.focus(), 60);
  tlDown();
}
function tlClose() {
  if (!el || !el.fab) return;
  el.panel.hidden = true;
  el.fab.setAttribute('aria-expanded', 'false');
  tlStopSay();
}
function tlToggle() { if (el && el.fab) (el.panel.hidden ? tlOpen : tlClose)(); }
function tlDown() { if (el && el.log) el.log.scrollTop = el.log.scrollHeight; }

/* ── đẩy một tin nhắn vào khung ──────────────────────────────────────────── */
function tlPush(html, who) {
  if (!el) return null;
  const d = document.createElement('div');
  d.className = 'tl-msg ' + (who || 'bot');
  d.innerHTML = who === 'user' ? html : tlBotSvg() + '<div class="tl-card">' + html + '</div>';
  el.log.appendChild(d);
  tlDown();
  return d;
}

function tlChips(list, cls) {
  if (!list.length) return '';
  return '<div class="tl-chips">' + list.map(x =>
    '<button type="button" class="tl-chip ' + (cls || '') + '" ' + x.at + '>' + tlEsc(x.t) + '</button>'
  ).join('') + '</div>';
}

/* ── màn hình đầu ────────────────────────────────────────────────────────── */
const TL_GOI = ['tq-batdau', 'm1-keotha', 'm1-giayto-tienso', 'm2-nen', 'bb-batdau',
                'm4-locnao', 'm5-nen', 'k-phimtat'];

function tlHome(push) {
  if (!el) return;
  const mang = (window.TL_KB && window.TL_KB.mang) || [];
  const bai  = (window.TL_KB && window.TL_KB.bai) || [];

  let h = '<div class="tl-home">' +
    '<div class="tl-hi"><h3>Xin chào 👋</h3><p>Tôi hướng dẫn bạn dùng <b>Tiện ích ghép ảnh ' +
    'giám định</b> — lập bản ảnh, biên bản, công cụ file, quét tài liệu và xử lý video. ' +
    'Cứ hỏi bằng tiếng Việt thường ngày, không cần đúng từ khóa.</p></div>';

  h += '<div class="tl-grp">Hay được hỏi</div>' + tlChips(
    TL_GOI.map(id => tlMucId(id)).filter(Boolean)
      .map(m => ({ t: m.t, at: 'data-tl-go="' + m.id + '"' })), 'q');

  h += '<div class="tl-grp">Học theo lộ trình</div>' + tlChips(
    bai.map(b => ({ t: b.t, at: 'data-tl-bai="' + b.id + '"' })), 'lesson');

  h += '<div class="tl-grp">Chọn chủ đề</div>' + tlChips(
    mang.map(g => ({ t: g.ico + ' ' + g.t, at: 'data-tl-mang="' + g.id + '"' })), 'sm');

  h += '</div>';

  if (push) tlPush(h, 'bot');
  else {
    const d = document.createElement('div');
    d.className = 'tl-msg bot';
    d.innerHTML = tlBotSvg() + '<div class="tl-card">' + h + '</div>';
    el.log.appendChild(d);
    tlDown();
  }
  _tlLs = null;
}

/* ── danh sách câu hỏi của một chủ đề ────────────────────────────────────── */
function tlMang(mh) {
  const muc = ((window.TL_KB && window.TL_KB.muc) || []).filter(m => m.mh === mh);
  if (!muc.length) return;
  tlPush('<div class="tl-tags"><span class="tl-badge">' + tlEsc(tlMangTen(mh)) + '</span>' +
    '<span class="tl-badge mid">' + muc.length + ' câu hỏi</span></div>' +
    '<div class="tl-a"><p>Bấm một câu để xem hướng dẫn:</p></div>' +
    tlChips(muc.map(m => ({ t: m.t, at: 'data-tl-go="' + m.id + '"' })), 'q'), 'bot');
}

/* ── hiện một mục ────────────────────────────────────────────────────────── */
function tlShow(id, echo) {
  const m = tlMucId(id);
  if (!m) return;
  if (echo) tlPush(tlEsc(m.t), 'user');
  tlAns(m, null);
}

/* Huy hiệu độ khớp — nói THẬT chứ không luôn tỏ ra chắc chắn.
   Bộ tìm kiếm cục bộ không thể loại hết câu ngoài phạm vi: "hôm nay ăn gì" vẫn
   trúng vài từ của mục *Điền ngày giám định*. Nên khi điểm thấp, câu trả lời
   vẫn hiện NHƯNG mang nhãn "khớp một phần" và kèm luôn dải chủ đề để người dùng
   đi đường khác. Nhãn đó là phần quan trọng của tính năng, đừng bỏ. */
const TL_DIEM_CAO = 10;
const TL_DIEM_VUA = 6;

function tlAns(m, cov, diem) {
  const sure = cov == null;                       // mở trực tiếp từ chip → không phải đoán
  const cao  = sure || (diem >= TL_DIEM_CAO && cov >= 0.8);
  const vua  = !cao && (sure || diem >= TL_DIEM_VUA || cov >= 0.8);
  const cls = cao ? 'ok' : vua ? 'mid' : '';
  const lbl = sure ? 'đúng mục' : cao ? 'khớp cao' : vua ? 'khớp vừa' : 'khớp một phần';
  const lk = (m.lk || []).map(x => tlMucId(x)).filter(Boolean);

  const h =
    '<div class="tl-tags">' +
      '<span class="tl-badge">' + tlEsc(tlMangTen(m.mh)) + '</span>' +
      '<span class="tl-badge ' + cls + '">' + lbl + '</span>' +
      (tlCanSay() ? '<button type="button" class="tl-chip sm" data-tl-say="' +
        tlEsc(m.t + '. ' + m.a) + '">🔊 Đọc</button>' : '') +
    '</div>' +
    '<div class="tl-a"><h3>' + tlEsc(m.t) + '</h3>' + tlMd(m.a) + '</div>' +
    (lk.length ? '<div class="tl-grp" style="margin-top:10px">Xem thêm</div>' +
      tlChips(lk.map(x => ({ t: x.t, at: 'data-tl-go="' + x.id + '"' })), 'q') : '') +
    (cao || vua ? '' :
      '<div class="tl-grp" style="margin-top:10px">Không phải điều bạn hỏi? Chọn chủ đề</div>' +
      tlChips(((window.TL_KB && window.TL_KB.mang) || [])
        .map(g => ({ t: g.ico + ' ' + g.t, at: 'data-tl-mang="' + g.id + '"' })), 'sm'));

  tlPush(h, 'bot');
  if (tlAuto()) tlSay(tlPlain(m.t + '. ' + m.a));
}

/* ── trả lời một câu hỏi tự do ───────────────────────────────────────────── */
function tlAsk(q) {
  tlPush(tlEsc(q), 'user');
  const r = tlTim(q, { n: 4 });

  if (r.chac) { tlAns(r.kq[0].m, r.kq[0].cov, r.kq[0].diem); return; }

  /* Không chắc thì KHÔNG đoán bừa: nói thẳng là chưa rõ, rồi mời mấy mục gần
     nhất và các chủ đề. Trả lời sai một câu hướng dẫn nghiệp vụ tai hơn nhiều
     việc nói "tôi chưa có mục này". */
  const goi = r.kq.slice(0, 4);
  let h = '<div class="tl-tags"><span class="tl-badge mid">chưa chắc</span></div>' +
    '<div class="tl-a"><p>Tôi <b>chưa có mục nào khớp rõ</b> với câu đó.' +
    (goi.length ? ' Có phải bạn muốn hỏi một trong những điều này?' : '') + '</p></div>';
  if (goi.length) h += tlChips(goi.map(x => ({ t: x.m.t, at: 'data-tl-go="' + x.m.id + '"' })), 'q');
  h += '<div class="tl-grp" style="margin-top:10px">Hoặc chọn chủ đề</div>' +
    tlChips(((window.TL_KB && window.TL_KB.mang) || [])
      .map(g => ({ t: g.ico + ' ' + g.t, at: 'data-tl-mang="' + g.id + '"' })), 'sm') +
    '<div class="tl-a"><p style="margin-top:9px">Vẫn không thấy? Mở ' +
    '{{hd:gioi-thieu|📖 hướng dẫn sử dụng đầy đủ}} — ở đó có mục lục và nhiều ví dụ.</p></div>';
  /* dòng cuối có thẻ {{hd:…}} nên phải đi qua tlInline để thành nút thật */
  h = h.replace(/\{\{hd:([a-z0-9-]+)\|([^}]*)\}\}/g,
    (_, a, lb) => '<button type="button" class="tl-chip act" data-tl-hd="' + a + '">' + lb + '</button>');
  tlPush(h, 'bot');
}

/* ── lộ trình học ────────────────────────────────────────────────────────── */
function tlBai(id, i) {
  const b = tlBaiId(id);
  if (!b) return;
  i = Math.max(0, Math.min(i || 0, b.buoc.length - 1));
  _tlLs = { id: id, i: i };
  const s = b.buoc[i];

  let nav = '<div class="tl-nav">';
  if (i > 0) nav += '<button type="button" class="tl-chip sm" data-tl-step="' + (i - 1) + '">← Bước trước</button>';
  if (i < b.buoc.length - 1)
    nav += '<button type="button" class="tl-chip act" data-tl-step="' + (i + 1) + '">Tiếp →</button>';
  else nav += '<button type="button" class="tl-chip lesson" data-tl-act="home">🎉 Xong — về màn hình đầu</button>';
  nav += '</div>';

  const dots = '<span class="tl-dots">' + b.buoc.map((_, k) =>
    '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</span>';

  tlPush(
    '<div class="tl-step-hd">' + tlEsc(b.t) + dots + '<span>' + (i + 1) + '/' + b.buoc.length + '</span>' +
      (tlCanSay() ? '<button type="button" class="tl-chip sm" data-tl-say="' +
        tlEsc(s.t + '. ' + s.a) + '">🔊</button>' : '') +
    '</div>' +
    '<div class="tl-a"><h3>' + tlEsc(s.t) + '</h3>' + tlMd(s.a) + '</div>' + nav,
    'bot');
  if (tlAuto()) tlSay(tlPlain(s.t + '. ' + s.a));
}

/* ── nút hành động: sang một mục của app / mở hướng dẫn ──────────────────── */
function tlDi(n) {
  if (typeof window.goStep === 'function') {
    window.goStep(n);
    if (window.innerWidth <= 700) tlClose();
    return;
  }
  /* Ở trang chat riêng (hoặc trang hướng dẫn) thì không có goStep — mở app kèm
     ?muc=N, chính file này sẽ nhảy tới mục đó khi app nạp xong. */
  window.open('index.html?muc=' + n, '_top');
}

function tlHd(anchor) {
  const box = tlEl('gdFrameBox');
  if (typeof window.openGuide !== 'function' || !box) {
    window.open('huong-dan.html#' + anchor, '_blank', 'noopener');
    return;
  }
  window.openGuide();
  const fr = box.querySelector('iframe');
  if (!fr) return;
  const jump = () => { try { fr.contentWindow.location.hash = '#' + anchor; } catch (e) {} };
  /* iframe chỉ được dựng ở lần mở đầu tiên, nên có thể chưa tải xong */
  if (fr.contentDocument && fr.contentDocument.readyState === 'complete') jump();
  else fr.addEventListener('load', jump, { once: true });
}

/* ══════════════════════════════════════════════════════════════════════════════
   ⑥ ĐỌC THÀNH TIẾNG / NÓI CÂU HỎI — dùng sẵn của trình duyệt
   ══════════════════════════════════════════════════════════════════════════════ */
function tlCanSay() {
  return typeof window.speechSynthesis !== 'undefined' &&
         typeof window.SpeechSynthesisUtterance !== 'undefined';
}
function tlPref() {
  try { return JSON.parse(localStorage.getItem(TL_VOICE) || '{}') || {}; } catch (e) { return {}; }
}
function tlPrefSet(k, v) {
  const p = tlPref(); p[k] = v;
  try { localStorage.setItem(TL_VOICE, JSON.stringify(p)); } catch (e) {}
}
function tlAuto() { return !!tlPref().auto; }

function tlVoiceInit() {
  if (!tlCanSay()) return;
  const btn = tlEl('tlVoiceBtn');
  btn.hidden = false;
  btn.addEventListener('click', () => {
    const on = el.bar.hidden;
    el.bar.hidden = !on;
    btn.classList.toggle('on', on);
  });
  const sel = tlEl('tlGiong'), toc = tlEl('tlToc'), au = tlEl('tlTuDoc');
  const p = tlPref();
  toc.value = p.toc || 1;
  au.checked = !!p.auto;
  toc.addEventListener('change', () => tlPrefSet('toc', +toc.value));
  au.addEventListener('change', () => tlPrefSet('auto', au.checked));
  sel.addEventListener('change', () => tlPrefSet('giong', sel.value));

  const fill = () => {
    const vs = window.speechSynthesis.getVoices() || [];
    if (!vs.length) return;
    /* giọng tiếng Việt lên đầu — đây là app tiếng Việt */
    const vi = vs.filter(v => /^vi/i.test(v.lang));
    const rest = vs.filter(v => !/^vi/i.test(v.lang));
    sel.innerHTML = vi.concat(rest).map(v =>
      '<option value="' + tlEsc(v.name) + '">' + tlEsc(v.name + ' · ' + v.lang) + '</option>').join('');
    if (p.giong) sel.value = p.giong;
    /* Thiếu giọng tiếng Việt thì mách nước ngay trong thanh. Chỉ xét khi đã có
       danh sách giọng (Chrome nạp chậm, trả mảng rỗng ở lần gọi đầu). */
    const note = tlEl('tlVoiceNote');
    if (note) note.hidden = vi.length > 0;
  };
  fill();
  window.speechSynthesis.addEventListener &&
    window.speechSynthesis.addEventListener('voiceschanged', fill);
}

function tlSay(txt) {
  if (!tlCanSay()) return;
  window.speechSynthesis.cancel();
  if (!txt) return;
  const u = new window.SpeechSynthesisUtterance(txt);
  const p = tlPref();
  u.lang = 'vi-VN';
  u.rate = +p.toc || 1;
  const vs = window.speechSynthesis.getVoices() || [];
  const v = (p.giong && vs.find(x => x.name === p.giong)) || vs.find(x => /^vi/i.test(x.lang));
  if (v) { u.voice = v; u.lang = v.lang; }
  window.speechSynthesis.speak(u);
}
function tlStopSay() { if (tlCanSay()) window.speechSynthesis.cancel(); }

function tlMicInit() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || !el.mic) return;
  el.mic.hidden = false;
  let rec = null;
  el.mic.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    el.mic.classList.add('rec');
    rec.onresult = e => {
      const t = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript;
      if (t) { el.input.value = t.trim(); tlAsk(el.input.value); el.input.value = ''; }
    };
    rec.onend = rec.onerror = () => { el.mic.classList.remove('rec'); rec = null; };
    try { rec.start(); } catch (e) { el.mic.classList.remove('rec'); rec = null; }
  });
}

/* ══════════════════════════════════════════════════════════════════════════════
   ⑦ PHÍM TẮT
   ──────────────────────────────────────────────────────────────────────────────
   Nghe ở pha CAPTURE và chặn lan khi đã xử lý: app cũng có một handler Esc trên
   document (bỏ chọn ảnh, đóng lớp phủ). Esc phải đóng thứ TRÊN CÙNG, mà lúc
   bảng chat mở thì thứ trên cùng là nó — trừ khi app đang mở một lớp phủ thật,
   vì những lớp đó có z-index cao hơn và phải được đóng trước.
   ══════════════════════════════════════════════════════════════════════════════ */
const TL_OV = '.ov:not(.hidden), .viewer:not(.hidden), .cam, .sig-ov, .sc-ov, #scPlaceOv, #scCropOv';

function tlBlocked() {
  try {
    for (const n of document.querySelectorAll(TL_OV)) {
      if (n.closest && n.closest('.tl-panel')) continue;
      const st = getComputedStyle(n);
      if (st.display !== 'none' && st.visibility !== 'hidden') return true;
    }
  } catch (e) {}
  return false;
}

function tlKeys() {
  document.addEventListener('keydown', e => {
    if (!el || !el.fab) return;
    if (e.key === 'Escape' && !el.panel.hidden && !tlBlocked()) {
      e.preventDefault(); e.stopPropagation();
      tlClose();
    }
  }, true);
}

/* ══════════════════════════════════════════════════════════════════════════════
   ⑧ NẠP & KHỞI ĐỘNG
   ══════════════════════════════════════════════════════════════════════════════ */
function tlNeedCss() {
  const href = TL_BASE + 'tro-ly.css';
  for (const l of document.querySelectorAll('link[rel=stylesheet]'))
    if ((l.getAttribute('href') || '').indexOf('tro-ly.css') >= 0) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href;
  document.head.appendChild(l);
}

function tlNeedKb(cb) {
  if (window.TL_KB) return cb();
  const s = document.createElement('script');
  s.src = TL_BASE + 'tro-ly-kb.js';
  s.onload = cb;
  s.onerror = () => cb();     // thiếu kho thì vẫn dựng bảng, chỉ là trống
  document.head.appendChild(s);
}

/** ?muc=N — nút "Mở mục N" của trang chat riêng dẫn về đây. */
function tlJump() {
  if (typeof window.goStep !== 'function') return;
  let n = 0;
  try { n = +(new URLSearchParams(location.search).get('muc') || 0); } catch (e) {}
  if (n >= 1 && n <= 5) setTimeout(() => { try { window.goStep(n); } catch (e) {} }, 240);
}

function tlStart() {
  /* Trang hướng dẫn được nhúng trong iframe của hộp thoại Hướng dẫn — một bong
     bóng thứ hai bên trong đó là vô nghĩa và che mất nội dung. */
  const inFrame = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  const host = window.TL_PAGE ? document.querySelector(window.TL_PAGE) : null;
  if (!host && inFrame) return;
  if (window.TL_PAGE && !host) return;

  tlNeedCss();
  tlNeedKb(() => {
    _tlIdx = null; _tlSynIdx = null; _tlStop = null;
    tlBuild(host);
    if (!host) tlKeys();
    tlJump();
  });
}

/* ══════════════════════════════════════════════════════════════════════════════
   ⑨ API công khai — cũng là cửa cho tests/test7.mjs
   ══════════════════════════════════════════════════════════════════════════════ */
window.TroLy = {
  build: TL_BUILD,
  mo: tlOpen, dong: tlClose, batTat: tlToggle,
  hoi: q => { if (el) { tlOpen(); tlAsk(q); } },
  mucLuc: id => tlShow(id, false),
  loTrinh: id => tlBai(id, 0),
  /* phần thuần toán — không đụng DOM, nên kiểm được bằng Node */
  tim: tlTim, key: tlKey, tach: tlTok, khaiNiem: tlKhaiNiem, coCum: tlCoCum,
  md: tlMd, tron: tlPlain, mucId: tlMucId, baiId: tlBaiId,
  nguong: { diem: TL_MIN, cov: TL_COV },
  _dung: tlStart
};

if (typeof document !== 'undefined' && document.addEventListener) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tlStart);
  else tlStart();
}

})();

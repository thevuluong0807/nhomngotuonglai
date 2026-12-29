// Dữ liệu + logic từng bộ môn. Mỗi module: {id,name,ic,desc,run?} — thiếu run = "sắp ra mắt".
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
function draw(arr, k) { const a = [...arr], out = []; while (k--) out.push(a.splice(rnd(a.length), 1)[0]); return out; }

const TAROT = [
 ["The Fool (Chàng Khờ)","Khởi đầu mới, liều lĩnh trong sáng, tự do","Bốc đồng, thiếu chuẩn bị"],
 ["The Magician (Nhà Ảo Thuật)","Có đủ nguồn lực, hành động biến ý tưởng thành thật","Thao túng, tiềm năng bị lãng phí"],
 ["The High Priestess (Nữ Tư Tế)","Trực giác, bí mật, hãy lắng nghe bên trong","Che giấu, phớt lờ trực giác"],
 ["The Empress (Nữ Hoàng)","Sung túc, nuôi dưỡng, sáng tạo","Phụ thuộc, trì trệ sáng tạo"],
 ["The Emperor (Hoàng Đế)","Kỷ luật, cấu trúc, quyền lực ổn định","Cứng nhắc, kiểm soát thái quá"],
 ["The Hierophant (Giáo Hoàng)","Truyền thống, người dẫn đường, chuẩn mực","Phá lệ, nghi ngờ khuôn mẫu"],
 ["The Lovers (Tình Nhân)","Tình yêu, hòa hợp, lựa chọn theo giá trị","Lệch pha, lựa chọn sai lòng mình"],
 ["The Chariot (Cỗ Xe)","Ý chí chiến thắng, tiến lên có định hướng","Mất lái, hướng đi phân tán"],
 ["Strength (Sức Mạnh)","Dũng khí mềm, kiên nhẫn, tự chủ","Tự ti, nội lực bị cạn"],
 ["The Hermit (Ẩn Sĩ)","Tĩnh lặng tìm câu trả lời bên trong","Cô lập, né tránh"],
 ["Wheel of Fortune (Vòng Quay)","Chuyển vận, thời cơ xoay chiều","Xui tạm thời, kháng cự thay đổi"],
 ["Justice (Công Lý)","Công bằng, nhân quả, quyết định sáng suốt","Bất công, né trách nhiệm"],
 ["The Hanged Man (Người Treo)","Tạm dừng, nhìn góc khác, hy sinh có ý nghĩa","Trì hoãn vô ích, hy sinh vô nghĩa"],
 ["Death (Cái Chết)","Kết thúc để tái sinh, chuyển hóa (không phải điềm chết)","Bám víu cái cũ, sợ đổi thay"],
 ["Temperance (Tiết Chế)","Cân bằng, điều hòa, kiên nhẫn","Thái quá, mất nhịp"],
 ["The Devil (Ác Quỷ)","Ràng buộc, cám dỗ, thói quen khó bỏ","Thoát khỏi xiềng xích, tỉnh ngộ"],
 ["The Tower (Tòa Tháp)","Biến cố đột ngột phá vỡ nền cũ, mở đường","Né tránh sụp đổ, hậu chấn kéo dài"],
 ["The Star (Ngôi Sao)","Hy vọng, chữa lành, niềm tin trở lại","Mất niềm tin, kiệt hy vọng"],
 ["The Moon (Mặt Trăng)","Mơ hồ, lo âu, chưa thấy rõ sự thật","Sương tan, sự thật lộ dần"],
 ["The Sun (Mặt Trời)","Vui vẻ, thành công, rõ ràng","Niềm vui bị trì hoãn"],
 ["Judgement (Phán Xét)","Thức tỉnh, nhìn lại, đáp lời gọi","Tự phán xét, bỏ lỡ lời gọi"],
 ["The World (Thế Giới)","Hoàn thành, viên mãn, chu kỳ khép lại","Còn dang dở, thiếu bước cuối"]
];
const SUITS = [["♥","Cơ","tình cảm, các mối quan hệ"],["♦","Rô","tiền bạc, vật chất"],["♣","Chuồn","công việc, hành động"],["♠","Bích","thử thách, bài học"]];
const RANKS = [["A","khởi đầu mới"],["2","lựa chọn, sự đồng hành"],["3","phát triển, sáng tạo"],["4","ổn định, nền móng"],["5","biến động, thay đổi"],
 ["6","hài hòa, hỗ trợ"],["7","thử thách, điều chưa nói"],["8","chuyển động, tiến triển nhanh"],["9","gần hoàn thành"],["10","trọn vẹn hoặc gánh nặng"],
 ["J","người trẻ / một tin tức"],["Q","người nữ trưởng thành, trực giác"],["K","người nam quyền lực, làm chủ"]];
const DECK52 = SUITS.flatMap(s => RANKS.map(r => ({ s, r })));

function numerology(dateStr) {
  const red = n => { while (n > 9 && ![11, 22, 33].includes(n)) n = [...String(n)].reduce((a, c) => a + +c, 0); return n; };
  return red([...dateStr.replace(/-/g, "")].reduce((a, c) => a + +c, 0));
}
const NUM = {1:"Người tiên phong, độc lập, tự mở đường.",2:"Hòa giải, nhạy cảm, mạnh trong hợp tác.",3:"Biểu đạt, sáng tạo, truyền cảm hứng.",4:"Thực tế, kỷ luật, xây nền bền.",5:"Tự do, thích trải nghiệm, thích nghi nhanh.",6:"Chăm sóc, trách nhiệm, tìm cái đẹp gia đình.",7:"Phân tích, nội tâm, tìm chân lý.",8:"Quyền lực, tiền bạc, quản trị.",9:"Nhân văn, bao dung, hoàn tất chu kỳ.",11:"Bậc thầy trực giác, truyền cảm hứng tâm linh.",22:"Kiến tạo bậc thầy, biến tầm nhìn lớn thành thực.",33:"Bậc thầy chữa lành, cống hiến vì cộng đồng."};

const ZODIAC = [[1,20,"Ma Kết","♑","thực tế, kiên trì"],[2,19,"Bảo Bình","♒","độc đáo, nhân đạo"],[3,21,"Song Ngư","♓","mơ mộng, đồng cảm"],[4,20,"Bạch Dương","♈","nhiệt huyết, dẫn đầu"],
 [5,21,"Kim Ngưu","♉","vững chãi, hưởng thụ"],[6,21,"Song Tử","♊","linh hoạt, giao tiếp"],[7,23,"Cự Giải","♋","tình cảm, bảo vệ"],[8,23,"Sư Tử","♌","tự tin, hào phóng"],
 [9,23,"Xử Nữ","♍","tỉ mỉ, phục vụ"],[10,23,"Thiên Bình","♎","hài hòa, công bằng"],[11,22,"Bọ Cạp","♏","sâu sắc, mãnh liệt"],[12,22,"Nhân Mã","♐","phóng khoáng, lạc quan"],[13,20,"Ma Kết","♑","thực tế, kiên trì"]];
function zodiac(dateStr) {
  const [, m, d] = dateStr.split("-").map(Number);
  // cung = dòng đầu tiên có (tháng,ngày cắt) >= ngày sinh
  return ZODIAC.find(z => m < z[0] || (m === z[0] && d < z[1])) || ZODIAC[12];
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const faceCard = (sym, name, red, rev) =>
  `<div class="pc up"><div class="in"><div class="f ${red ? "red" : ""} ${rev ? "rev" : ""}"><div class="s">${sym}</div><b>${esc(name)}</b>${rev ? "<small>(ngược)</small>" : ""}</div><div class="b"></div></div></div>`;

const MODULES = [
 { id: "tarot", name: "Tarot", ic: "🃏", desc: "Rút 1 hoặc 3 lá (Quá khứ – Hiện tại – Tương lai)", form: `<label>Câu hỏi (không bắt buộc)</label><input name="q" maxlength="120" placeholder="Ví dụ: Công việc của tôi 3 tháng tới?"><label>Trải bài</label><select name="n"><option value="1">1 lá — nhanh</option><option value="3">3 lá — Quá khứ/Hiện tại/Tương lai</option></select>`, run(f) {
    const n = +f.get("n"), pos = n === 3 ? ["Quá khứ", "Hiện tại", "Tương lai"] : ["Thông điệp"];
    const cs = draw(TAROT, n).map(c => ({ c, rev: rnd(10) < 3 }));
    return { title: `Tarot ${n} lá` + (f.get("q") ? ` — ${f.get("q")}` : ""),
      html: `<div class="cards">${cs.map((x, i) => `<div>${faceCard("✦", x.c[0].split(" (")[0], 0, x.rev)}<div class="cap">${pos[i]}</div></div>`).join("")}</div>` +
        cs.map((x, i) => `<p><b>${pos[i]} — ${esc(x.c[0])}${x.rev ? " (ngược)" : ""}:</b> ${esc(x.rev ? x.c[2] : x.c[1])}.</p>`).join("") }; } },
 { id: "baibai", name: "Bói bài Tây", ic: "♠", desc: "Bộ 52 lá, rút 3 lá theo cách đọc dân gian", form: `<label>Câu hỏi (không bắt buộc)</label><input name="q" maxlength="120">`, run(f) {
    const cs = draw(DECK52, 3), pos = ["Nền tảng", "Hiện tại", "Xu hướng"];
    return { title: "Bói bài Tây" + (f.get("q") ? ` — ${f.get("q")}` : ""),
      html: `<div class="cards">${cs.map((x, i) => `<div>${faceCard(x.s[0], x.r[0] + " " + x.s[1], "♥♦".includes(x.s[0]), 0)}<div class="cap">${pos[i]}</div></div>`).join("")}</div>` +
        cs.map((x, i) => `<p><b>${pos[i]} — ${x.r[0]} ${x.s[1]}:</b> ${esc(x.r[1])}, liên quan ${esc(x.s[2])}.</p>`).join("") }; } },
 { id: "thanso", name: "Thần số học", ic: "🔢", desc: "Số chủ đạo từ ngày sinh dương lịch", form: `<label>Ngày sinh (dương lịch)</label><input type="date" name="d" required>`, run(f) {
    const n = numerology(f.get("d"));
    return { title: `Thần số học — số ${n}`, html: `<h2>Số chủ đạo ${n}</h2><p>${NUM[n]}</p>` }; } },
 { id: "hoangdao", name: "Cung hoàng đạo", ic: "♈", desc: "Tra cung theo ngày sinh", form: `<label>Ngày sinh</label><input type="date" name="d" required>`, run(f) {
    const z = zodiac(f.get("d"));
    return { title: `Cung ${z[2]}`, html: `<h2>${z[3]} ${z[2]}</h2><p>Nét nổi bật: ${z[4]}.</p>` }; } },
 { id: "tuvi", name: "Tử vi", ic: "🌌", desc: "Lá số 12 cung (cần đổi âm lịch + an sao)" },
 { id: "batu", name: "Bát tự / Tứ trụ", ic: "☯", desc: "Giờ-ngày-tháng-năm sinh, ngũ hành" },
 { id: "kinhdich", name: "Kinh Dịch", ic: "☰", desc: "Gieo quẻ 64 quẻ" },
 { id: "tuong", name: "Xem tướng / Chỉ tay", ic: "✋", desc: "Nhân tướng, chỉ tay" },
 { id: "phongthuy", name: "Phong thủy", ic: "🧭", desc: "Mệnh – hướng – màu hợp" },
 { id: "chiemtinh", name: "Chiêm tinh natal", ic: "🪐", desc: "Bản đồ sao theo giờ và nơi sinh" }
];

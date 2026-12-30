// Lõi lập lá số Tử Vi Đẩu Số: hàm thuần, không DOM, không mạng, không lưu trữ.
// Trình duyệt: window.TUVI. Node: require("./tuvi-core.js").
// "§n" và "#n" trong ghi chú = mục và số dòng bảng §1 của resources/research/tuvi-formulas.md.
// "TT q2" = Tử Vi Đẩu Số Toàn Thư quyển 2 (zh.wikisource), đọc trực tiếp khi viết tệp này.
// Kiểm: node resources/tools/tuvi_test.mjs
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(); else root.TUVI = make();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const mod = (a, n) => ((a % n) + n) % n, m12 = a => mod(a, 12);
  const nm = (vi, en, han) => ({ vi, en, han });
  const names = s => s.trim().split(/\s*\n\s*/).map(r => nm(...r.split("|")));

  // ===== Danh mục tên =====
  const STEMS = names(`Giáp|Jia|甲
    Ất|Yi|乙
    Bính|Bing|丙
    Đinh|Ding|丁
    Mậu|Wu|戊
    Kỷ|Ji|己
    Canh|Geng|庚
    Tân|Xin|辛
    Nhâm|Ren|壬
    Quý|Gui|癸`);
  const BRANCHES = names(`Tý|Rat|子
    Sửu|Ox|丑
    Dần|Tiger|寅
    Mão|Rabbit|卯
    Thìn|Dragon|辰
    Tỵ|Snake|巳
    Ngọ|Horse|午
    Mùi|Goat|未
    Thân|Monkey|申
    Dậu|Rooster|酉
    Tuất|Dog|戌
    Hợi|Pig|亥`);
  // Thứ tự từ Mệnh theo chiều chi tăng (#6)
  const PALACES = `menh|Mệnh|Life|命宮
    phu_mau|Phụ Mẫu|Parents|父母
    phuc_duc|Phúc Đức|Fortune|福德
    dien_trach|Điền Trạch|Property|田宅
    quan_loc|Quan Lộc|Career|官祿
    no_boc|Nô Bộc|Friends|奴僕
    thien_di|Thiên Di|Travel|遷移
    tat_ach|Tật Ách|Health|疾厄
    tai_bach|Tài Bạch|Wealth|財帛
    tu_tuc|Tử Tức|Children|子女
    phu_the|Phu Thê|Spouse|夫妻
    huynh_de|Huynh Đệ|Siblings|兄弟`.split(/\s*\n\s*/).map(r => { const [id, ...n] = r.split("|"); return { id, name: nm(...n) }; });
  const TRANG_SINH = `trang_sinh|Tràng Sinh|Birth|長生
    moc_duc|Mộc Dục|Bath|沐浴
    quan_doi|Quan Đới|Coming of Age|冠帶
    lam_quan|Lâm Quan|Taking Office|臨官
    de_vuong|Đế Vượng|Prime|帝旺
    suy|Suy|Decline|衰
    benh|Bệnh|Illness|病
    tu|Tử|Death|死
    mo|Mộ|Tomb|墓
    tuyet|Tuyệt|Severance|絕
    thai|Thai|Conception|胎
    duong|Dưỡng|Nurture|養`.split(/\s*\n\s*/).map(r => { const [id, ...n] = r.split("|"); return { id, name: nm(...n) }; });
  const ELEMENTS = { kim: nm("Kim", "Metal", "金"), thuy: nm("Thủy", "Water", "水"), hoa: nm("Hỏa", "Fire", "火"), tho: nm("Thổ", "Earth", "土"), moc: nm("Mộc", "Wood", "木") };
  const CUC = {
    thuy: { so: 2, name: nm("Thủy Nhị Cục", "Water 2", "水二局") }, moc: { so: 3, name: nm("Mộc Tam Cục", "Wood 3", "木三局") },
    kim: { so: 4, name: nm("Kim Tứ Cục", "Metal 4", "金四局") }, tho: { so: 5, name: nm("Thổ Ngũ Cục", "Earth 5", "土五局") },
    hoa: { so: 6, name: nm("Hỏa Lục Cục", "Fire 6", "火六局") }
  };
  // Tên 30 cặp nạp âm (#8); chỉ số = floor(số thứ tự hoa giáp / 2)
  const NAP_AM = names(`Hải Trung Kim|Gold in the Sea|海中金
    Lư Trung Hỏa|Fire in the Furnace|爐中火
    Đại Lâm Mộc|Great Forest Wood|大林木
    Lộ Bàng Thổ|Roadside Earth|路旁土
    Kiếm Phong Kim|Sword-Edge Metal|劍鋒金
    Sơn Đầu Hỏa|Hilltop Fire|山頭火
    Giản Hạ Thủy|Stream Water|澗下水
    Thành Đầu Thổ|City-Wall Earth|城頭土
    Bạch Lạp Kim|White-Wax Metal|白蠟金
    Dương Liễu Mộc|Willow Wood|楊柳木
    Tuyền Trung Thủy|Spring Water|泉中水
    Ốc Thượng Thổ|Rooftop Earth|屋上土
    Tích Lịch Hỏa|Thunderbolt Fire|霹靂火
    Tùng Bách Mộc|Pine and Cypress Wood|松柏木
    Trường Lưu Thủy|Long-Flowing Water|長流水
    Sa Trung Kim|Gold in the Sand|沙中金
    Sơn Hạ Hỏa|Foothill Fire|山下火
    Bình Địa Mộc|Flatland Wood|平地木
    Bích Thượng Thổ|Wall Earth|壁上土
    Kim Bạch Kim|Gold-Foil Metal|金箔金
    Phúc Đăng Hỏa|Lamp Fire|覆燈火
    Thiên Hà Thủy|Sky-River Water|天河水
    Đại Trạch Thổ|Post-Road Earth|大驛土
    Thoa Xuyến Kim|Hairpin Metal|釵釧金
    Tang Đố Mộc|Mulberry Wood|桑柘木
    Đại Khê Thủy|Great Creek Water|大溪水
    Sa Trung Thổ|Earth in the Sand|沙中土
    Thiên Thượng Hỏa|Fire in the Sky|天上火
    Thạch Lựu Mộc|Pomegranate Wood|石榴木
    Đại Hải Thủy|Great Sea Water|大海水`);
  const HOA = { loc: nm("Hóa Lộc", "Prosperity", "化祿"), quyen: nm("Hóa Quyền", "Power", "化權"), khoa: nm("Hóa Khoa", "Fame", "化科"), ky: nm("Hóa Kỵ", "Obstruction", "化忌") };
  const BRIGHTNESS = {
    M: nm("Miếu", "Exalted", "廟"), V: nm("Vượng", "Prosperous", "旺"), D: nm("Đắc địa", "Favourable", "得地"), L: nm("Lợi ích", "Beneficial", "利益"),
    B: nm("Bình hòa", "Neutral", "平和"), BD: nm("Bất đắc địa", "Unfavourable", "不得地"), H: nm("Hãm địa", "Fallen", "落陷")
  };

  // Sao: id|vi|en|Hán|nhóm|nguồn (T=Toàn Thư, I=iztro, L=lasotuvi)|dòng §1|cờ riêng
  const STARS = {};
  `tu_vi|Tử Vi|Purple Star|紫微|major|TIL|10|
    thien_co|Thiên Cơ|Heavenly Secret|天機|major|TIL|11|
    thai_duong|Thái Dương|Sun|太陽|major|TIL|11|
    vu_khuc|Vũ Khúc|Martial Star|武曲|major|TIL|11|
    thien_dong|Thiên Đồng|Heavenly Unity|天同|major|TIL|11|
    liem_trinh|Liêm Trinh|Upright Star|廉貞|major|TIL|11|
    thien_phu|Thiên Phủ|Southern Emperor|天府|major|TIL|12|
    thai_am|Thái Âm|Moon|太陰|major|TIL|12|
    tham_lang|Tham Lang|Greedy Wolf|貪狼|major|TIL|12|
    cu_mon|Cự Môn|Giant Gate|巨門|major|TIL|12|
    thien_tuong|Thiên Tướng|Heavenly Minister|天相|major|TIL|12|
    thien_luong|Thiên Lương|Heavenly Beam|天梁|major|TIL|12|
    that_sat|Thất Sát|Seven Killings|七殺|major|TIL|12|
    pha_quan|Phá Quân|Army Breaker|破軍|major|TIL|12|
    ta_phu|Tả Phụ|Left Assistant|左輔|minor|TIL|14|
    huu_bat|Hữu Bật|Right Assistant|右弼|minor|TIL|14|
    van_xuong|Văn Xương|Literary Brilliance|文昌|minor|TIL|15|
    van_khuc|Văn Khúc|Literary Art|文曲|minor|TIL|15|
    thien_khoi|Thiên Khôi|Heavenly Leader|天魁|minor|TIL|16|
    thien_viet|Thiên Việt|Heavenly Halberd|天鉞|minor|TIL|16|
    loc_ton|Lộc Tồn|Wealth Store|祿存|minor|TIL|17|
    kinh_duong|Kình Dương|Ram Blade|擎羊|minor|TIL|17|
    da_la|Đà La|Spinning Top|陀羅|minor|TIL|17|
    hoa_tinh|Hỏa Tinh|Fire Star|火星|minor|TIL|18b|hoa-linh-direction-disputed
    linh_tinh|Linh Tinh|Bell Star|鈴星|minor|TIL|18b|hoa-linh-direction-disputed
    dia_khong|Địa Không|Earthly Void|地空|minor|TIL|19|
    dia_kiep|Địa Kiếp|Earthly Robbery|地劫|minor|TIL|19|
    thien_ma|Thiên Mã|Heavenly Horse|天馬|minor|TIL|21|
    hong_loan|Hồng Loan|Red Phoenix|紅鸞|aux|TIL|20|
    thien_hy|Thiên Hỷ|Heavenly Joy|天喜|aux|TIL|20|
    thien_hinh|Thiên Hình|Heavenly Punishment|天刑|aux|TIL|31|
    thien_rieu|Thiên Riêu|Heavenly Beauty|天姚|aux|TIL|31|
    tam_thai|Tam Thai|Three Steps|三台|aux|TIL|31|
    bat_toa|Bát Tọa|Eight Seats|八座|aux|TIL|31|
    thien_khoc|Thiên Khốc|Heavenly Weeping|天哭|aux|TIL|31|
    thien_hu|Thiên Hư|Heavenly Emptiness|天虛|aux|TIL|31|
    long_tri|Long Trì|Dragon Pool|龍池|aux|TIL|31|
    phuong_cac|Phượng Các|Phoenix Pavilion|鳳閣|aux|TIL|31|
    giai_than|Giải Thần|Relief Spirit|解神|aux|TIL|31|
    thai_phu|Thai Phụ|Terrace Assistant|台輔|aux|TIL|31|
    phong_cao|Phong Cáo|Conferred Title|封誥|aux|TIL|31|
    thien_thuong|Thiên Thương|Heavenly Wound|天傷|aux|TIL|31|
    thien_su|Thiên Sứ|Heavenly Envoy|天使|aux|TIL|31|
    thien_duc|Thiên Đức|Heavenly Virtue|天德|aux|TIL|31|
    nguyet_duc|Nguyệt Đức|Monthly Virtue|月德|aux|IL|31|nguyet-duc-differs-from-toan-thu
    dau_quan|Đẩu Quân|Dipper Lord|斗君|aux|TL|31|
    an_quang|Ân Quang|Gracious Light|恩光|aux|IL|31|no-classical-source
    thien_quy|Thiên Quý|Heavenly Honour|天貴|aux|L|31|thien-quy-disputed
    thien_quan|Thiên Quan|Heavenly Official|天官|aux|IL|31|no-classical-source
    thien_phuc|Thiên Phúc|Heavenly Blessing|天福|aux|IL|31|no-classical-source
    thien_tru|Thiên Trù|Heavenly Kitchen|天廚|aux|IL|31|no-classical-source
    thien_tai|Thiên Tài|Heavenly Talent|天才|aux|IL|31|no-classical-source
    thien_tho|Thiên Thọ|Heavenly Longevity|天壽|aux|IL|31|no-classical-source
    co_than|Cô Thần|Solitary Star|孤辰|aux|IL|31|no-classical-source
    qua_tu|Quả Tú|Lonely Lodging|寡宿|aux|IL|31|no-classical-source
    hoa_cai|Hoa Cái|Imperial Canopy|華蓋|aux|IL|31|no-classical-source
    dao_hoa|Đào Hoa|Peach Blossom|咸池|aux|IL|31|no-classical-source
    kiep_sat|Kiếp Sát|Robbery Sha|劫煞|aux|IL|31|no-classical-source
    thien_khong|Thiên Không|Heavenly Void|天空|aux|IL|31|no-classical-source
    pha_toai|Phá Toái|Shattering Star|破碎|aux|I|31|pha-toai-disputed
    thien_y|Thiên Y|Heavenly Physician|天醫|aux|L|31|single-source
    quoc_an|Quốc Ấn|National Seal|國印|aux|L|31|single-source
    duong_phu|Đường Phù|Hall Tally|堂符|aux|L|31|single-source
    van_tinh|Văn Tinh|Literary Star|文星|aux|L|31|single-source
    luu_ha|Lưu Hà|Drifting Cloud|流霞|aux|L|31|single-source
    thien_giai|Thiên Giải|Heavenly Relief|天解|aux|L|31|single-source
    dia_giai|Địa Giải|Earthly Relief|地解|aux|L|31|single-source
    thien_la|Thiên La|Heavenly Net|天羅|aux|L|31|single-source
    dia_vong|Địa Võng|Earthly Web|地網|aux|L|31|single-source
    thai_tue|Thái Tuế|Year Ruler|太歲|aux|TIL|22|
    thieu_duong|Thiếu Dương|Lesser Yang|少陽|aux|IL|22|no-classical-source
    tang_mon|Tang Môn|Mourning Gate|喪門|aux|TIL|22|
    thieu_am|Thiếu Âm|Lesser Yin|少陰|aux|IL|22|no-classical-source
    quan_phu|Quan Phù|Official Tally|官符|aux|TIL|22|
    tu_phu|Tử Phù|Death Tally|死符|aux|IL|22|no-classical-source
    tue_pha|Tuế Phá|Year Breaker|歲破|aux|IL|22|no-classical-source
    long_duc|Long Đức|Dragon Virtue|龍德|aux|IL|22|no-classical-source
    bach_ho|Bạch Hổ|White Tiger|白虎|aux|TIL|22|
    phuc_duc|Phúc Đức|Blessing Virtue|福德|aux|IL|22|no-classical-source
    dieu_khach|Điếu Khách|Funeral Guest|弔客|aux|TIL|22|
    truc_phu|Trực Phù|Direct Tally|直符|aux|IL|22|no-classical-source
    bac_si|Bác Sĩ|Scholar|博士|aux|TIL|23|
    luc_si|Lực Sĩ|Strongman|力士|aux|TIL|23|
    thanh_long|Thanh Long|Azure Dragon|青龍|aux|TIL|23|
    tieu_hao|Tiểu Hao|Minor Loss|小耗|aux|TIL|23|
    tuong_quan|Tướng Quân|General|將軍|aux|TIL|23|
    tau_thu|Tấu Thư|Memorial Scribe|奏書|aux|TIL|23|
    phi_liem|Phi Liêm|Flying Sickle|飛廉|aux|TIL|23|
    hy_than|Hỷ Thần|Joy Spirit|喜神|aux|TIL|23|
    benh_phu|Bệnh Phù|Illness Tally|病符|aux|TIL|23|
    dai_hao|Đại Hao|Major Loss|大耗|aux|TIL|23|
    phuc_binh|Phục Binh|Ambush|伏兵|aux|TIL|23|
    quan_phu_bs|Quan Phủ|Government Office|官府|aux|TIL|23|`.split(/\s*\n\s*/).forEach(r => {
    const [id, vi, en, han, kind, src, row, flag] = r.split("|");
    STARS[id] = {
      id, name: nm(vi, en, han), kind, ref: "§1 #" + row, flags: flag ? [flag] : [],
      sources: [...src].map(c => ({ T: "toan-thu", I: "iztro", L: "lasotuvi" })[c])
    };
  });
  const ids = Object.keys(STARS);
  const THAI_TUE = ids.slice(ids.indexOf("thai_tue"), ids.indexOf("thai_tue") + 12);
  const BAC_SI = ids.slice(ids.indexOf("bac_si"));

  // Cờ trong kết quả -> lời giải thích
  const FLAGS = {
    "leap-month-ambiguous": ["Sinh trong tháng nhuận: các phái quy tháng khác nhau, lá số có thể đổi. Xem leapMode.", "Born in a leap month: schools assign the month differently. See leapMode.", "§5"],
    "late-zi-applied": ["Sinh 23h-24h (Tý muộn): đã tính sang ngày hôm sau.", "Born 23:00-24:00: counted as the next day.", "§1 #3"],
    "late-zi-same-day": ["Sinh 23h-24h (Tý muộn): giữ nguyên ngày theo tuỳ chọn.", "Born 23:00-24:00: kept on the same day by option.", "§1 #3"],
    "lunar-vn-cn-differ": ["Ngày này tính theo UTC+7 (Việt Nam) và UTC+8 (Trung Quốc) ra ngày âm khác nhau.", "UTC+7 (Vietnam) and UTC+8 (China) give different lunar dates for this day.", "§1 #1"],
    "lunar-vn-cn-differ-year": ["Năm âm này có ngày mà cách tính UTC+7 và UTC+8 khác nhau.", "This lunar year has days where UTC+7 and UTC+8 differ.", "§1 #1"],
    "lunar-tz-historical-utc8": ["Sinh trước 1968: ngày âm tính theo UTC+8, như bảng lịch Hồ Ngọc Đức.", "Born before 1968: the lunar date uses UTC+8, as in Ho Ngoc Duc's tables.", "§1 #1"],
    "lunar-historical-calendar": ["Trước 1976, lịch dùng ở từng nơi có thể theo UTC+7 hoặc UTC+8, và ngày này hai cách cho kết quả khác nhau. Nên đối chiếu giấy tờ gốc.", "Before 1976 local calendars may have followed UTC+7 or UTC+8, and the two differ on this day. Check the original papers.", "§7.8"],
    "si-hua-table-vn": ["Tứ Hóa theo bảng phổ biến ở Việt Nam.", "Four Transformations follow the table common in Vietnam.", "§3"],
    "si-hua-table-iztro": ["Tứ Hóa theo bảng iztro.", "Four Transformations follow the iztro table.", "§3"],
    "si-hua-canh-nham-disputed": ["Năm Canh/Nhâm: các bản cổ và phần mềm bất đồng về Hóa Khoa (và Hóa Kỵ ở năm Canh).", "Geng/Ren years: old editions and software disagree on Hua Ke (and Hua Ji for Geng).", "§3"],
    "brightness-toan-thu": ["Độ sáng theo bảng 7 mức của Toàn Thư (trùng iztro).", "Brightness uses the 7-level Toan Thu table (same as iztro).", "§6"],
    "brightness-vn": ["Độ sáng theo bảng 5 mức kiểu Việt Nam.", "Brightness uses the 5-level table common in Vietnam.", "§6"],
    "brightness-vn-single-source-old": ["Bảng độ sáng kiểu Việt Nam khác nhiều ô nhưng mới có một nguồn, chưa dùng.", "The Vietnamese brightness table differs in many cells but has only one source here; not used.", "§6"],
    "hoa-linh-direction-disputed": ["Hỏa Tinh/Linh Tinh: chiều đếm giờ khác nhau giữa các phái, sách cổ không nói rõ.", "Fire/Bell Star: schools count the hour in different directions; the classic is silent.", "§4.5"],
    "khoi-viet-label-disputed": ["Năm Đinh, Mậu, Canh, Nhâm: có phái đổi chỗ Thiên Khôi và Thiên Việt.", "Ding, Wu, Geng, Ren years: some schools swap Tian Kui and Tian Yue.", "§4.4"],
    "thien-quy-disputed": ["Thiên Quý: hai cách đếm khác nhau, không có nguồn cổ.", "Tian Gui: two counting rules, no classical source.", "§4.8"],
    "pha-toai-disputed": ["Phá Toái: hai phần mềm khác nhau, không có nguồn cổ.", "Po Sui: the two programs differ, no classical source.", "§4.9"],
    "thien-tru-quy-disputed": ["Thiên Trù năm Quý: hai phần mềm khác nhau, không có nguồn cổ.", "Tian Chu in Gui years: the two programs differ, no classical source.", "§4.10"],
    "nguyet-duc-differs-from-toan-thu": ["Nguyệt Đức: khởi từ Tỵ theo phần mềm hiện đại; bản Toàn Thư đọc được ghi khởi từ Tý.", "Yue De: counted from Si as in modern software; the Toan Thu text says from Zi.", "TT q2"],
    "trang-sinh-direction-disputed": ["Vòng Tràng Sinh đi theo âm dương nam nữ; Toàn Thư ghi nam thuận nữ nghịch nên chiều sẽ ngược lại ở lá số này.", "The Chang Sheng ring follows yin-yang and gender; Toan Thu uses gender only, which reverses it here.", "§4.7"],
    "than-chu-disputed": ["Chủ Thân tuổi Tý/Ngọ: Hỏa Tinh hay Linh Tinh tùy nguồn.", "Body ruler for Rat/Horse years: Fire or Bell Star depending on source.", "TT q2"],
    "no-classical-source": ["Chỉ có nguồn hiện đại, chưa thấy trong bản cổ đã đọc.", "Modern sources only; not found in the classic consulted.", "§1 #22, #31"],
    "single-source": ["Mới có một nguồn.", "Only one source so far.", "§1 #31"]
  };
  Object.keys(FLAGS).forEach(k => { const [vi, en, ref] = FLAGS[k]; FLAGS[k] = { vi, en, ref }; });

  // ===== Bảng tra (chỉ số Can Giáp=0, Chi Tý=0) =====
  const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];                       // #17
  const KHOI = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3], VIET = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5]; // #16, nhãn theo thứ tự chữ trong bài ca TT q2 (Tân: Ngọ, Dần)
  const THIEN_QUAN = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6], THIEN_PHUC = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5]; // #31
  const THIEN_TRU = [5, 6, 0, 5, 6, 8, 2, 6, 9, 11];                     // #31, §4.10
  const LUU_HA = [9, 10, 7, 4, 5, 6, 8, 3, 11, 2];                       // #31
  // Theo nhóm tam hợp của chi năm, chỉ số = chi mod 4: Thân Tý Thìn, Tỵ Dậu Sửu, Dần Ngọ Tuất, Hợi Mão Mùi
  const HOA_START = [2, 3, 1, 9], LINH_START = [10, 10, 3, 10];          // #18
  const THIEN_MA = [2, 11, 8, 5], TIEU_HAN = [10, 7, 4, 1];              // #21, #28
  const TRANG_SINH_START = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };            // #24
  const MENH_CHU = ["tham_lang", "cu_mon", "loc_ton", "van_khuc", "liem_trinh", "vu_khuc", "pha_quan", "vu_khuc", "liem_trinh", "van_khuc", "loc_ton", "cu_mon"]; // TT q2 安命主, theo chi cung Mệnh
  const THAN_CHU = ["hoa_tinh", "thien_tuong", "thien_luong", "thien_dong", "van_xuong", "thien_co"]; // TT q2 安身主, theo chi năm mod 6
  // §3: Lộc, Quyền, Khoa, Kỵ
  const SI_HUA_VN = `liem_trinh pha_quan vu_khuc thai_duong
    thien_co thien_luong tu_vi thai_am
    thien_dong thien_co van_xuong liem_trinh
    thai_am thien_dong thien_co cu_mon
    tham_lang thai_am huu_bat thien_co
    vu_khuc tham_lang thien_luong van_khuc
    thai_duong vu_khuc thien_dong thai_am
    cu_mon thai_duong van_khuc van_xuong
    thien_luong tu_vi thien_phu vu_khuc
    pha_quan cu_mon thai_am tham_lang`.split(/\s*\n\s*/).map(r => r.split(" "));
  const SI_HUA = { vn: SI_HUA_VN, iztro: SI_HUA_VN.map(r => r.slice()) };
  SI_HUA.iztro[6] = ["thai_duong", "vu_khuc", "thai_am", "thien_dong"];
  SI_HUA.iztro[8] = ["thien_luong", "tu_vi", "ta_phu", "vu_khuc"];
  // §6: 12 cung Tý..Hợi; "-" = sao không bao giờ tới cung đó
  const BRIGHT = {};
  Object.entries({
    tu_vi: "B M V V D V M M V V D V", thien_co: "M H D V L B M H D V L B", thai_duong: "H BD V M V V V D D B BD H",
    vu_khuc: "V M D L M B V M D L M B", thien_dong: "V BD L B B M H BD V B B M", liem_trinh: "B L M B L H B L M B L H",
    thien_phu: "M M M D M D V M D V M D", thai_am: "M M V H H H BD BD L V V M", tham_lang: "V M B L M H V M B L M H",
    cu_mon: "V BD M M H V V BD M M H V", thien_tuong: "M M M H D D M D M H D D", thien_luong: "M V M M M H M V H D M H",
    that_sat: "V M M V M B V M M V M B", pha_quan: "M V D H V B M V D H V B", van_xuong: "D M H L D M H L D M H L",
    van_khuc: "D M B V D M H V D M H V", kinh_duong: "H M - H M - H M - H M -", da_la: "- M H - M H - M H - M H",
    hoa_tinh: "H D M L H D M L H D M L", linh_tinh: "H D M L H D M L H D M L"
  }).forEach(([k, v]) => { BRIGHT[k] = v.split(" "); });
  // Bảng độ sáng kiểu Việt Nam (5 mức). Chính tinh: khớp 112/112 ô lá số mẫu trên một trang lập lá số phổ biến, và khớp bảng trong mã nguồn mở lasotuvi (13 sao; Thiên Phủ lấy từ lá số mẫu). Văn Xương/Văn Khúc ở Thìn: lá số mẫu ghi Đắc, lasotuvi ghi Hãm, theo lá số mẫu.
  const BRIGHT_VN = {};
  Object.entries({
    tu_vi: "B D M B V M M D M B V B", thien_co: "D D H M M V D D V M M H", thai_duong: "H D V V V M M D H H H H", vu_khuc: "V M V D M H V M V D M H",
    thien_dong: "V H M D H D H H M H H D", liem_trinh: "V D V H M H V D V H M H", thien_phu: "M B M B V D M D M B V D", thai_am: "V D H H H H H D V M M M",
    tham_lang: "H M D H V H H M D H V H", cu_mon: "V H V M H H V H D M H D", thien_tuong: "V D M H V D V D M H V D", thien_luong: "V D V V M H M D V H M H",
    that_sat: "M D M H H V M D M H H V", pha_quan: "M V H H D H M V H H D H", kinh_duong: "H D H H D H H D H H D H", da_la: "H D H H D H H D H H D H",
    hoa_tinh: "H H D D D D D H H H H H", linh_tinh: "H H D D D D D H H H H H", van_xuong: "H D H D D D H D H H D D", van_khuc: "H D H D D D H D H H D D"
  }).forEach(([k, v]) => { BRIGHT_VN[k] = v.split(" "); });

  // ===== Âm lịch từ thiên văn (#1) =====
  // Số ngày Julius lúc trưa của ngày Gregory
  const jdn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 2440588;
  const rad = Math.PI / 180, sin = x => Math.sin(x * rad);
  // Chênh giờ động lực - giờ UT, giây (đa thức Espenak & Meeus, dùng cho 1890-2110)
  function deltaT(y) {
    let t;
    if (y < 1920) { t = y - 1900; return -2.79 + t * (1.494119 + t * (-0.0598939 + t * (0.0061966 - t * 0.000197))); }
    if (y < 1941) { t = y - 1920; return 21.2 + t * (0.84493 + t * (-0.0761 + t * 0.0020936)); }
    if (y < 1961) { t = y - 1950; return 29.07 + t * (0.407 + t * (-1 / 233 + t / 2547)); }
    if (y < 1986) { t = y - 1975; return 45.45 + t * (1.067 + t * (-1 / 260 - t / 718)); }
    if (y < 2005) { t = y - 2000; return 63.86 + t * (0.3345 + t * (-0.060374 + t * (0.0017275 + t * (0.000651814 + t * 0.00002373599)))); }
    if (y < 2050) { t = y - 2000; return 62.92 + t * (0.32217 + t * 0.005589); }
    t = (y - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - y);
  }
  // Hiệu chỉnh sóc (Meeus, chương 49): [hệ số, bội M, bội M', bội F]; hệ số nhân E^|bội M|
  const NM = [[-.4072, 0, 1, 0], [.17241, 1, 0, 0], [.01608, 0, 2, 0], [.01039, 0, 0, 2], [.00739, -1, 1, 0], [-.00514, 1, 1, 0], [.00208, 2, 0, 0],
    [-.00111, 0, 1, -2], [-.00057, 0, 1, 2], [.00056, 1, 2, 0], [-.00042, 0, 3, 0], [.00042, 1, 0, 2], [.00038, 1, 0, -2], [-.00024, -1, 2, 0],
    [-.00007, 2, 1, 0], [.00004, 0, 2, -2], [.00004, 3, 0, 0], [.00003, 1, 1, -2], [.00003, 0, 2, 2], [-.00003, 1, 1, 2], [.00003, -1, 1, 2],
    [-.00002, -1, 1, -2], [-.00002, 1, 3, 0], [.00002, 0, 4, 0]];
  // Nhiễu hành tinh: [hệ số 1e-6, góc gốc, bước theo k]
  const NMP = [[325, 299.77, .107408], [165, 251.88, .016321], [164, 251.83, 26.651886], [126, 349.42, 36.412478], [110, 84.66, 18.206239], [62, 141.74, 53.303771],
    [60, 207.14, 2.453732], [56, 154.84, 7.30686], [47, 34.52, 27.261239], [42, 207.19, .121824], [40, 291.34, 1.844379], [37, 161.72, 24.198154], [35, 239.56, 25.513099], [23, 331.55, 3.592518]];
  // Thời điểm sóc thứ k (k=0: 6/1/2000), số ngày Julius theo UT
  function newMoon(k) {
    const T = k / 1236.85, T2 = T * T, E = 1 - .002516 * T - .0000074 * T2;
    const M = 2.5534 + 29.1053567 * k - .0000014 * T2, P = 201.5643 + 385.81693528 * k + .0107582 * T2, F = 160.7108 + 390.67050284 * k - .0016118 * T2;
    let jd = 2451550.09766 + 29.530588861 * k + .00015437 * T2 - .00017 * sin(124.7746 - 1.56375588 * k + .0020672 * T2);
    for (const [c, a, b, f] of NM) jd += c * E ** Math.abs(a) * sin(a * M + b * P + f * F);
    NMP.forEach(([c, a, b], i) => { jd += c * 1e-6 * sin(a + b * k - (i ? 0 : .009173 * T2)); });
    return jd - deltaT(2000 + k / 12.3685) / 86400;
  }
  // Hoàng kinh biểu kiến Mặt Trời, độ (Meeus, chương 25)
  function sunLon(jdUT) {
    const T = (jdUT + deltaT(2000 + (jdUT - 2451545) / 365.25) / 86400 - 2451545) / 36525, M = 357.52911 + T * (35999.05029 - .0001537 * T);
    const C = (1.914602 - T * (.004817 + .000014 * T)) * sin(M) + (.019993 - .000101 * T) * sin(2 * M) + .000289 * sin(3 * M);
    return mod(280.46646 + T * (36000.76983 + .0003032 * T) + C - .00569 - .00478 * sin(125.04 - 1934.136 * T), 360);
  }
  // Ngày địa phương chứa thời điểm jd; và cung trung khí (0..11) tại nửa đêm đầu ngày
  const localDay = (jd, tz) => Math.floor(jd + .5 + tz / 24);
  const sector = (day, tz) => Math.floor(sunLon(day - .5 - tz / 24) / 30);
  const kNear = day => Math.floor((day - 2451550.1) / 29.530588853);

  // Tháng 11 âm của năm dương y: tháng chứa Đông chí (270 độ). Trả về k của sóc đầu tháng.
  function month11(y, tz) {
    let s = jdn(y, 12, 19);
    while (sector(s + 1, tz) < 9) s++;            // s = ngày chứa Đông chí
    let k = kNear(s) + 1;
    while (localDay(newMoon(k), tz) > s) k--;
    return k;
  }
  // Các tháng từ tháng 11 năm y-1 tới trước tháng 11 năm y
  const suiCache = new Map();
  function sui(y, tz) {
    const key = y + "/" + tz;
    if (suiCache.has(key)) return suiCache.get(key);
    const a = month11(y - 1, tz), n = month11(y, tz) - a, start = [];
    for (let i = 0; i <= n; i++) start.push(localDay(newMoon(a + i), tz));
    let leapAt = 0;
    if (n === 13) for (let i = 1; i < 13 && !leapAt; i++) if (sector(start[i], tz) === sector(start[i + 1], tz)) leapAt = i;
    const list = [];
    for (let i = 0; i < n; i++) {
      const j = leapAt && i >= leapAt ? i - 1 : i;  // số tháng đếm từ tháng 11
      list.push({ start: start[i], end: start[i + 1], ly: j < 2 ? y - 1 : y, lm: (j + 10) % 12 + 1, leap: i === leapAt && !!leapAt });
    }
    suiCache.set(key, list);
    return list;
  }
  function lunarOfDay(day, y, tz) {
    const list = sui(y, tz), r = day < list[list.length - 1].end ? list : sui(y + 1, tz);
    const m = r.find(x => day >= x.start && day < x.end);
    return { ly: m.ly, lm: m.lm, ld: day - m.start + 1, leap: m.leap };
  }
  const same = (a, b) => a.ly === b.ly && a.lm === b.lm && a.ld === b.ld && a.leap === b.leap;
  function checkDate(y, m, d) {
    const t = new Date(Date.UTC(y, m - 1, d));
    if (![y, m, d].every(Number.isInteger) || y < 1900 || y > 2100 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) throw new RangeError("invalid-date");
  }
  // Mặc định "vn-historical": trước 1/1/1968 UTC+8, từ đó UTC+7 (theo bảng lịch Hồ Ngọc Đức); hoặc một số giờ cố định
  const VN_TZ = "vn-historical", DAY_1968 = jdn(1968, 1, 1);
  const checkTz = tz => { if (tz !== VN_TZ && (typeof tz !== "number" || !(tz >= -12 && tz <= 14))) throw new RangeError("invalid-tz"); return tz; };
  const tzOf = (tz, day) => tz === VN_TZ ? (day < DAY_1968 ? 8 : 7) : tz;
  const sourceOf = tz => "astro-utc" + (tz < 0 ? "" : "+") + tz;

  function solarToLunar(y, m, d, opts) {
    checkDate(y, m, d);
    const day = jdn(y, m, d), tz = tzOf(checkTz((opts || {}).tz ?? VN_TZ), day);
    return { ...lunarOfDay(day, y, tz), tz, lunarSource: sourceOf(tz) };
  }
  // Năm âm ly có tháng nào khác nhau giữa UTC+7 và UTC+8 không
  const months = (ly, tz) => [...sui(ly, tz), ...sui(ly + 1, tz)].filter(x => x.ly === ly).map(x => x.start + "/" + x.lm + x.leap).join();
  const diffCache = new Map();
  function yearDiffers(ly) { if (!diffCache.has(ly)) diffCache.set(ly, months(ly, 7) !== months(ly, 8)); return diffCache.get(ly); }

  // ===== Can Chi, nạp âm =====
  const pillar = (can, chi) => ({ can, chi, name: nm(STEMS[can].vi + " " + BRANCHES[chi].vi, STEMS[can].en + " " + BRANCHES[chi].en, STEMS[can].han + BRANCHES[chi].han) });
  const yearPillar = ly => pillar(mod(ly - 4, 10), m12(ly - 4));       // #2
  // #8: giá trị Can + giá trị Chi, quá 5 trừ 5
  const napAmHanh = (can, chi) => ["kim", "thuy", "hoa", "tho", "moc"][((can >> 1) + 1 + (chi % 6 >> 1) - 1) % 5];
  function napAm(can, chi) {
    let i = can; while (i % 12 !== chi) i += 10;                        // số thứ tự trong 60 hoa giáp
    const hanh = napAmHanh(can, chi);
    return { hanh, hanhName: ELEMENTS[hanh], name: NAP_AM[i >> 1] };
  }
  const canDan = canNam => (2 * canNam + 2) % 10;                       // #7 Ngũ Hổ Độn
  // #10: q = thương làm tròn lên, x = số bù; x lẻ lùi, x chẵn tiến
  function tuViAt(cuc, ld) { const q = Math.ceil(ld / cuc), x = q * cuc - ld; return m12(2 + q - 1 + (x % 2 ? -x : x)); }
  const siHuaOf = (can, table) => ["loc", "quyen", "khoa", "ky"].map((hoa, i) => ({ hoa, name: HOA[hoa], star: SI_HUA[table][can][i] }));

  const OPTS = { leapMode: ["split15", "prevMonth", "nextMonth"], lateZi: ["nextDay", "sameDay"], siHuaTable: ["vn", "iztro"], starVariants: ["vn", "iztro"], brightness: ["toan-thu", "vn"] };

  // ===== Lập lá số =====
  function buildChart(input, options) {
    const o = { tz: checkTz((options || {}).tz ?? VN_TZ) };
    for (const k in OPTS) {
      o[k] = (options || {})[k] ?? OPTS[k][0];
      if (!OPTS[k].includes(o[k])) throw new RangeError("invalid-" + k);
    }
    const { year, month, day, hour, minute = 0, gender, name } = input;
    checkDate(year, month, day);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) throw new RangeError("invalid-time");
    if (gender !== "male" && gender !== "female") throw new RangeError("invalid-gender");
    const male = gender === "male", flags = [], flag = (c, f) => { if (c) flags.push(f); };

    // Ngày giờ (#1-#4)
    const late = hour === 23, used = jdn(year, month, day) + (late && o.lateZi === "nextDay" ? 1 : 0);
    const tz = tzOf(o.tz, used), lunar = lunarOfDay(used, year, tz), h = ((hour + 1) >> 1) % 12;
    flag(late, o.lateZi === "nextDay" ? "late-zi-applied" : "late-zi-same-day");
    flag(lunar.leap, "leap-month-ambiguous");
    const differ = !same(lunarOfDay(used, year, 7), lunarOfDay(used, year, 8));
    flag(differ, "lunar-vn-cn-differ");
    flag(yearDiffers(lunar.ly), "lunar-vn-cn-differ-year");
    flag(o.tz === VN_TZ && tz === 8, "lunar-tz-historical-utc8");
    flag(differ && year < 1976, "lunar-historical-calendar");
    const m = lunar.lm + (lunar.leap && (o.leapMode === "nextMonth" || o.leapMode === "split15" && lunar.ld > 15) ? 1 : 0); // 13 = tháng Giêng khi an cung (mod 12)
    const d = lunar.ld, yp = yearPillar(lunar.ly), can = yp.can, chi = yp.chi;
    const duong = can % 2 === 0, dir = duong === male ? 1 : -1, tam = chi % 4;

    // Trụ tháng theo tháng âm đã quy (cùng số tháng dùng an cung); trụ giờ theo Can của ngày đang dùng
    const pillars = {
      year: yp, month: pillar((canDan(can) + m - 1) % 10, m12(m + 1)),
      day: pillar((used + 9) % 10, (used + 1) % 12), hour: pillar(((used + 9) % 10 * 2 + h) % 10, h)
    };

    // Mệnh, Thân, Cục (#5-#9)
    const menh = m12(m + 1 - h), than = m12(m + 1 + h);
    const palaces = BRANCHES.map((b, i) => {
      const p = PALACES[m12(i - menh)], c = (canDan(can) + m12(i - 2)) % 10;
      return { index: i, id: p.id, name: p.name, isMenh: i === menh, isThan: i === than, canChi: pillar(c, i), stars: [] };
    });
    const cuc = CUC[napAmHanh(palaces[menh].canChi.can, menh)], so = cuc.so;

    // Sao
    const at = {}, extra = {};
    const put = (id, pos, more) => { at[id] = m12(pos); if (more) extra[id] = more; };
    const tv = tuViAt(so, d), tp = m12(4 - tv);
    Object.entries({ tu_vi: 0, thien_co: 1, thai_duong: 3, vu_khuc: 4, thien_dong: 5, liem_trinh: 8 }).forEach(([k, v]) => put(k, tv - v));                                       // #11
    Object.entries({ thien_phu: 0, thai_am: 1, tham_lang: 2, cu_mon: 3, thien_tuong: 4, thien_luong: 5, that_sat: 6, pha_quan: 10 }).forEach(([k, v]) => put(k, tp + v));   // #12
    const phu = 4 + m - 1, bat = 10 - (m - 1), xuong = 10 - h, khuc = 4 + h, loc = LOC_TON[can];
    put("ta_phu", phu); put("huu_bat", bat);                            // #14
    put("van_xuong", xuong); put("van_khuc", khuc);                     // #15
    const kv = [3, 4, 6, 8].includes(can);                              // #16, §4.4
    flag(kv, "khoi-viet-label-disputed");
    put("thien_khoi", KHOI[can], kv && { flag: "khoi-viet-label-disputed", alt: VIET[can] });
    put("thien_viet", VIET[can], kv && { flag: "khoi-viet-label-disputed", alt: KHOI[can] });
    put("loc_ton", loc); put("kinh_duong", loc + 1); put("da_la", loc - 1); // #17
    // §4.5: "vn" = Hỏa theo chiều âm dương nam nữ, Linh ngược lại; "iztro" = cả hai thuận
    const vn = o.starVariants === "vn", hoa = [HOA_START[tam] + dir * h, HOA_START[tam] + h], linh = [LINH_START[tam] - dir * h, LINH_START[tam] + h];
    // §4.8: "vn" = từ Văn Khúc đếm nghịch, "iztro" = đếm thuận
    const quy = [khuc - (d - 2), khuc + d - 2], pick = (id, v) => put(id, v[vn ? 0 : 1], { alt: m12(v[vn ? 1 : 0]) });
    pick("hoa_tinh", hoa); pick("linh_tinh", linh); pick("thien_quy", quy);
    flags.push("hoa-linh-direction-disputed", "thien-quy-disputed");
    put("dia_khong", 11 - h); put("dia_kiep", 11 + h);                  // #19
    put("thien_ma", THIEN_MA[tam]);                                     // #21
    put("hong_loan", 3 - chi); put("thien_hy", 9 - chi);                // #20
    // #31, từ đây tới hết nhóm sao phụ
    put("thien_hinh", 9 + m - 1); put("thien_rieu", 1 + m - 1); put("thien_y", 1 + m - 1);
    put("tam_thai", phu + d - 1); put("bat_toa", bat - (d - 1)); put("an_quang", xuong + d - 2);
    put("thien_khoc", 6 - chi); put("thien_hu", 6 + chi);
    put("long_tri", 4 + chi); put("phuong_cac", 10 - chi); put("giai_than", 10 - chi);
    put("thai_phu", 6 + h); put("phong_cao", 2 + h);
    put("thien_thuong", menh + 5); put("thien_su", menh + 7);
    put("thien_duc", 9 + chi); put("nguyet_duc", 5 + chi); put("dau_quan", chi - (m - 1) + h);
    put("thien_quan", THIEN_QUAN[can]); put("thien_phuc", THIEN_PHUC[can]);
    put("thien_tru", THIEN_TRU[can], can === 9 && { flag: "thien-tru-quy-disputed", alt: 10 });
    flag(can === 9, "thien-tru-quy-disputed");
    put("thien_tai", menh + chi); put("thien_tho", than + chi);
    const co = 2 + 3 * Math.floor(m12(chi + 1) / 3); put("co_than", co); put("qua_tu", co - 4);
    put("hoa_cai", THIEN_MA[tam] + 2); put("kiep_sat", THIEN_MA[tam] + 3); put("dao_hoa", THIEN_MA[tam] + 7);
    put("thien_khong", chi + 1); put("pha_toai", [5, 1, 9][chi % 3], { alt: [9, 1, 5][chi % 3] }); // §4.9
    flag(chi % 3 !== 1, "pha-toai-disputed");
    put("van_tinh", loc + 3); put("duong_phu", loc + 5); put("quoc_an", loc + 8); put("luu_ha", LUU_HA[can]);
    put("thien_giai", 8 + (m - 1)); put("dia_giai", 7 + m - 1); put("thien_la", 4); put("dia_vong", 10);
    THAI_TUE.forEach((id, i) => put(id, chi + i));                      // #22
    BAC_SI.forEach((id, i) => put(id, loc + dir * i));                  // #23

    // Tứ Hóa (#13, §3)
    const siHua = siHuaOf(can, o.siHuaTable).map(x => ({ ...x, palace: at[x.star] }));
    flags.push("si-hua-table-" + o.siHuaTable);
    flag(can === 6 || can === 8, "si-hua-canh-nham-disputed");
    for (const id of ids) {
      const s = STARS[id], x = extra[id] || {}, st = { id, name: s.name, kind: s.kind };
      const bt = o.brightness === "vn" ? BRIGHT_VN : BRIGHT; if (bt[id]) st.brightness = bt[id][at[id]];               // #30, §6
      const hz = siHua.find(z => z.star === id); if (hz) st.siHua = hz.hoa;
      st.flags = s.flags.concat(x.flag || []);
      if (id === "pha_toai" && chi % 3 === 1) st.flags = ["no-classical-source"]; // nhóm chi này hai phần mềm trùng nhau
      if (x.alt !== undefined && x.alt !== at[id]) st.altPalace = x.alt; // vị trí theo phái còn lại
      palaces[at[id]].stars.push(st);
    }
    flags.push(o.brightness === "vn" ? "brightness-vn" : "brightness-toan-thu");

    // Tràng Sinh, đại vận, tiểu hạn, Tuần, Triệt (#24-#28)
    flag((dir === 1) !== male, "trang-sinh-direction-disputed");
    const triet = m12(8 - 2 * (can % 5)), tuan = m12(chi - can + 10), th = TIEU_HAN[tam], g = male ? 1 : -1;
    palaces.forEach((p, i) => {
      p.trangSinh = TRANG_SINH[m12(dir * (i - TRANG_SINH_START[so]))];
      const from = so + 10 * m12(dir * (i - menh)), age = m12(g * (i - th)) + 1;
      p.daiVan = { from, to: from + 9 };
      p.tieuHan = { firstAge: age, chi: (chi + age - 1) % 12 };         // tuổi mụ, lặp lại sau mỗi 12 năm
      p.triet = i === triet || i === triet + 1;
      p.tuan = i === tuan || i === tuan + 1;
    });
    const thanChu = THAN_CHU[chi % 6];
    flag(chi % 6 === 0, "than-chu-disputed");

    return {
      version: 1, input: { year, month, day, hour, minute, gender, ...(name ? { name } : {}) }, options: o,
      lunar: { year: lunar.ly, month: lunar.lm, day: d, leap: lunar.leap, monthUsed: (m - 1) % 12 + 1 }, lunarSource: sourceOf(tz),
      pillars, hourBranch: h, banMenh: napAm(can, chi), cuc: { so, hanh: Object.keys(CUC).find(k => CUC[k] === cuc), name: cuc.name },
      amDuong: { yin: !duong, name: nm((duong ? "Dương" : "Âm") + (male ? " Nam" : " Nữ"), (duong ? "Yang" : "Yin") + (male ? " Male" : " Female"), (duong ? "陽" : "陰") + (male ? "男" : "女")) },
      direction: dir, menh, than, menhChu: { id: MENH_CHU[menh], name: STARS[MENH_CHU[menh]].name }, thanChu: { id: thanChu, name: STARS[thanChu].name },
      siHua, palaces, flags
    };
  }

  // Lưu niên (#29). Không có lưu Xương Khúc: thiếu nguồn.
  function liuNian(chart, year) {
    if (!Number.isInteger(year) || year < chart.lunar.year || year > chart.lunar.year + 150) throw new RangeError("invalid-year");
    const p = yearPillar(year), age = year - chart.lunar.year + 1, find = id => chart.palaces.find(x => x.stars.some(s => s.id === id)).index;
    const loc = LOC_TON[p.can], dv = chart.palaces.find(x => age >= x.daiVan.from && age <= x.daiVan.to);
    return {
      year, canChi: p, age, thaiTue: p.chi,
      palaces: BRANCHES.map((b, i) => ({ index: i, id: PALACES[m12(i - p.chi)].id, name: PALACES[m12(i - p.chi)].name })),
      siHua: siHuaOf(p.can, chart.options.siHuaTable).map(x => ({ ...x, palace: find(x.star) })),
      locTon: loc, kinhDuong: m12(loc + 1), daLa: m12(loc - 1),
      tieuHan: chart.palaces.find(x => (age - x.tieuHan.firstAge) % 12 === 0).index, daiVan: dv ? dv.index : null,
      flags: ["si-hua-table-" + chart.options.siHuaTable].concat(p.can === 6 || p.can === 8 ? "si-hua-canh-nham-disputed" : [])
    };
  }

  return { solarToLunar, buildChart, liuNian, STARS, PALACES, STEMS, BRANCHES, BRIGHTNESS, HOA, ELEMENTS, FLAGS, OPTIONS: OPTS };
});

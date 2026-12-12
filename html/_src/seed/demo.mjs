// Hand-written demo content for the 4S Media pitch. Dates are relative to ANCHOR;
// the browser store shifts them so the demo always looks current.
export const ANCHOR = '2026-12-02';
export const ADMIN = { user: 'admin', pass: '4smedia' };

export const SPORTS = [
  { key: 'football', slug: 'bong-da', name: 'Bóng đá' },
  { key: 'pickleball', slug: 'pickleball', name: 'Pickleball' },
  { key: 'tennis', slug: 'tennis', name: 'Tennis' },
  { key: 'volleyball', slug: 'bong-chuyen', name: 'Bóng chuyền' },
];

const yt = id => `https://www.youtube.com/watch?v=${id}`;
export const VIDEOS = {
  'bong-da': ['mueQyCZAjME', '1qieImiKaNc', 'czPZCUNcZLg', 'VGHcG7G6QsQ', '4eZX0Mo6OG8', 'qi80Iu3cVgs', '6N_X5fn9coo', 'akpzJ4OLSfE'],
  pickleball: ['PMRSb3ogWq4', 'MwO485MH6R4', 'kzwXfHIKl3g', 'bf0ClEz_XhE'],
  tennis: ['ZKFeBLroSdM', 'rp9ss4Q8r0c', '1v74wTvS9Fc'],
  'bong-chuyen': ['yDqotGIG8aQ', 'WQF_A6bsnlI', '9kdKdTsQ9Qs', 'bSy1Vr_vykg'],
};
let driveN = 0;
export const drive = () => `https://drive.google.com/drive/folders/4smedia-demo-${String(++driveN).padStart(3, '0')}`;

// ---- set-based sports: teams + matches (day = offset from ANCHOR) ----
const COLORS = ['#b81f27', '#0e3b29', '#1f4e9c', '#7d5f14', '#5b2a86', '#0b6e6e', '#a3461b', '#2f5d34'];
const mkTeams = (base, names) => names.map((n, i) => ({ id: base + i, name: n, shortName: n.split(' ').slice(-1)[0], color: COLORS[i % COLORS.length] }));

const setTournament = ({ id, sport, name, short, venue, start, end, teams, games }) => {
  const T = mkTeams(id * 10, teams);
  let mid = sport === 'tennis' ? 5000 + (id - 101) * 50 : 6000 + (id - 201) * 50;
  const matches = games.map(([d, time, h, a, sets, extra = {}]) => {
    const finished = sets && !extra.live;
    return {
      id: mid++, sport, tournamentId: id, friendly: false, day: d, matchTime: time, pitch: extra.court || (sport === 'tennis' ? 'Sân 1' : 'Nhà thi đấu A'),
      round: extra.round || 'Vòng bảng', homeTeamId: T[h].id, awayTeamId: T[a].id,
      status: extra.live ? 'Đang diễn ra' : finished ? 'Đã kết thúc' : 'Chưa diễn ra',
      live: !!extra.live, sets: sets || null, ht: null, cards: null,
      youtubeUrl: extra.yt ? yt(extra.yt) : null, photosUrl: finished && extra.yt ? drive() : null,
    };
  });
  return { id, sport, name, short, venue, startDay: start, endDay: end, format: 'sets', cover: null, logo: null, D: { teams: T, matches } };
};

export const SET_TOURNAMENTS = [
  setTournament({
    id: 101, sport: 'tennis', name: 'Giải Tennis Doanh Nhân Đà Nẵng mở rộng 2026', short: 'Tennis Doanh Nhân', venue: 'CLB Tennis Tiên Sơn', start: -4, end: 3,
    teams: ['Lê Quang Huy', 'Trần Minh Đức', 'Nguyễn Hoàng Phúc', 'Phạm Gia Bảo', 'Võ Thành Nhân', 'Đặng Văn Khoa'],
    games: [
      [-4, '07:30', 0, 1, [[6, 4], [6, 3]], { yt: 'ZKFeBLroSdM' }], [-4, '09:00', 2, 3, [[4, 6], [6, 3], [7, 5]], { yt: 'rp9ss4Q8r0c' }],
      [-3, '07:30', 4, 5, [[6, 2], [6, 2]]], [-2, '07:30', 0, 2, [[7, 6], [3, 6], [6, 4]], { yt: '1v74wTvS9Fc' }],
      [-1, '08:00', 1, 4, [[6, 1], [6, 4]]], [-1, '09:30', 3, 5, [[2, 6], [6, 7]]],
      [0, '16:00', 0, 4, [[6, 4], [2, 3]], { live: true, yt: 'ZKFeBLroSdM', court: 'Sân trung tâm' }],
      [0, '17:30', 2, 5, null, { yt: 'rp9ss4Q8r0c' }], [1, '16:00', 1, 3, null], [2, '16:00', 0, 5, null], [3, '16:00', 2, 4, null, { round: 'Chung kết' }],
    ],
  }),
  setTournament({
    id: 102, sport: 'tennis', name: 'Giải Tennis Đôi Nam Nữ Sơn Trà Cup', short: 'Sơn Trà Cup', venue: 'Sân Tennis Sơn Trà', start: -12, end: -6,
    teams: ['Hùng – Lan', 'Tuấn – Mai', 'Khánh – Vy', 'Long – Thảo'],
    games: [
      [-12, '15:00', 0, 1, [[6, 3], [6, 4]]], [-11, '15:00', 2, 3, [[3, 6], [6, 4], [10, 8]]], [-10, '15:00', 0, 2, [[6, 7], [6, 2], [6, 3]]],
      [-9, '15:00', 1, 3, [[6, 0], [6, 2]]], [-7, '15:00', 0, 3, [[6, 4], [6, 4]], { yt: '1v74wTvS9Fc' }], [-6, '16:00', 1, 2, [[4, 6], [7, 5], [6, 3]], { round: 'Chung kết', yt: 'rp9ss4Q8r0c' }],
    ],
  }),
  setTournament({
    id: 201, sport: 'bong-chuyen', name: 'Giải Bóng chuyền Hơi Phường Hải Châu 2026', short: 'Bóng chuyền Hải Châu', venue: 'Nhà thi đấu Hải Châu', start: -5, end: 4,
    teams: ['Thanh Bình', 'Phước Ninh', 'Hòa Cường', 'Bình Hiên', 'Nam Dương', 'Thạch Thang'],
    games: [
      [-5, '19:00', 0, 1, [[25, 21], [23, 25], [25, 19]], { yt: 'yDqotGIG8aQ' }], [-5, '20:30', 2, 3, [[25, 17], [25, 22]]],
      [-3, '19:00', 4, 5, [[18, 25], [25, 23], [15, 13]], { yt: 'WQF_A6bsnlI' }], [-2, '19:00', 0, 2, [[25, 23], [25, 20]]],
      [-1, '19:00', 1, 4, [[22, 25], [25, 18], [12, 15]], { yt: '9kdKdTsQ9Qs' }],
      [0, '19:00', 3, 5, [[25, 22], [19, 25], [8, 6]], { live: true, yt: 'bSy1Vr_vykg' }],
      [0, '20:30', 0, 4, null, { yt: 'yDqotGIG8aQ' }], [1, '19:00', 1, 2, null], [2, '19:00', 3, 0, null], [4, '19:30', 0, 2, null, { round: 'Chung kết' }],
    ],
  }),
  setTournament({
    id: 202, sport: 'bong-chuyen', name: 'Giải Bóng chuyền Nữ Công Nhân KCN Hòa Khánh', short: 'Bóng chuyền nữ Hòa Khánh', venue: 'Nhà văn hoá KCN Hòa Khánh', start: -20, end: -14,
    teams: ['Dệt may Hòa Thọ', 'Điện tử Foster', 'Thép Đà Nẵng', 'Mabuchi'],
    games: [
      [-20, '18:00', 0, 1, [[25, 20], [25, 18]]], [-19, '18:00', 2, 3, [[21, 25], [25, 23], [15, 11]]], [-17, '18:00', 0, 2, [[25, 23], [22, 25], [15, 13]]],
      [-16, '18:00', 1, 3, [[25, 19], [25, 21]]], [-14, '19:00', 0, 1, [[25, 22], [25, 23]], { round: 'Chung kết', yt: 'WQF_A6bsnlI' }],
    ],
  }),
];

export const PICKLEBALL = [
  { id: 301, sport: 'pickleball', name: 'Giải Pickleball 4S Media Open 2026', short: '4S Pickleball Open', venue: 'Sân Pickleball Mỹ Khê', startDay: 0, endDay: 1, format: 'event', cover: null, logo: null,
    watchUrl: yt('PMRSb3ogWq4'), photosUrl: drive(), live: true, info: 'Nội dung đôi nam, đôi nữ, đôi nam nữ trình độ 3.0–4.0. 64 VĐV đến từ 12 CLB khu vực miền Trung.' },
  { id: 302, sport: 'pickleball', name: 'Pickleball Doanh Nhân Đà Nẵng – Cúp Sông Hàn', short: 'Cúp Sông Hàn', venue: 'Cung thể thao Tiên Sơn', startDay: -9, endDay: -8, format: 'event', cover: null, logo: null,
    watchUrl: yt('kzwXfHIKl3g'), photosUrl: drive(), info: 'Giải giao lưu dành cho hội viên các CLB doanh nhân, 48 cặp đấu thi đấu vòng tròn và loại trực tiếp.' },
  { id: 303, sport: 'pickleball', name: 'Giải Pickleball Phong trào Ngũ Hành Sơn', short: 'Pickleball Ngũ Hành Sơn', venue: 'Sân Pickleball An Thượng', startDay: 6, endDay: 7, format: 'event', cover: null, logo: null,
    watchUrl: yt('bf0ClEz_XhE'), photosUrl: null, info: 'Mở đăng ký đến hết ngày thi đấu trước 3 ngày. Nội dung đơn nam, đôi nam nữ.' },
];

// Friendlies: [day, time, sport, home, away, pitch, score|sets|null, extra]
const fr = [
  [-6, '17:30', 'bong-da', 'FC Báo Đà Nẵng', 'FC Viettel Đà Nẵng', 'Sân Chuyên Việt', [4, 2], { yt: 'czPZCUNcZLg' }],
  [-4, '18:00', 'bong-da', 'Hội Doanh nhân trẻ', 'CLB Cựu sinh viên Bách khoa', 'Sân 6C Tuyên Sơn', [1, 1], { yt: 'VGHcG7G6QsQ', ht: [0, 1], cards: { home: { y: 2, r: 0 }, away: { y: 1, r: 1 } } }],
  [-2, '19:00', 'bong-chuyen', 'Hải Châu All Stars', 'Sơn Trà Veterans', 'Nhà thi đấu Hải Châu', [[25, 20], [25, 23]], { yt: 'yDqotGIG8aQ' }],
  [0, '17:00', 'bong-da', 'FC 4S Media', 'FC Shop Nga Anh Nguyễn', 'Sân 6D Tuyên Sơn', [2, 1], { live: true, yt: 'mueQyCZAjME', ht: [1, 1] }],
  [1, '18:30', 'bong-da', 'CLB Bác sĩ Đà Nẵng', 'CLB Luật sư Đà Nẵng', 'Sân Chuyên Việt', null, { yt: '1qieImiKaNc' }],
  [2, '07:00', 'tennis', 'Lê Quang Huy', 'Khách mời Hà Nội', 'Sân Tennis Sơn Trà', null, {}],
  [3, '18:00', 'bong-da', 'FC Kiến trúc sư', 'FC Ngân hàng Đà Nẵng', 'Sân 6C Tuyên Sơn', null, {}],
  [5, '19:00', 'bong-chuyen', 'Nữ Hòa Khánh', 'Nữ Liên Chiểu', 'Nhà văn hoá KCN Hòa Khánh', null, {}],
];
export const FRIENDLIES = fr.map(([day, time, sport, home, away, pitch, sc, x], i) => {
  const isSets = sport !== 'bong-da';
  const finished = sc && !x.live;
  return {
    id: 7000 + i, sport, tournamentId: null, friendly: true, day, matchTime: time, pitch, round: 'Giao hữu',
    homeTeamId: null, awayTeamId: null, homeLabel: home, awayLabel: away,
    homeScore: !isSets && sc ? sc[0] : null, awayScore: !isSets && sc ? sc[1] : null, sets: isSets ? sc || null : null,
    status: x.live ? 'Đang diễn ra' : finished ? 'Đã kết thúc' : 'Chưa diễn ra', live: !!x.live,
    ht: x.ht || null, cards: x.cards || null, youtubeUrl: x.yt ? yt(x.yt) : null, photosUrl: finished && x.yt ? drive() : null,
  };
});

export const HIGHLIGHTS = [
  ['bong-da', 'mueQyCZAjME', 'Chung kết SV7 Thiên Khôi Cup: ĐH Công nghệ GTVT – FPT Polytechnic Đà Nẵng', -3],
  ['bong-da', '1qieImiKaNc', 'Highlight: ĐH Công nghiệp TP.HCM – ĐH Tài chính Marketing', -6],
  ['bong-da', 'czPZCUNcZLg', 'Coca – SHB FC: sức mạnh tuyệt đối ở VSC 2026', -8],
  ['bong-da', 'VGHcG7G6QsQ', 'Chung kết Hyundai Thành Công Cup: Đại Từ – Thiên Khôi FC', -12],
  ['bong-da', '4eZX0Mo6OG8', 'Champions Cup CEO Đà Nẵng: CEO Friends 3–0 Sao Vàng FC', -4],
  ['bong-da', 'qi80Iu3cVgs', 'Champions Cup CEO Đà Nẵng: Việt Hùng FC 2–3 CEO Đà Nẵng', -4],
  ['pickleball', 'PMRSb3ogWq4', 'Chung kết pickleball: Quang Dương, Thiên Bảo – Lý Hoàng Nam, Minh Quân', -2],
  ['pickleball', 'MwO485MH6R4', 'Chung kết đồng đội Pickleball World Cup: Việt Nam – Mỹ', -9],
  ['pickleball', 'kzwXfHIKl3g', 'Chung kết 300 triệu: Vinh Hiển & Sophia Huỳnh Trần – Hoàng Nam & Roos van Reek', -14],
  ['pickleball', 'bf0ClEz_XhE', 'Hoàng Nam & Nick Khamphi đối đầu Quang Dương & Harsh Mehta', -20],
  ['tennis', 'ZKFeBLroSdM', 'Lý Hoàng Nam – Antony Susanto, play-off Davis Cup nhóm II', -5],
  ['tennis', 'rp9ss4Q8r0c', 'Ben Shelton – Arthur Fils: set quyết định bùng nổ', -7],
  ['tennis', '1v74wTvS9Fc', 'Cerundolo – Berrettini, vòng 4 Roland Garros', -16],
  ['bong-chuyen', 'yDqotGIG8aQ', 'Set 5 quyết định: bóng chuyền nữ Việt Nam lần đầu thắng Thái Lan', -1],
  ['bong-chuyen', 'WQF_A6bsnlI', 'Thái Lan – Việt Nam: chung kết bóng chuyền nữ SEA Games 33', -10],
  ['bong-chuyen', '9kdKdTsQ9Qs', 'Nhật Bản – Việt Nam: màn trình diễn của Thanh Thúy', -18],
].map(([sport, youtubeId, title, day], i) => ({ id: i + 1, sport, youtubeId, title, day }));

// Products: real photos (square-cropped) at /assets/img/shop/{slug}.webp
export const PRODUCTS = [
  ['bong-da', 'bong-da-san-7-pro', 'Bóng đá sân 7 4S Pro số 5', 450000, 389000, 'ball-football', 'Bóng khâu máy, vỏ PU chống nước, đạt chuẩn thi đấu sân cỏ nhân tạo.'],
  ['bong-da', 'giay-tf-strike', 'Giày đá bóng TF Strike', 890000, null, 'shoe', 'Đế TF cao su đúc, đinh dăm bám sân, form ôm chân người Việt.'],
  ['bong-da', 'ao-dau-4s-home', 'Áo đấu 4S Home (in tên số)', 220000, 179000, 'jersey', 'Vải thun lạnh thoáng khí, in tên số miễn phí cho đơn từ 10 áo.'],
  ['bong-da', 'gang-tay-thu-mon', 'Găng tay thủ môn Grip Latex', 350000, null, 'gloves', 'Mút latex 4mm, có xương bảo vệ ngón.'],
  ['bong-da', 'bo-coc-tap-12', 'Bộ cọc và nấm tập luyện (12 món)', 260000, 215000, 'cones', 'Dụng cụ tập phản xạ, chuyền bóng, chạy chỗ cho đội phong trào.'],
  ['pickleball', 'vot-pickleball-carbon', 'Vợt Pickleball Carbon T700 16mm', 1850000, 1590000, 'paddle', 'Mặt carbon T700 tạo xoáy, lõi tổ ong 16mm kiểm soát tốt.'],
  ['pickleball', 'bong-pickleball-outdoor', 'Bóng Pickleball Outdoor 40 lỗ (hộp 6)', 320000, null, 'ball-pickle', 'Bóng thi đấu ngoài trời, độ nảy ổn định.'],
  ['pickleball', 'combo-vot-pickleball', 'Combo vợt Pickleball + 2 bóng', 990000, 850000, 'combo', 'Vợt mặt sợi thủy tinh, cán bọc êm, kèm 2 bóng thi đấu ngoài trời. Phù hợp người mới chơi.'],
  ['tennis', 'vot-tennis-285g', 'Vợt Tennis Graphite 285g', 2650000, null, 'racket', 'Khung graphite, cân bằng nhẹ đầu, hợp người chơi phong trào.'],
  ['tennis', 'bong-tennis-hop-4', 'Bóng Tennis thi đấu (hộp 4)', 180000, 159000, 'ball-tennis', 'Bóng nỉ cao cấp, áp suất chuẩn ITF.'],
  ['tennis', 'combo-vot-tennis', 'Combo vợt Tennis tập luyện + 2 bóng', 1290000, 1090000, 'combo', 'Vợt khung nhôm nhẹ, đã căng cước sẵn, kèm 2 bóng tập. Hợp người mới chơi phong trào.'],
  ['bong-chuyen', 'bong-chuyen-thi-dau', 'Bóng chuyền thi đấu da PU', 590000, 499000, 'ball-volley', 'Da PU mềm, cảm giác bóng tốt khi chuyền và đập.'],
  ['bong-chuyen', 'luoi-bong-chuyen', 'Lưới bóng chuyền tiêu chuẩn', 650000, null, 'net', 'Lưới dù sợi PE, có cáp thép, dài 9,5m.'],
  ['bong-chuyen', 'bao-goi-bong-chuyen', 'Bảo vệ gối bóng chuyền (đôi)', 210000, 175000, 'knee', 'Đệm mút dày, co giãn 4 chiều.'],
  ['bong-da', 'binh-nuoc-4s', 'Bình nước thể thao 4S 750ml', 120000, null, 'bottle', 'Nhựa Tritan không BPA, nắp bật một tay.'],
].map(([sport, slug, name, price, salePrice, _kind, desc], i) => ({ id: i + 1, slug, sport, name, price, salePrice, image: `/assets/img/shop/${slug}.webp`, desc, stock: 10 + (i * 7) % 40 }));

export const JOBS = [
  { slug: 'quay-phim-livestream', title: 'Quay phim livestream bóng đá', type: 'Bán thời gian', place: 'Đà Nẵng', salary: '350.000đ – 500.000đ / buổi',
    desc: 'Vận hành máy quay tại sân cho các trận livestream phong trào, phối hợp với đạo diễn hình ảnh.', reqs: ['Có kinh nghiệm cầm máy quay sự kiện', 'Chủ động đi lại buổi tối và cuối tuần', 'Ưu tiên biết bóng đá'] },
  { slug: 'binh-luan-vien', title: 'Bình luận viên bóng đá phong trào', type: 'Cộng tác viên', place: 'Đà Nẵng', salary: 'Theo trận',
    desc: 'Bình luận trực tiếp các trận sân 7, sân 11 và dẫn lễ khai mạc, bế mạc giải.', reqs: ['Giọng nói rõ, truyền cảm', 'Am hiểu luật bóng đá', 'Có video bình luận mẫu là lợi thế'] },
  { slug: 'dung-highlight', title: 'Biên tập viên dựng highlight', type: 'Toàn thời gian', place: 'Đà Nẵng / Remote', salary: '9 – 14 triệu',
    desc: 'Dựng highlight, video tổng kết giải và nội dung ngắn cho TikTok, Facebook, YouTube.', reqs: ['Thành thạo Premiere hoặc DaVinci Resolve', 'Có portfolio thể thao', 'Giao trong ngày với highlight trận'] },
  { slug: 'thiet-ke-do-hoa', title: 'Thiết kế đồ hoạ truyền thông giải đấu', type: 'Toàn thời gian', place: 'Đà Nẵng', salary: '8 – 12 triệu',
    desc: 'Thiết kế poster, lịch thi đấu, thẻ cầu thủ, backdrop và đồ hoạ tỉ số trực tiếp.', reqs: ['Thành thạo Photoshop, Illustrator', 'Có gu thiết kế thể thao', 'Biết After Effects là lợi thế'] },
  { slug: 'sale-shop-the-thao', title: 'Nhân viên bán hàng Shop thể thao', type: 'Toàn thời gian', place: 'Đà Nẵng', salary: '7 triệu + hoa hồng',
    desc: 'Tư vấn dụng cụ bóng đá, pickleball, tennis cho khách tại shop và online.', reqs: ['Yêu thể thao', 'Giao tiếp tốt', 'Có thể làm ca tối'] },
];

export const BANNERS = [
  { id: 1, art: 'banner-pickleball', title: 'Vợt Pickleball Carbon – giảm 14%', sub: 'Chỉ còn 1.590.000đ · Giao nhanh Đà Nẵng', href: '/shop/vot-pickleball-carbon' },
  { id: 2, art: 'banner-football', title: 'Đồng phục đội bóng in tên số', sub: 'Từ 179.000đ/áo · Miễn phí in cho đơn 10 áo', href: '/shop/ao-dau-4s-home' },
  { id: 3, art: 'banner-shop', title: 'Shop thể thao 4S', sub: 'Bóng, giày, vợt, phụ kiện chính hãng', href: '/shop' },
].map((b, i) => ({ ...b, image: ['/assets/img/ads/ad-shop-wide.png', '/assets/img/ads/ad-kit-wide.png', '/assets/img/ads/ad-catfish.png'][i], imageMb: ['/assets/img/ads/ad-shop-mb.png', '/assets/img/ads/ad-kit-mb.png', '/assets/img/ads/ad-catfish.png'][i] }));

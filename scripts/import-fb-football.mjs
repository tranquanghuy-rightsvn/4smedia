// One-off (13/12/2026): replace every football tournament and football friendly in D1 with the
// matches 4S MEDIA posted on its Facebook page from 10/11 to 13/12/2026. Other sports are kept.
// Scores are 0-0 until an editor enters the real ones. Watch link = the Facebook post (or YouTube),
// photos link = the Google Photos album from the photos post.
// Usage: node scripts/import-fb-football.mjs <out.sql>   then   npx wrangler d1 execute 4smedia --remote --file <out.sql>
import { writeFileSync } from 'node:fs';

const out = process.argv[2];
if (!out) { console.error('Usage: node scripts/import-fb-football.mjs <out.sql>'); process.exit(1); }

const PAGE = '61560925283652';
const fb = id => id.startsWith('r:') ? `https://www.facebook.com/reel/${id.slice(2)}` : `https://www.facebook.com/${PAGE}/posts/${id}`;
const gp = id => `https://photos.app.goo.gl/${id}`;
const yt = id => `https://www.youtube.com/watch?v=${id}`;
// YouTube video linked from each Facebook post (read from the post's link preview, 13/12/2026).
// Posts not listed here are photo posts, notices or Facebook-only lives: their link stays the Facebook post.
const YT = {
  pfbid02ngfinkYhVC7RqBoMbnriaXkgep2jvZv4K9UH8nxuWqtUb67yLNY4wuKL163gfV9Nl: 'iroiBLF8e9U',
  pfbid02xShosBLbDzJksuVCYm1ru293okeDjXqRN5EBwUkqqaA1CfPBcDpvdS9UHt8txRZol: 'eYHEmYLUN-E',
  pfbid0REmNgMNkwzHTMzZKeJtRPZs35UeH1u1frE6P36pGb7M8vKSYoBCDdZSNF6ki498zl: 'Kb4QEuLxuqc',
  pfbid02jk5hQx1dXocywcuy3EWetpQMqpi5d48eaxkLEpyiZ3kvhnWXKae7mkxyASpkg355l: 'gc5Zcq4v9o8',
  pfbid036qtb83a6quKaqm9CfJAYpAaQWf1WFdUCnm1E3wjDSwazXV2H53vrjBry16NYB3PYl: 'jl4bbx1wvgI',
  pfbid0zTfktDvH6qaYSUiCPZ9mfzEBpWShQnTb7QGr8YhJYobeyrozGLaTy18K1Y67eXujl: 'KRec67TWx-k',
  pfbid0AjxUU1fuRyC8cVam924QdJstDwR7M1cxgcsp5iQJ2ntnTqMjB9ZKSdKcgjJvCFxDl: 'kWtPkuKVaXc',
  pfbid034ZXabeUMVsWnBbKNftBwoZzCbjF7GyEAbEM9r2p2cnNFBueeLcnaPzzEvCYrGpe3l: 'q4iZtI1ekMM',
  pfbid02xLv59ChSBbt5sX7LCoqqKuvoL1ooyzZsRzNeNuC4qsd3MpEUpUeANaJHEXDFZwjRl: 'Q29_ILq_Pak',
  pfbid0nD9YMfcZ8PK2S8vZ9eNVfiZNFPiagtM2p5G3S3fuwkfz4rGWPAwiSUxNebFjcqAKl: 'oercIztnhhI',
  pfbid02XsBegX9HNxLR3WV1Vjab7DmAYoxrbpCBsKaN7sc8z7bo2bxZw18vCmrKL9TtxnEwl: 'A8ddP1zSV90',
  pfbid029rJLvvnLt1BK1n4JscJquommf2j3SXAtbE6rredjPiXDULPCBmUu3d91HeaPsc1dl: 'Ch5xznSj88A',
  pfbid0FduPCBd32vXVfCVaH4DK7e5JxmCESjgysaLKACtgmMH6vwQzums1cQTDJXkdKjftl: 'IBJu73omxD0',
  pfbid0k3ZE8bfjW9aqtgjAbtE5FBmHVLYdG56PGGhXpHt1hJq88ofrvzJGYC3m2mLjYyvvl: 'Z7_3m27mQ8Y',
  pfbid0yy4Cb8BKsQcTS7pSvkcewbJtE2FzP3nG2dnthSABjC22PAfuYPbW4zceogtDrNbrl: 'cEdB3gWJ7_k',
  pfbid0tcToKyMPRet6csvcGNJQXhV9BuuNNy8BVa1zvYdSotu6fVwGpkm9Hs4Mv3SJmiCsl: 'yZPvu7sCei8',
  pfbid02dy2SQQ8B8kKHLbDfw79NfpMMYM7LMAjKeDbAP8hMMaFmwivVW2qXBbmuY6nb9mo3l: 'dhewUR6mQ-Q',
  pfbid02jdxyybkFYZBLgGt8dSJ4V38hoJdxbCQRVcHB1fcjNZzbRdPK7ZijFY81UGuNi9dzl: '_CdIEJ7n0XE',
  pfbid0U8J3LUn8uZHxFpYya9AUsNyiRW5AG1csQ4xiwN4H4bjLQC8z6cknRahpi6tpuhdbl: 'hRxQ7-y1rfE',
  pfbid0ya1iFbZypmNuLyVHdncQ425mLbz3XEuD8hukhRAQ9Z7dBLod3q2rftJNLnd95ALMl: 'p2aQEfZ1JdI',
  pfbid02jRxFJYN9GGykdus4aBmD2ewePrV9Bzbz5SS8Z6vPXDnskCWnApqL9PAuKxsrAY1Kl: '2qmSopXB1N8',
  pfbid02Rh5rTyNHFou6NAv3BnpA8hPhnyQxE6amff2p4BGPt6FSBkCHEQJQx7Ko7stNi35gl: '463e6W6Rk_s',
  pfbid02njBPABGQzrtBu2qf4rGGUoKBRziVueePkUBJa2RmjxbQh6csPcyh2gZxGSGeYtvpl: 'oOvaDmhAvso',
  pfbid02Qcj4KV44zkV9sNnvf5mvc4cCNJeUt2f7EhTjT3jKX2Kts2L2vVLVsb7x4QGFsdxHl: '_apk0dfXLWk',
  pfbid0bdAkEGVbqRf6RKpx6d6YTJeDeqXHtEu2FRSJefMkhFoVv2rgh4urUtuVzTcR6TQUl: 'jJDdmZRdZ0M',
  pfbid0RFXiMmfBSzRB8zjfkFgGrAprJBEaXwbjNHfBniqWDsGo7Qr42MWYB9KnN2XC9WoBl: 'Xx0cc7Zxeco',
  pfbid0YxJsQtHBQg2asaUEJ5GGmxLLmz4cPKSbN3zYTsuWUUki7BySNVaorNGm6vEMb6uCl: '4wPbPyU2Nn4',
  pfbid0VFpXaqyp6Dun56w5pjPqQ6XrGs14Q8Wy5YLqvkKYsaQnqRWnt1bjEVygVqotLT7Cl: '-Yrm8JA04_0',
  pfbid0LuoQzczfZ9BiGnQitV4WFKcNYweBriyuV4evje5S1AgZ49pwWjrBh5nTqF61MvKvl: '7esNxvNIjYE',
  pfbid02kau5XYNtWs5BAXc42phTSyumHwX92rsFvu4H8r2uP91Q1qmkKNNmVqMaE15GEB6Nl: 'bVJzEj6B574',
  pfbid02pf7wy9WWRFx5hRrqK6knhMoBPJQiwib4KqZFS5HLRUjEFxJ5guWirZvF7HTm7BzQl: '79UI_bQy9Dc',
  pfbid027bMgPAVfc83sqjRzLXWpmRQj6DPtm2YKMC5d8r4Ds2Kxrf2RpDWRWx1UvscQBxeol: 'XCaEDe3hcsE',
  pfbid02iAZed7YVZRhJ3kkqC1aSKYYJHKg7xcoFuo7R9cM2kcvRoAYMNSa4sY6so9o657aZl: 'I__03sEIlv0',
  pfbid0mwXn3vKtDJFiZ5Z1GnTZAGDDH5NQK8apHP1s738yqHi27evsptPrP6izF6jVBLdXl: '73rxEysCO3A',
  pfbid0yZgi6zJf3BXKGqvGbURDEy4Zohu4Dr15oCzKBtdJti2xUhfD1nXghLUEka1KpY2ml: 'bK19F85PT3c',
  pfbid024PGCeanbppXW3gaBAP54hsEVk6UWRUELKsVs53TUYLrk5gsbVFVyYDo7sTuaEygyl: 'cazs2Kr8yMs',
  pfbid02GjMThUaq9ErYonef6g4ufJDPEaKmfskKbMQvcVoe92ChnwnQTfCJ7F4CKqyFXG6nl: 'DYFWJsB4YXc',
  pfbid0m3L1dovWcYSKPiA1TAvLLd3YsSG13fCzA8H2QdiSrWobR2MNrx5NWeTJm27c9J9Kl: 'Lhp-nFoTjVc',
  pfbid02ReFAWhk97m5nw4yoF8yoTG5xiR7spn5dVKKU1xnKgvqNCeMvDs2HhpwKoa4GtVYdl: 'x7F_FOik61A',
  pfbid02eDYrt7s6mUAcab2y1ypri1upnh7PM73S6k83B4vprLtn87j5f3Zpy5o97GBc3YjWl: 'JDnwKPM8jxE',
  pfbid02xTU87MyutGrc2XNV76TeZivh37UbfaV5kvsxmP58Dx6quSp3krRRpjUDynJz2HjPl: 'CzpcSWceUPU',
  pfbid031mZyu6Caj9Cfq2d6x6cBQdi5wdjVuJ1Az7Vd9bPfkDnTWKJSa6B3WUXxdeohypYkl: 'IkKxMZja2XQ',
  pfbid036BLeRjnky9etdDkY9q5SrsbdWhHaPXtqgLAKa6EwvYJJU2PXzSUzu1LuMBz76wFLl: 'tL1u3mryWsg',
  pfbid0projxpXTLyYuv2yiPoxSf8Tiv2eCLsRZeWXjq1bDchEUiBVbQWxSc5dAVZyDQ3Hal: 'eruppvhYRuE',
  pfbid02Mfp4EJtn6TPELXQUqhu4R6QbMQEKCjJEY5fF17nhadBMjKdshVxKiQ3joe4dyAEZl: '3amc3ZwKiZI',
};
const watch = (post, ytId) => (ytId || YT[post]) ? yt(ytId || YT[post]) : fb(post);
const COLORS = ['#1f7a3a', '#b3261e', '#1d4ed8', '#c2410c', '#6d28d9', '#0f766e', '#a16207', '#be185d', '#334155', '#15803d', '#9f1239', '#0369a1', '#7c2d12', '#4d7c0f', '#86198f', '#155e75'];

// [round, home, away, date, time, watch post, photos album?, youtube?]
const T = [
  {
    name: 'GIẢI BÓNG ĐÁ TỨ HÙNG SÂN 5 ĐÀ NẴNG NOVA CUP – WEEK 1', short: 'Tứ hùng Nova Cup W1', venue: 'Đại Đội Trinh Sát', format: 'cup',
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'BẢO NGỌC FC', 'NHÂN TÀI FC', '2026-12-13', '07:30', 'pfbid0REmNgMNkwzHTMzZKeJtRPZs35UeH1u1frE6P36pGb7M8vKSYoBCDdZSNF6ki498zl'],
      ['Giai đoạn 1 · Lượt 1', 'HB FOOTBALL CLUB', 'HOÀ TIẾN FC', '2026-12-13', '08:30', 'pfbid02xShosBLbDzJksuVCYm1ru293okeDjXqRN5EBwUkqqaA1CfPBcDpvdS9UHt8txRZol'],
      ['Giai đoạn 2 · Chung kết', 'HB FOOTBALL CLUB', 'BẢO NGỌC FC', '2026-12-13', '15:30', 'pfbid02ngfinkYhVC7RqBoMbnriaXkgep2jvZv4K9UH8nxuWqtUb67yLNY4wuKL163gfV9Nl'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ LIÊN LỚP NIÊN KHÓA 1999 – 2002 TRƯỜNG THPT PHAN CHÂU TRINH TPĐN', short: 'Liên lớp PCT 1999–2002', venue: 'Sân bóng Tuyên Sơn', format: 'cup',
    info: 'Hướng tới kỷ niệm 25 năm ngày ra trường.',
    matches: [['Giai đoạn 1 · Lượt 1', 'ĐỘI A', 'ĐỘI B', '2026-12-12', '17:30', 'pfbid02jk5hQx1dXocywcuy3EWetpQMqpi5d48eaxkLEpyiZ3kvhnWXKae7mkxyASpkg355l']],
  },
  {
    name: 'GIẢI BÓNG ĐÁ LEAGUE SÂN 7 AN KHÊ FRIENDSHIP CUP', short: 'An Khê Friendship Cup', venue: 'Sân bóng TT SHB Đà Nẵng', format: 'league',
    photosUrl: gp('Fd5M5BEuuH6cQczK9'),
    matches: [
      ['League · Vòng 3', 'GIA ĐÌNH PHÁT', 'TIẾN LÊ FC', '2026-12-01', '19:30', 'pfbid036qtb83a6quKaqm9CfJAYpAaQWf1WFdUCnm1E3wjDSwazXV2H53vrjBry16NYB3PYl', '1JDVhgctDgTYJ4sK8'],
      ['League · Vòng 4', 'GIA ĐÌNH PHÁT', 'ADAN FC', '2026-12-03', '19:30', 'pfbid0zTfktDvH6qaYSUiCPZ9mfzEBpWShQnTb7QGr8YhJYobeyrozGLaTy18K1Y67eXujl'],
      ['League · Vòng 5', 'TRẦN GIA NGUYÊN', 'ADAN FC', '2026-12-05', '17:30', 'pfbid0AjxUU1fuRyC8cVam924QdJstDwR7M1cxgcsp5iQJ2ntnTqMjB9ZKSdKcgjJvCFxDl'],
      ['League · Vòng 6', 'CƠ KHÍ ĐÌNH NGỌC', 'ADAN FC', '2026-12-06', '16:30', 'pfbid034ZXabeUMVsWnBbKNftBwoZzCbjF7GyEAbEM9r2p2cnNFBueeLcnaPzzEvCYrGpe3l', 'i4gBfWLy1e1FJWto9', 'q4iZtI1ekMM'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ TỨ HÙNG SÂN 5 ĐÀ NẴNG', short: 'Tứ hùng sân 5 Đà Nẵng', venue: 'Sân bóng đá Chuyên Việt, 151 Âu Cơ', format: 'cup',
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'LHP ĐÀ NẴNG', 'DRAGONS BTEC', '2026-12-05', '07:30', 'pfbid02xLv59ChSBbt5sX7LCoqqKuvoL1ooyzZsRzNeNuC4qsd3MpEUpUeANaJHEXDFZwjRl'],
      ['Giai đoạn 1 · Lượt 1', 'ĐẶC SẢN TRUNG YÊN', 'HÒA TIẾN FC', '2026-12-05', '07:30', 'pfbid0nD9YMfcZ8PK2S8vZ9eNVfiZNFPiagtM2p5G3S3fuwkfz4rGWPAwiSUxNebFjcqAKl'],
      ['Giai đoạn 2 · Chung kết', 'LHP ĐÀ NẴNG', 'ĐẶC SẢN TRUNG YÊN', '2026-12-06', '16:30', 'pfbid02XsBegX9HNxLR3WV1Vjab7DmAYoxrbpCBsKaN7sc8z7bo2bxZw18vCmrKL9TtxnEwl'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ CỰU HỌC SINH HÒA VANG – TỨ ĐẠI HỘI NGỘ', short: 'Cựu HS Hòa Vang', venue: 'Sân bóng Tuyên Sơn', format: 'cup',
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'TEAM THU', 'TEAM ĐÔNG', '2026-11-22', '14:30', 'pfbid029rJLvvnLt1BK1n4JscJquommf2j3SXAtbE6rredjPiXDULPCBmUu3d91HeaPsc1dl'],
      ['Giai đoạn 1 · Lượt 1', 'TEAM XUÂN', 'TEAM HẠ', '2026-11-22', '14:30', 'pfbid0FduPCBd32vXVfCVaH4DK7e5JxmCESjgysaLKACtgmMH6vwQzums1cQTDJXkdKjftl'],
      ['Giai đoạn 1 · Lượt 2', 'TEAM XUÂN', 'TEAM ĐÔNG', '2026-12-05', '15:30', 'pfbid0k3ZE8bfjW9aqtgjAbtE5FBmHVLYdG56PGGhXpHt1hJq88ofrvzJGYC3m2mLjYyvvl'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ SÂN 5 SINH VIÊN ĐÀ NẴNG', short: 'Sân 5 Sinh viên Đà Nẵng', venue: 'Sân bóng Trường ĐH Sư phạm Đà Nẵng', format: 'cup',
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'COFFE TUYẾT FC', '37-43 FC', '2026-11-21', '18:30', 'pfbid0yy4Cb8BKsQcTS7pSvkcewbJtE2FzP3nG2dnthSABjC22PAfuYPbW4zceogtDrNbrl'],
      ['Giai đoạn 1 · Lượt 1', 'GOP FC', 'PASSION FC', '2026-11-21', '18:30', 'pfbid0tcToKyMPRet6csvcGNJQXhV9BuuNNy8BVa1zvYdSotu6fVwGpkm9Hs4Mv3SJmiCsl'],
      ['Giai đoạn 1 · Lượt 1', 'ĐỒNG HƯƠNG FC', 'HOÀ XUÂN', '2026-11-21', '18:30', 'pfbid02dy2SQQ8B8kKHLbDfw79NfpMMYM7LMAjKeDbAP8hMMaFmwivVW2qXBbmuY6nb9mo3l'],
      ['Giai đoạn 1 · Lượt 1', 'AN THƯỢNG FC', 'SBTC', '2026-11-21', '18:30', 'pfbid02jdxyybkFYZBLgGt8dSJ4V38hoJdxbCQRVcHB1fcjNZzbRdPK7ZijFY81UGuNi9dzl'],
      ['Giai đoạn 1 · Lượt 1', 'TỔ ĐÀ NẴNG FC', 'KON TUM FC', '2026-11-21', '18:30', 'pfbid0U8J3LUn8uZHxFpYya9AUsNyiRW5AG1csQ4xiwN4H4bjLQC8z6cknRahpi6tpuhdbl'],
      ['Giai đoạn 1 · Lượt 1', 'THÀNH PHƯỚC SPORT FC', 'TÂN SINH VIÊN FC', '2026-11-21', '19:30', 'pfbid0ya1iFbZypmNuLyVHdncQ425mLbz3XEuD8hukhRAQ9Z7dBLod3q2rftJNLnd95ALMl'],
      ['Giai đoạn 1 · Lượt 1', 'NONAME FC', 'HOÀN LÃO FC', '2026-11-21', '19:30', 'pfbid02jRxFJYN9GGykdus4aBmD2ewePrV9Bzbz5SS8Z6vPXDnskCWnApqL9PAuKxsrAY1Kl'],
      ['Giai đoạn 1 · Lượt 1', 'ĐẶC SẢN TRUNG YÊN', 'FC ĐỒNG HỚI', '2026-11-21', '19:30', 'pfbid02Rh5rTyNHFou6NAv3BnpA8hPhnyQxE6amff2p4BGPt6FSBkCHEQJQx7Ko7stNi35gl'],
      ['Giai đoạn 1 · Lượt 2', 'PASSION FC', 'THÀNH PHƯỚC SPORT FC', '2026-11-23', '18:30', 'pfbid02njBPABGQzrtBu2qf4rGGUoKBRziVueePkUBJa2RmjxbQh6csPcyh2gZxGSGeYtvpl'],
      ['Giai đoạn 1 · Lượt 2', 'TỔ ĐÀ NẴNG FC', 'AN THƯỢNG FC', '2026-11-23', '18:30', 'pfbid02Qcj4KV44zkV9sNnvf5mvc4cCNJeUt2f7EhTjT3jKX2Kts2L2vVLVsb7x4QGFsdxHl'],
      // The post says "ĐS TRUNG SƠN"; the semi-final two days later has ĐS Trung Yên, so read as Trung Yên.
      ['Giai đoạn 1 · Lượt 2', 'ĐẶC SẢN TRUNG YÊN', 'HOÀN LÃO FC', '2026-11-24', '18:30', 'pfbid0bdAkEGVbqRf6RKpx6d6YTJeDeqXHtEu2FRSJefMkhFoVv2rgh4urUtuVzTcR6TQUl'],
      ['Giai đoạn 2 · Bán kết 1', 'ĐẶC SẢN TRUNG YÊN', 'TỔ ĐÀ NẴNG FC', '2026-11-26', '18:30', 'pfbid0RFXiMmfBSzRB8zjfkFgGrAprJBEaXwbjNHfBniqWDsGo7Qr42MWYB9KnN2XC9WoBl'],
      ['Giai đoạn 2 · Bán kết 2', 'COFFE TUYẾT FC', 'THÀNH PHƯỚC SPORT FC', '2026-11-26', '18:30', 'pfbid0YxJsQtHBQg2asaUEJ5GGmxLLmz4cPKSbN3zYTsuWUUki7BySNVaorNGm6vEMb6uCl'],
      ['Giai đoạn 2 · Chung kết', 'THÀNH PHƯỚC SPORT FC', 'TỔ ĐÀ NẴNG FC', '2026-12-01', '18:30', 'pfbid0VFpXaqyp6Dun56w5pjPqQ6XrGs14Q8Wy5YLqvkKYsaQnqRWnt1bjEVygVqotLT7Cl'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ NOVA SPORT CUP', short: 'Nova Sport Cup', venue: 'Sân bóng Trường ĐH Sư phạm Đà Nẵng', format: 'cup',
    matches: [['Giai đoạn 1 · Lượt 1', 'TRẺ HÒA XUÂN', 'COFFE TUYẾT', '2026-11-22', '19:30', 'pfbid0LuoQzczfZ9BiGnQitV4WFKcNYweBriyuV4evje5S1AgZ49pwWjrBh5nTqF61MvKvl']],
  },
  {
    name: 'GIẢI BÓNG ĐÁ OVER 40 CEO DOANH NGHIỆP LẦN III – 2026 TRANH CUP HUY HOÀNG MOBILE', short: 'Over 40 CEO Huy Hoàng Mobile', venue: 'Sân bóng đá Trung Ương 3', format: 'league',
    matches: [
      ['League · Vòng 3', 'YẾN SÀO NON NƯỚC FC', 'CEO TÚ QUỲ', '2026-11-10', '17:30', 'pfbid02kau5XYNtWs5BAXc42phTSyumHwX92rsFvu4H8r2uP91Q1qmkKNNmVqMaE15GEB6Nl', '98xSRwzzdRJokdi99'],
      ['League · Vòng 4', 'CEO TÚ QUỲ', 'XÂY DỰNG DUY TIÊN', '2026-11-19', '19:30', 'pfbid02pf7wy9WWRFx5hRrqK6knhMoBPJQiwib4KqZFS5HLRUjEFxJ5guWirZvF7HTm7BzQl'],
      ['Chung kết', 'CEO THANH KHÊ', 'YẾN SÀO NON NƯỚC FC', '2026-11-24', '17:00', 'pfbid027bMgPAVfc83sqjRzLXWpmRQj6DPtm2YKMC5d8r4Ds2Kxrf2RpDWRWx1UvscQBxeol'],
    ],
  },
  {
    name: "GIẢI BÓNG ĐÁ INTERNATIONAL MEN'S DAY TRANH CUP HOÀNG DUY PHÁT", short: "International Men's Day Cup", venue: 'Sân bóng 532', format: 'cup',
    photosUrl: gp('VfF61U54j8CNcgdW9'),
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'HOÀNG DUY PHÁT', 'GIA ĐÌNH PHÁT', '2026-11-17', '18:30', 'pfbid02iAZed7YVZRhJ3kkqC1aSKYYJHKg7xcoFuo7R9cM2kcvRoAYMNSa4sY6so9o657aZl', '6AdBDYzapUK4sHcQ8'],
      ['Giai đoạn 1 · Lượt 1', 'CEO ĐÀ NẴNG', 'CEO HÒA KHÁNH', '2026-11-17', '19:30', 'pfbid0mwXn3vKtDJFiZ5Z1GnTZAGDDH5NQK8apHP1s738yqHi27evsptPrP6izF6jVBLdXl', 'E6Uky8FLVDayz2BU9'],
      ['Giai đoạn 2 · Chung kết Serie A', 'HOÀNG DUY PHÁT', 'CEO HÒA KHÁNH', '2026-11-19', '16:30', 'pfbid0yZgi6zJf3BXKGqvGbURDEy4Zohu4Dr15oCzKBtdJti2xUhfD1nXghLUEka1KpY2ml'],
      ['Giai đoạn 2 · Chung kết Serie B', 'GIA ĐÌNH PHÁT', 'CEO ĐÀ NẴNG', '2026-11-19', '16:30', 'pfbid02CqQ2gA38M2NHdGQs8ezHfZg8YdpBb8iLzxTb5hTiM2nVMQDGtWKfvtXpfJwA5zkMl', 'vR4oosUXaoc7TFxC7'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ OVER 35 BĐS PHỐ XANH HOLDINGS CUP', short: 'Over 35 Phố Xanh Holdings', venue: 'Sân bóng SHB Đà Sơn', format: 'cup',
    photosUrl: gp('eaHqxrVLEUCG5k4h9'),
    matches: [
      ['Giai đoạn 2 · Chung kết Serie B', 'BM NGỌC LAN', 'VINH NGUYỄN', '2026-11-16', '17:30', 'pfbid024PGCeanbppXW3gaBAP54hsEVk6UWRUELKsVs53TUYLrk5gsbVFVyYDo7sTuaEygyl', 'GQShXMFR9kaNe2Gz8'],
      ['Giai đoạn 2 · Chung kết Serie A', 'TRANG ĐẠT', 'DANALINK', '2026-11-16', '18:30', 'pfbid02GjMThUaq9ErYonef6g4ufJDPEaKmfskKbMQvcVoe92ChnwnQTfCJ7F4CKqyFXG6nl', 'eLCXJjBiHHUeHg7q8'],
    ],
  },
  {
    name: 'GIẢI BÓNG ĐÁ TOÀN DÂN PHƯỜNG LIÊN CHIỂU LẦN THỨ II NĂM 2026', short: 'Toàn dân phường Liên Chiểu', venue: 'Liên Chiểu Sports Center, K151 Âu Cơ', format: 'cup',
    // Group matches are posted as "12/11 – 17/11" only: dated by the day the livestream was posted.
    matches: [
      ['Giai đoạn 1 · Lượt 1', 'QUAN NAM 5', 'QN4 – TH – HP', '2026-11-14', '18:30', 'pfbid0m3L1dovWcYSKPiA1TAvLLd3YsSG13fCzA8H2QdiSrWobR2MNrx5NWeTJm27c9J9Kl'],
      ['Giai đoạn 1 · Lượt 1', 'QUANG THÀNH 7.8.9', 'TS – HP', '2026-11-14', '18:30', 'pfbid02ReFAWhk97m5nw4yoF8yoTG5xiR7spn5dVKKU1xnKgvqNCeMvDs2HhpwKoa4GtVYdl'],
      ['Giai đoạn 1 · Lượt 1', 'VÂN DƯƠNG 2', 'THANH VINH 1.3', '2026-11-14', '19:30', 'pfbid02eDYrt7s6mUAcab2y1ypri1upnh7PM73S6k83B4vprLtn87j5f3Zpy5o97GBc3YjWl'],
      ['Giai đoạn 1 · Lượt 2', 'QUAN NAM 2', 'THANH VINH 1.3', '2026-11-15', '17:30', 'pfbid09YcGPKR1vE31iGVNSTvrELXGRN88NQM9d6SRWFqhcXbjWKnJRU3Vdoge5qsU4qG9l'],
      ['Giai đoạn 2 · Bán kết 1', 'QUANG THÀNH 7.8.9', 'VÂN DƯƠNG 2', '2026-11-16', '18:30', 'pfbid02xTU87MyutGrc2XNV76TeZivh37UbfaV5kvsxmP58Dx6quSp3krRRpjUDynJz2HjPl'],
      ['Giai đoạn 2 · Bán kết 2', 'THANH VINH 1.3', 'TS – HP', '2026-11-16', '19:30', 'pfbid031mZyu6Caj9Cfq2d6x6cBQdi5wdjVuJ1Az7Vd9bPfkDnTWKJSa6B3WUXxdeohypYkl'],
      ['Giai đoạn 2 · Chung kết', 'QUANG THÀNH 7.8.9', 'THANH VINH 1.3', '2026-11-17', '16:30', 'pfbid036BLeRjnky9etdDkY9q5SrsbdWhHaPXtqgLAKa6EwvYJJU2PXzSUzu1LuMBz76wFLl'],
    ],
  },
  {
    name: 'HỘI KHỎE PHÙ ĐỔNG CẤP TRƯỜNG – NĂM HỌC 2026 – 2027', short: 'HKPĐ Trường Nguyễn Trãi', venue: 'Sân bóng Trường Nguyễn Trãi, 01 Phan Văn Định', format: 'cup',
    // No match date in the posts: dated by the day they were posted.
    matches: [
      ['Giai đoạn 2 · Chung kết Serie A', 'LỚP 12A4', 'LỚP 12A1', '2026-11-14', '14:30', 'pfbid0projxpXTLyYuv2yiPoxSf8Tiv2eCLsRZeWXjq1bDchEUiBVbQWxSc5dAVZyDQ3Hal'],
      ['Giai đoạn 2 · Chung kết Serie B', 'LỚP 12A2', 'LỚP 11A6', '2026-11-15', '14:30', 'pfbid02qjb5VqaVc2oy1CW7mt5jpeB9mQ1Ky5hjxXTTAupLXsatnQFcx1KbDxjtQbMFUeLCl', 'fRuEMQSNeDjvS3ER7'],
    ],
    info: 'Serie A: bóng đá nam. Serie B: bóng đá nữ.',
  },
];

// [home, away, date, time, pitch, watch post, photos album?]
const FRIENDLIES = [
  ['CĐ VÀNG', 'CĐ TRẮNG', '2026-12-11', '17:30', 'Sân bóng đá Ô Bầu', 'pfbid02BomZfVxBTXFAxuAxqde8CsUPuwp4eovKK3mN7W22UcaAM8xUaj92SakW3sM5kRTkl', 'Wzyxdpc2B86hkkjCA'],
  ['TỔ 4 LÊU CẢ', 'TỔ 2 TOMA AQUINO FC', '2026-11-24', '20:30', 'Sân bóng Trường ĐH TDTT', 'pfbid02Mfp4EJtn6TPELXQUqhu4R6QbMQEKCjJEY5fF17nhadBMjKdshVxKiQ3joe4dyAEZl'],
  ['CEO F3', 'U15 SHB ĐÀ NẴNG', '2026-11-14', '08:00', 'Sân bóng SHB Đà Sơn', 'pfbid0mpsNGKeXk31dziGx1dekP7kH2emXe9oeLA2gYDYvCJqd8HxJpyZBUqJSU43Eh5C9l'],
];

const q = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const now = new Date().toISOString();
const short = n => n.replace(/\b(FC|FOOTBALL CLUB|TEAM)\b/g, '').replace(/\s+/g, ' ').trim().slice(0, 14) || n;
const sql = [
  "DELETE FROM events WHERE tournament_id IN (SELECT id FROM tournaments WHERE sport = 'bong-da');",
  "DELETE FROM matches WHERE sport = 'bong-da';",
  "DELETE FROM tournaments WHERE sport = 'bong-da';",
];
let tid = 501, teamId = 50001, mid = 50001, fid = 59101, nMatches = 0;
for (const t of T) {
  const teams = new Map();
  const team = n => teams.get(n) || teams.set(n, { id: teamId++, name: n, shortName: short(n), color: COLORS[teams.size % COLORS.length], logoKey: false, staffCount: 0, playerSlots: 0, groupName: null, playerCount: 0 }).get(n);
  for (const [, h, a] of t.matches) { team(h); team(a); }
  const dates = t.matches.map(m => m[3]).sort();
  const [startDate, endDate] = [dates[0], dates.at(-1)];
  const id = tid++;
  const row = {
    id, sport: 'bong-da', format: t.format, name: t.name, short: t.short, venue: t.venue, startDate, endDate,
    cover: null, logo: null, info: t.info || '', watchUrl: null, photosUrl: t.photosUrl || null, live: false,
    D: {
      tournament: { id, name: t.name, venue: t.venue, startDate, endDate, status: 'Đã kết thúc', format: t.format, customConfig: null, customState: null, teamCount: teams.size, pitchCount: 1, leagueLegs: 1, leagueFinal: false, leagueThirdPlace: false, rankingRule: 'head_to_head', showCardsInStandings: false },
      teams: [...teams.values()], players: [], teamListVisible: true,
    },
    S: { sponsors: [], partners: [] }, img: {},
  };
  sql.push(`INSERT INTO tournaments (id, sport, format, data, updated_at) VALUES (${id}, 'bong-da', ${q(t.format)}, ${q(JSON.stringify(row))}, ${q(now)});`);
  t.matches.forEach(([round, h, a, date, time, post, photos, ytId], i) => {
    const m = {
      id: mid, homeTeamId: team(h).id, awayTeamId: team(a).id, homeLabel: null, awayLabel: null, matchDate: date, matchTime: time, pitch: t.venue,
      round, customStage: null, placementKey: null, sortOrder: i, broadcastType: 'livestream', youtubeUrl: watch(post, ytId),
      homeScore: 0, awayScore: 0, homePenalty: null, awayPenalty: null, status: 'Đã kết thúc', sport: 'bong-da', tournamentId: id, friendly: false,
      live: false, sets: null, photosUrl: photos ? gp(photos) : null, ht: null, cards: null,
    };
    sql.push(`INSERT INTO matches (id, tournament_id, sport, match_date, data, updated_at) VALUES (${mid}, ${id}, 'bong-da', ${q(date)}, ${q(JSON.stringify(m))}, ${q(now)});`);
    mid++; nMatches++;
  });
}
for (const [h, a, date, time, pitch, post, photos] of FRIENDLIES) {
  const m = {
    id: fid, sport: 'bong-da', tournamentId: null, friendly: true, matchTime: time, pitch, round: 'Giao hữu', homeTeamId: null, awayTeamId: null,
    homeLabel: h, awayLabel: a, homeScore: 0, awayScore: 0, sets: null, status: 'Đã kết thúc', live: false, ht: null, cards: null,
    youtubeUrl: watch(post), photosUrl: photos ? gp(photos) : null, matchDate: date,
  };
  sql.push(`INSERT INTO matches (id, tournament_id, sport, match_date, data, updated_at) VALUES (${fid}, NULL, 'bong-da', ${q(date)}, ${q(JSON.stringify(m))}, ${q(now)});`);
  fid++;
}
sql.push("INSERT INTO audit (at, action, target) VALUES (" + q(now) + ", 'import.facebook-football', '" + T.length + " giải');");
sql.push("UPDATE meta SET value = CAST(value AS INTEGER) + 1 WHERE key = 'version';");
writeFileSync(out, sql.join('\n') + '\n');
console.log(`${T.length} giải, ${nMatches} trận, ${FRIENDLIES.length} giao hữu → ${out}`);

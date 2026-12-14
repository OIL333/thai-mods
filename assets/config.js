/* ===== แก้ลิงก์และข้อมูลตรงนี้ที่เดียว ===== */
window.SITE = {
  repo: "https://github.com/OIL333/thai-mods",
      // ต่อเกม: added = วันที่เปิดให้โหลดครั้งแรก, lines = จำนวนข้อความที่แปล (รวมเป็นตัวเลขหน้าแรก),
      // build = เลข Steam Build ที่ทดสอบ (แสดงใต้ปุ่มดาวน์โหลดบนเว็บ), gameVer = เวอร์ชันเกม (เก็บไว้อ้างอิงเท่านั้น), size/date = ค่าสำรอง (หน้าเว็บอ่านค่าจริงจาก GitHub release)
  // notice = ข้อความเตือนบนการ์ดเกม เช่น เกมอัปเดตแล้วม็อดยังใช้ไม่ได้ (เว้นว่าง "" = ไม่แสดง) ตั้งง่าย ๆ ด้วย python -I release/game_check.py แจ้ง <เกม> …
  mods: {
    yohanuma: {
      version: "1.0.7", tag: "yohanuma-v1.0.7", file: "Yohanuma-ThaiMod-v1.0.7.zip",
      name: "Yohane the Parhelion - NUMAZU in the MIRAGE -",
      short: "Yohane", adult: false,
      aliases: ["โยฮาเนะ", "นุมะซุ", "นูมาซุ", "ตะวันมายา", "lovelive", "love live", "yohane", "numazu", "yohanuma"],
      added: "2026-11-10", lines: 6182, gameVer: "1.0.18", build: "19806702", size: 34531189, date: "2026-11-22",
      store: "https://store.steampowered.com/app/2459750/",
      notice: "",
    },
    train45: {
      version: "1.0.5", tag: "train45-v1.0.5", file: "Train45-ThaiMod-v1.0.5.zip",
      name: "Train45",
      short: "Train45", adult: true,
      aliases: ["ขบวน", "ขบวนที่ 45", "รถไฟ", "train", "train45"],
      added: "2026-11-10", lines: 7462, gameVer: "1.0.6.4", build: "25227748", size: 550039, date: "2026-11-18",
      store: "https://store.steampowered.com/app/3711590/",
      notice: "",
    },
    nijichizu: {
      version: "1.0.2", tag: "nijichizu-v1.0.2", file: "Nijichizu-ThaiMod-v1.0.2.zip",
      name: "Love Live! Nijigasaki High School Idol Club TOKIMEKI Roadmap to the Future",
      short: "Nijigasaki", adult: false,
      aliases: ["นิจิ", "นิจิงะซากิ", "โทคิเมคิ", "lovelive", "love live", "nijigasaki", "nijichizu", "tokimeki"],
      added: "2026-11-12", lines: 14880, gameVer: "1.0.1", build: "20413883", size: 46464784, date: "2026-11-16",
      store: "https://store.steampowered.com/app/3213690/",
      notice: "",
    },
    aeruta: {
      version: "1.1.1", tag: "aeruta-v1.1.1", file: "Aeruta-ThaiMod-v1.1.1.zip",
      name: "Aeruta",
      short: "Aeruta", adult: false,
      aliases: ["แอรูตา", "ขนมปัง", "ชญา", "aeruta"],
      added: "2026-11-16", lines: 9270, gameVer: "1.3.0", build: "27221742", size: 35131019, date: "2026-12-11",
      store: "https://store.steampowered.com/app/2286780/",
      notice: "",
    },
    vlover: {
      version: "1.0.2", tag: "vlover-v1.0.2", file: "VLover-ThaiMod-v1.0.2.zip",
      name: "V-LOVER!",
      short: "V-LOVER!", adult: true,
      aliases: ["วีเลิฟเวอร์", "วีทูบเบอร์", "vtuber", "vlover", "v-lover"],
      added: "2026-11-17", lines: 8164, gameVer: "0.1.09", build: "19562155", size: 38537235, date: "2026-12-01",
      store: "https://store.steampowered.com/app/3044740/",
      notice: "",
    },
    ijwtbs: {
      version: "1.0.0", tag: "ijwtbs-v1.0.0", file: "IJWTBS-ThaiMod-v1.0.0.zip",
      name: "I Just Want to be Single!! - Season One",
      short: "I Just Want to be Single!!", adult: false,
      aliases: ["โสด", "ฉันแค่อยากโสด", "single", "ijwtbs"],
      added: "2026-11-26", lines: 3880, gameVer: "1.1.0", build: "17563646", size: 1393496, date: "2026-11-26",
      store: "https://store.steampowered.com/app/1703610/",
      notice: "",
    },
    va11halla: {
      version: "1.0.0", tag: "va11halla-v1.0.0", file: "VA11HallA-ThaiMod-v1.0.0.zip",
      name: "VA-11 Hall-A: Cyberpunk Bartender Action",
      short: "VA-11 Hall-A", adult: false,
      aliases: ["วัลฮัลลา", "บาร์เทนเดอร์", "ไซเบอร์พังก์", "va11", "vallhalla", "va-11", "jill"],
      added: "2026-11-27", lines: 18150, gameVer: "1.2.3.0", build: "2446240", size: 842422, date: "2026-11-27",
      store: "https://store.steampowered.com/app/447530/",
      notice: "",
    },
    kindredspirits: {
      version: "1.0.1", tag: "kindredspirits-v1.0.1", file: "KindredSpirits-ThaiMod-v1.0.1.zip",
      name: "Kindred Spirits on the Roof (+ DLC: Full Chorus)",
      short: "Kindred Spirits", adult: true,
      aliases: ["วิญญาณ", "ดาดฟ้า", "วิญญาณสื่อรัก", "ยูริ", "yuri", "kindred", "roof", "full chorus", "dlc"],
      added: "2026-11-28", lines: 28647, gameVer: "1.0.3", build: "21915600", size: 5127676, date: "2026-12-06",
      store: "https://store.steampowered.com/app/402620/",
      notice: "",
    },
    summerpocketsrb: {
      version: "1.0.0", tag: "summerpocketsrb-v1.0.0", file: "SummerPocketsRB-ThaiMod-v1.0.0.zip",
      name: "Summer Pockets REFLECTION BLUE",
      short: "Summer Pockets RB", adult: false,
      aliases: ["ซัมเมอร์", "พ็อกเก็ต", "พ็อกเก็ตส์", "รีเฟล็กชัน", "sprb", "summer", "pockets", "key"],
      added: "2026-12-03", lines: 97076, gameVer: "1.4.2.2", build: "26451098", size: 85718874, date: "2026-12-03",
      store: "https://store.steampowered.com/app/3418570/",
      notice: "",
    },
    lilgatorgame: {
      version: "1.0.1", tag: "lilgatorgame-v1.0.1", file: "LilGatorGame-ThaiMod-v1.0.1.zip",
      name: "Lil Gator Game (+ DLC: In the Dark)",
      short: "Lil Gator Game", adult: false,
      aliases: ["เกเตอร์", "ลิลเกเตอร์", "จระเข้", "ในความมืดมิด", "gator", "lil gator", "in the dark", "dlc"],
      added: "2026-12-06", lines: 7619, gameVer: "", build: "22215268", size: 2219141, date: "2026-12-06",
      store: "https://store.steampowered.com/app/1586800/",
      notice: "",
    },
    undusted: {
      version: "1.0.1", tag: "undusted-v1.0.1", file: "Undusted-ThaiMod-v1.0.1.zip",
      name: "Undusted: Letters from the Past",
      short: "Undusted", adult: false,
      aliases: ["อันดัสเต็ด", "จดหมายจากวันวาน", "ทำความสะอาด", "ขัดของเก่า", "อโดรา", "undusted", "letters from the past", "adora"],
      added: "2026-12-07", lines: 513, gameVer: "1.0.2", build: "24326713", size: 839272, date: "2026-12-11",
      store: "https://store.steampowered.com/app/2891020/",
      notice: "",
    },
    helltaker: {
      version: "1.0.1", tag: "helltaker-v1.0.1", file: "Helltaker-ThaiMod-v1.0.1.zip",
      name: "Helltaker",
      short: "Helltaker", adult: false,
      aliases: ["เฮลล์เทกเกอร์", "เฮลเทคเกอร์", "นรก", "ปีศาจ", "สาวปีศาจ", "ลูซิเฟอร์", "เอ็กแซมเทกเกอร์", "examtaker", "helltaker", "lucifer"],
      added: "2026-12-12", lines: 559, gameVer: "", build: "6791993", size: 2054808, date: "2026-12-12",
      store: "https://store.steampowered.com/app/1289310/",
      notice: "",
    },
    quickie: {
      version: "1.0.0", tag: "quickie-v1.0.0", file: "Quickie-ThaiMod-v1.0.0.zip",
      name: "Quickie: A Love Hotel Story",
      short: "Quickie", adult: true,
      aliases: ["ควิกกี้", "โรงแรมม่านรูด", "เรื่องรักโรงแรมม่านรูด", "ม่านรูด", "quickie", "love hotel", "oppai"],
      added: "2026-12-13", lines: 21526, gameVer: "1.0.3", build: "20063597", size: 1499859, date: "2026-12-13",
      store: "https://store.steampowered.com/app/1517850/",
      notice: "",
    },
    tevi: {
      version: "1.0.0", tag: "tevi-v1.0.0", file: "TEVI-ThaiMod-v1.0.0.zip",
      name: "TEVI (+ DLC: Fauna Arcana)",
      short: "TEVI", adult: false,
      aliases: ["เทวี", "ทีวี", "ฟอนาอาร์คานา", "tevi", "fauna arcana", "dlc", "metroidvania"],
      added: "2026-12-14", lines: 7766, gameVer: "2.00 + DLC 1.00c", build: "26941669", size: 1177564, date: "2026-12-14",
      store: "https://store.steampowered.com/app/2230650/",
      notice: "",
    },
  },
  // คิวแปล: เกมที่วางแผน/กำลังแปล (แสดงเป็นการ์ด "คิวแปล" ใต้รายการเกม · adult: true = แสดงในหน้า 18+ · ว่าง [] = ซ่อนการ์ด)
  // status: "planned" = วางแผนไว้, "translating" = กำลังแปล, "testing" = กำลังทดสอบ · ไม่ใส่วันเสร็จ
  // store = หน้า Steam (กดที่ชื่อเกมแล้วเปิดแท็บใหม่ · เกม 18+ ในหน้าแรกจะพาไปหน้า 18+ แทน)
  queue: [
  ],
  donate: {
    accountName: "กษิดิ์เดช ปทุมมาศ",
    // การ์ดบัญชีธนาคาร (โอนผ่านเลขบัญชี) ขนาดเท่าการ์ด QR
    bank: { label: "ธนาคารกสิกรไทย", sub: "โอนผ่านเลขบัญชี", number: "073-8-97547-2", color: "#00a650", logo: "assets/kbank-logo.png" },
    // รูป QR จากแอปจริง ครอปเป็นสี่เหลี่ยมจัตุรัส (เปลี่ยนรูปได้ที่โฟลเดอร์ assets)
    qrImages: [
      { src: "assets/qr-promptpay.png", label: "พร้อมเพย์", sub: "สแกนได้ทุกแอปธนาคาร", color: "#113f67" },
      { src: "assets/qr-truemoney.png", label: "ทรูมันนี่วอลเล็ท", sub: "สแกนด้วยแอปทรูมันนี่", color: "#f47a20" },
    ],
  },
  report: {
    // กุญแจจาก web3forms.com (ฟรี) ให้คนแจ้งปัญหาได้โดยไม่ต้องมีบัญชีอะไร รายงานจะส่งเข้าอีเมลของคุณ
    // เว้นว่าง = ปุ่ม "ส่งเลย" จะเปิดหน้า GitHub แทน
    web3formsKey: "3f2820b6-9967-4550-82e5-1add34815801",
  },
};
/* ======================================== */

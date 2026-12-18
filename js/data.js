const BILL_DATA = {
  pln: {
    "12345678900": { name: "DAFFA ERLISEN", period: "Desember 2026", base: 245000, fine: 0, dueDate: "2026-12-20", paid: false },
    "512340002222": { name: "Siti Rahmawati", period: "Desember 2026", base: 410000, fine: 15000, dueDate: "2026-12-15", paid: false },
    "512340003333": { name: "Andi Wijaya", period: "Desember 2026", base: 185000, fine: 0, dueDate: "2026-12-22", paid: false },
    "512340004444": { name: "Dewi Lestari", period: "November 2026", base: 320000, fine: 25000, dueDate: "2026-11-20", paid: true },
    "512340005555": { name: "Rizky Pratama", period: "Desember 2026", base: 560000, fine: 0, dueDate: "2026-12-25", paid: false }
  },
  pdam: {
    "110099887766": { name: "CV Maju Jaya", period: "Desember 2026", base: 135000, fine: 5000, dueDate: "2026-12-20", paid: false },
    "110099887777": { name: "Nadia Putri", period: "Desember 2026", base: 92000, fine: 0, dueDate: "2026-12-21", paid: false },
    "110099887788": { name: "Hendra Kusuma", period: "Desember 2026", base: 164000, fine: 10000, dueDate: "2026-12-18", paid: false }
  },
  internet: {
    "881122334455": { name: "Rumah Munjul 04", period: "Desember 2026", base: 345000, fine: 0, dueDate: "2026-12-20", paid: false },
    "881122334466": { name: "Studio Kreatif ID", period: "Desember 2026", base: 599000, fine: 0, dueDate: "2026-12-22", paid: false },
    "881122334477": { name: "Kost Melati", period: "Desember 2026", base: 275000, fine: 20000, dueDate: "2026-12-17", paid: false }
  },
  seminar: {
    "SEM2026TECH01": { name: "Workshop Frontend AI", period: "Batch 1", base: 150000, fine: 0, dueDate: "2026-12-28", paid: false },
    "SEM2026UIUX02": { name: "Bootcamp UX Research", period: "Reguler", base: 225000, fine: 0, dueDate: "2026-12-30", paid: false },
    "SEM2026DATA03": { name: "Seminar Data Nasional", period: "Early Bird", base: 100000, fine: 0, dueDate: "2026-12-27", paid: false }
  }
};

const SPP_DATA = {
  "231011402336": {
    studentName: "DAFFA ERLISEN",
    semester: "20252 (Genap)",
    items: [
      { id: 1, desc: "SPP Semester 20252 - Cicilan ke-1", amount: 1200000, status: "paid" },
      { id: 2, desc: "SPP Semester 20252 - Cicilan ke-2", amount: 1200000, status: "unpaid" },
      { id: 3, desc: "SPP Semester 20252 - Cicilan ke-3", amount: 1200000, status: "unpaid" },
      { id: 4, desc: "Biaya Praktikum Lab", amount: 650000, status: "unpaid" },
      { id: 5, desc: "Biaya Kemahasiswaan", amount: 250000, status: "unpaid" },
      { id: 6, desc: "Biaya UTS / Ujian", amount: 350000, status: "unpaid" }
    ]
  },
  "202310002222": {
    studentName: "Clara Kusuma",
    semester: "20252 (Genap)",
    items: [
      { id: 1, desc: "SPP Semester 20252 - Cicilan ke-1", amount: 1500000, status: "paid" },
      { id: 2, desc: "SPP Semester 20252 - Cicilan ke-2", amount: 1500000, status: "paid" },
      { id: 3, desc: "SPP Semester 20252 - Cicilan ke-3", amount: 1500000, status: "unpaid" },
      { id: 4, desc: "Biaya Praktikum Studio", amount: 700000, status: "unpaid" },
      { id: 5, desc: "Biaya Kemahasiswaan", amount: 250000, status: "unpaid" },
      { id: 6, desc: "Biaya UTS / Ujian", amount: 350000, status: "unpaid" }
    ]
  },
  "202310003333": {
    studentName: "Dimas Saputra",
    semester: "20252 (Genap)",
    items: [
      { id: 1, desc: "SPP Semester 20252 - Cicilan ke-1", amount: 1000000, status: "unpaid" },
      { id: 2, desc: "SPP Semester 20252 - Cicilan ke-2", amount: 1000000, status: "unpaid" },
      { id: 3, desc: "SPP Semester 20252 - Cicilan ke-3", amount: 1000000, status: "unpaid" },
      { id: 4, desc: "Biaya Praktikum Jaringan", amount: 500000, status: "unpaid" },
      { id: 5, desc: "Biaya Kemahasiswaan", amount: 250000, status: "unpaid" },
      { id: 6, desc: "Biaya UTS / Ujian", amount: 350000, status: "unpaid" }
    ]
  }
};

const SPP_CODES = {
  "986248962486438": {
    nim: "202310001111",
    studentName: "Ahmad Fauzi",
    desc: "Tagihan UTS",
    semester: "20252",
    amount: 350000,
    status: "unpaid"
  }
};

const PROVIDERS = [
  { id: "telkomsel", name: "Telkomsel", prefixes: ["0811", "0812", "0813", "0821", "0822", "0852", "0853"] },
  { id: "indosat", name: "Indosat", prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"] },
  { id: "xl", name: "XL Axiata", prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"] },
  { id: "axis", name: "Axis", prefixes: ["0831", "0832", "0833", "0838"] },
  { id: "tri", name: "Tri (3)", prefixes: ["0895", "0896", "0897", "0898", "0899"] },
  { id: "smartfren", name: "Smartfren", prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"] }
];

const PULSA_NOMINALS = [10000, 25000, 50000, 100000, 200000];
const DATA_PACKAGES = [
  { label: "3GB / 30 Hari", price: 30000 },
  { label: "10GB / 30 Hari", price: 65000 },
  { label: "25GB / 30 Hari", price: 110000 },
  { label: "50GB + Unlimited", price: 165000 }
];
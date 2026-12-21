export type ClassCode = "1A" | "2A" | "3A" | "SL" | "CC" | "EC" | "2S";

export const CLASS_NAMES: Record<ClassCode, string> = {
  "1A": "AC First Class",
  "2A": "AC 2 Tier",
  "3A": "AC 3 Tier",
  SL: "Sleeper",
  CC: "AC Chair Car",
  EC: "Executive Chair Car",
  "2S": "Second Sitting",
};

export type TrainType = "Rajdhani" | "Shatabdi" | "Vande Bharat" | "Superfast" | "Express";

// One stop: [station code, arrival "HH:MM" | null, departure | null, day of journey (1 = start day), km from origin]
export type Stop = [string, string | null, string | null, number, number];

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday … 6 = Saturday, same as Date.getDay()

export type Train = {
  number: string;
  name: string;
  type: TrainType;
  classes: ClassCode[];
  runsOn: Weekday[];
  stops: Stop[];
};

const DAILY: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const TRAINS: Train[] = [
  {
    number: "12951", name: "Mumbai Central – New Delhi Rajdhani", type: "Rajdhani",
    classes: ["1A", "2A", "3A"], runsOn: DAILY,
    stops: [["MMCT", null, "17:00", 1, 0], ["BRC", "21:01", "21:06", 1, 392], ["RTM", "00:23", "00:28", 2, 653], ["KOTA", "03:10", "03:15", 2, 919], ["NDLS", "08:32", null, 2, 1386]],
  },
  {
    number: "12952", name: "New Delhi – Mumbai Central Rajdhani", type: "Rajdhani",
    classes: ["1A", "2A", "3A"], runsOn: DAILY,
    stops: [["NDLS", null, "16:55", 1, 0], ["KOTA", "21:55", "22:00", 1, 467], ["RTM", "00:55", "01:00", 2, 733], ["BRC", "04:10", "04:15", 2, 994], ["MMCT", "08:35", null, 2, 1386]],
  },
  {
    number: "12301", name: "Howrah – New Delhi Rajdhani", type: "Rajdhani",
    classes: ["1A", "2A", "3A"], runsOn: DAILY,
    stops: [["HWH", null, "16:50", 1, 0], ["DHN", "20:15", "20:20", 1, 259], ["GAYA", "22:25", "22:30", 1, 458], ["DDU", "00:55", "01:00", 2, 661], ["PRYJ", "03:10", "03:15", 2, 814], ["CNB", "05:25", "05:30", 2, 1008], ["NDLS", "10:00", null, 2, 1447]],
  },
  {
    number: "12302", name: "New Delhi – Howrah Rajdhani", type: "Rajdhani",
    classes: ["1A", "2A", "3A"], runsOn: DAILY,
    stops: [["NDLS", null, "16:55", 1, 0], ["CNB", "21:35", "21:40", 1, 439], ["PRYJ", "00:00", "00:05", 2, 633], ["DDU", "02:25", "02:30", 2, 786], ["GAYA", "04:25", "04:30", 2, 989], ["DHN", "06:35", "06:40", 2, 1188], ["HWH", "10:05", null, 2, 1447]],
  },
  {
    number: "12002", name: "New Delhi – Bhopal Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: DAILY,
    stops: [["NDLS", null, "06:00", 1, 0], ["AGC", "07:48", "07:50", 1, 195], ["GWL", "09:18", "09:20", 1, 313], ["VGLJ", "10:33", "10:40", 1, 411], ["BPL", "14:20", null, 1, 702]],
  },
  {
    number: "12001", name: "Bhopal – New Delhi Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: DAILY,
    stops: [["BPL", null, "15:15", 1, 0], ["VGLJ", "18:20", "18:28", 1, 291], ["GWL", "19:33", "19:35", 1, 389], ["AGC", "21:03", "21:05", 1, 507], ["NDLS", "22:50", null, 1, 702]],
  },
  {
    number: "22439", name: "New Delhi – Katra Vande Bharat", type: "Vande Bharat",
    classes: ["EC", "CC"], runsOn: [0, 1, 3, 4, 5, 6],
    stops: [["NDLS", null, "06:00", 1, 0], ["UMB", "07:58", "08:00", 1, 199], ["LDH", "08:46", "08:48", 1, 313], ["JAT", "12:38", "12:40", 1, 577], ["SVDK", "14:00", null, 1, 655]],
  },
  {
    number: "22440", name: "Katra – New Delhi Vande Bharat", type: "Vande Bharat",
    classes: ["EC", "CC"], runsOn: [0, 1, 3, 4, 5, 6],
    stops: [["SVDK", null, "15:00", 1, 0], ["JAT", "16:18", "16:20", 1, 78], ["LDH", "20:03", "20:05", 1, 342], ["UMB", "20:58", "21:00", 1, 456], ["NDLS", "23:00", null, 1, 655]],
  },
  {
    number: "22436", name: "New Delhi – Varanasi Vande Bharat", type: "Vande Bharat",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 3, 5, 6],
    stops: [["NDLS", null, "06:00", 1, 0], ["CNB", "10:08", "10:10", 1, 439], ["PRYJ", "12:08", "12:10", 1, 633], ["BSB", "14:00", null, 1, 759]],
  },
  {
    number: "22435", name: "Varanasi – New Delhi Vande Bharat", type: "Vande Bharat",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 3, 5, 6],
    stops: [["BSB", null, "15:00", 1, 0], ["PRYJ", "16:33", "16:35", 1, 126], ["CNB", "18:33", "18:35", 1, 320], ["NDLS", "23:05", null, 1, 759]],
  },
  {
    number: "12621", name: "Tamil Nadu Express", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["MAS", null, "22:00", 1, 0], ["BZA", "04:20", "04:30", 2, 431], ["BPQ", "11:55", "12:00", 2, 885], ["NGP", "14:45", "14:50", 2, 1092], ["BPL", "22:25", "22:30", 2, 1482], ["VGLJ", "02:15", "02:25", 3, 1773], ["GWL", "03:28", "03:30", 3, 1871], ["AGC", "05:00", "05:05", 3, 1989], ["NDLS", "07:30", null, 3, 2182]],
  },
  {
    number: "12622", name: "Tamil Nadu Express", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["NDLS", null, "22:30", 1, 0], ["AGC", "01:10", "01:15", 2, 193], ["GWL", "02:48", "02:50", 2, 311], ["VGLJ", "03:55", "04:05", 2, 409], ["BPL", "08:15", "08:20", 2, 700], ["NGP", "15:20", "15:25", 2, 1090], ["BPQ", "18:15", "18:20", 2, 1297], ["BZA", "01:05", "01:15", 3, 1751], ["MAS", "07:15", null, 3, 2182]],
  },
  {
    number: "12723", name: "Telangana Express", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["HYB", null, "06:00", 1, 0], ["KZJ", "08:03", "08:05", 1, 142], ["BPQ", "11:45", "11:50", 1, 379], ["NGP", "15:25", "15:30", 1, 586], ["BPL", "21:55", "22:00", 1, 976], ["VGLJ", "02:10", "02:15", 2, 1267], ["AGC", "04:45", "04:50", 2, 1483], ["NDLS", "07:40", null, 2, 1676]],
  },
  {
    number: "12724", name: "Telangana Express", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["NDLS", null, "17:30", 1, 0], ["AGC", "20:10", "20:15", 1, 193], ["VGLJ", "22:50", "22:55", 1, 409], ["BPL", "03:25", "03:30", 2, 700], ["NGP", "10:20", "10:25", 2, 1090], ["BPQ", "13:40", "13:45", 2, 1297], ["KZJ", "17:20", "17:25", 2, 1534], ["HYB", "19:45", null, 2, 1676]],
  },
  {
    number: "12859", name: "Gitanjali Express", type: "Superfast",
    classes: ["2A", "3A", "SL"], runsOn: DAILY,
    stops: [["CSMT", null, "06:00", 1, 0], ["NK", "08:40", "08:45", 1, 187], ["BSL", "12:15", "12:20", 1, 443], ["NGP", "18:50", "18:55", 1, 836], ["R", "23:35", "23:40", 1, 1130], ["BSP", "01:10", "01:20", 2, 1240], ["TATA", "07:15", "07:20", 2, 1718], ["HWH", "12:30", null, 2, 1968]],
  },
  {
    number: "12860", name: "Gitanjali Express", type: "Superfast",
    classes: ["2A", "3A", "SL"], runsOn: DAILY,
    stops: [["HWH", null, "13:50", 1, 0], ["TATA", "17:40", "17:45", 1, 250], ["BSP", "00:25", "00:35", 2, 728], ["R", "01:55", "02:00", 2, 838], ["NGP", "07:00", "07:05", 2, 1132], ["BSL", "12:30", "12:35", 2, 1525], ["NK", "15:50", "15:55", 2, 1781], ["CSMT", "21:00", null, 2, 1968]],
  },
  {
    number: "12007", name: "Chennai – Mysuru Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 4, 5, 6],
    stops: [["MAS", null, "06:00", 1, 0], ["KPD", "07:23", "07:25", 1, 130], ["SBC", "11:00", "11:10", 1, 359], ["MYS", "13:00", null, 1, 497]],
  },
  {
    number: "12008", name: "Mysuru – Chennai Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 4, 5, 6],
    stops: [["MYS", null, "14:15", 1, 0], ["SBC", "16:20", "16:30", 1, 138], ["KPD", "19:48", "19:50", 1, 367], ["MAS", "21:25", null, 1, 497]],
  },
  {
    number: "12639", name: "Brindavan Express", type: "Superfast",
    classes: ["CC", "2S"], runsOn: DAILY,
    stops: [["MAS", null, "07:50", 1, 0], ["KPD", "09:18", "09:20", 1, 130], ["JTJ", "10:58", "11:00", 1, 214], ["SBC", "14:00", null, 1, 359]],
  },
  {
    number: "12640", name: "Brindavan Express", type: "Superfast",
    classes: ["CC", "2S"], runsOn: DAILY,
    stops: [["SBC", null, "15:00", 1, 0], ["JTJ", "17:38", "17:40", 1, 145], ["KPD", "19:13", "19:15", 1, 229], ["MAS", "21:05", null, 1, 359]],
  },
  {
    number: "12009", name: "Mumbai Central – Ahmedabad Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 3, 4, 5],
    stops: [["MMCT", null, "06:20", 1, 0], ["ST", "09:10", "09:15", 1, 263], ["BRC", "10:50", "10:55", 1, 392], ["ADI", "12:45", null, 1, 492]],
  },
  {
    number: "12010", name: "Ahmedabad – Mumbai Central Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: [0, 1, 2, 3, 4, 5],
    stops: [["ADI", null, "14:40", 1, 0], ["BRC", "16:15", "16:20", 1, 100], ["ST", "17:55", "18:00", 1, 229], ["MMCT", "21:20", null, 1, 492]],
  },
  {
    number: "12015", name: "Ajmer Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: DAILY,
    stops: [["NDLS", null, "06:10", 1, 0], ["GGN", "06:36", "06:38", 1, 32], ["AWR", "08:33", "08:35", 1, 158], ["JP", "10:40", "10:45", 1, 308], ["AII", "13:00", null, 1, 443]],
  },
  {
    number: "12016", name: "Ajmer Shatabdi", type: "Shatabdi",
    classes: ["EC", "CC"], runsOn: DAILY,
    stops: [["AII", null, "15:50", 1, 0], ["JP", "17:35", "17:40", 1, 135], ["AWR", "19:38", "19:40", 1, 285], ["GGN", "21:43", "21:45", 1, 411], ["NDLS", "22:40", null, 1, 443]],
  },
  {
    number: "12229", name: "Lucknow Mail", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["LKO", null, "22:00", 1, 0], ["BE", "01:55", "02:00", 2, 236], ["MB", "03:45", "03:50", 2, 326], ["NDLS", "07:00", null, 2, 492]],
  },
  {
    number: "12230", name: "Lucknow Mail", type: "Superfast",
    classes: ["1A", "2A", "3A", "SL"], runsOn: DAILY,
    stops: [["NDLS", null, "22:00", 1, 0], ["MB", "01:10", "01:15", 2, 166], ["BE", "02:55", "03:00", 2, 256], ["LKO", "07:00", null, 2, 492]],
  },
];

export function getTrain(number: string): Train | undefined {
  return TRAINS.find((t) => t.number === number);
}

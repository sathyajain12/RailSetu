export type Station = {
  code: string;
  name: string;
  city: string;
  state: string;
};

export const STATIONS: Station[] = [
  { code: "NDLS", name: "New Delhi", city: "Delhi", state: "Delhi" },
  { code: "NZM", name: "Hazrat Nizamuddin", city: "Delhi", state: "Delhi" },
  { code: "DLI", name: "Delhi Jn", city: "Delhi", state: "Delhi" },
  { code: "MMCT", name: "Mumbai Central", city: "Mumbai", state: "Maharashtra" },
  { code: "CSMT", name: "Chhatrapati Shivaji Maharaj Terminus", city: "Mumbai", state: "Maharashtra" },
  { code: "HWH", name: "Howrah Jn", city: "Kolkata", state: "West Bengal" },
  { code: "MAS", name: "Puratchi Thalaivar Dr. M.G. Ramachandran Central", city: "Chennai", state: "Tamil Nadu" },
  { code: "SBC", name: "KSR Bengaluru", city: "Bengaluru", state: "Karnataka" },
  { code: "HYB", name: "Hyderabad Deccan", city: "Hyderabad", state: "Telangana" },
  { code: "ADI", name: "Ahmedabad Jn", city: "Ahmedabad", state: "Gujarat" },
  { code: "BRC", name: "Vadodara Jn", city: "Vadodara", state: "Gujarat" },
  { code: "ST", name: "Surat", city: "Surat", state: "Gujarat" },
  { code: "RTM", name: "Ratlam Jn", city: "Ratlam", state: "Madhya Pradesh" },
  { code: "KOTA", name: "Kota Jn", city: "Kota", state: "Rajasthan" },
  { code: "JP", name: "Jaipur Jn", city: "Jaipur", state: "Rajasthan" },
  { code: "AII", name: "Ajmer Jn", city: "Ajmer", state: "Rajasthan" },
  { code: "AWR", name: "Alwar Jn", city: "Alwar", state: "Rajasthan" },
  { code: "GGN", name: "Gurugram", city: "Gurugram", state: "Haryana" },
  { code: "UMB", name: "Ambala Cantt Jn", city: "Ambala", state: "Haryana" },
  { code: "LDH", name: "Ludhiana Jn", city: "Ludhiana", state: "Punjab" },
  { code: "JAT", name: "Jammu Tawi", city: "Jammu", state: "Jammu & Kashmir" },
  { code: "SVDK", name: "Shri Mata Vaishno Devi Katra", city: "Katra", state: "Jammu & Kashmir" },
  { code: "DHN", name: "Dhanbad Jn", city: "Dhanbad", state: "Jharkhand" },
  { code: "TATA", name: "Tatanagar Jn", city: "Jamshedpur", state: "Jharkhand" },
  { code: "GAYA", name: "Gaya Jn", city: "Gaya", state: "Bihar" },
  { code: "DDU", name: "Pt. Deen Dayal Upadhyaya Jn", city: "Mughalsarai", state: "Uttar Pradesh" },
  { code: "PRYJ", name: "Prayagraj Jn", city: "Prayagraj", state: "Uttar Pradesh" },
  { code: "CNB", name: "Kanpur Central", city: "Kanpur", state: "Uttar Pradesh" },
  { code: "LKO", name: "Lucknow Charbagh", city: "Lucknow", state: "Uttar Pradesh" },
  { code: "BSB", name: "Varanasi Jn", city: "Varanasi", state: "Uttar Pradesh" },
  { code: "BE", name: "Bareilly Jn", city: "Bareilly", state: "Uttar Pradesh" },
  { code: "MB", name: "Moradabad Jn", city: "Moradabad", state: "Uttar Pradesh" },
  { code: "AGC", name: "Agra Cantt", city: "Agra", state: "Uttar Pradesh" },
  { code: "VGLJ", name: "Virangana Lakshmibai Jhansi Jn", city: "Jhansi", state: "Uttar Pradesh" },
  { code: "GWL", name: "Gwalior Jn", city: "Gwalior", state: "Madhya Pradesh" },
  { code: "BPL", name: "Bhopal Jn", city: "Bhopal", state: "Madhya Pradesh" },
  { code: "NGP", name: "Nagpur Jn", city: "Nagpur", state: "Maharashtra" },
  { code: "NK", name: "Nasik Road", city: "Nashik", state: "Maharashtra" },
  { code: "BSL", name: "Bhusaval Jn", city: "Bhusaval", state: "Maharashtra" },
  { code: "BPQ", name: "Balharshah", city: "Balharshah", state: "Maharashtra" },
  { code: "R", name: "Raipur Jn", city: "Raipur", state: "Chhattisgarh" },
  { code: "BSP", name: "Bilaspur Jn", city: "Bilaspur", state: "Chhattisgarh" },
  { code: "KZJ", name: "Kazipet Jn", city: "Warangal", state: "Telangana" },
  { code: "BZA", name: "Vijayawada Jn", city: "Vijayawada", state: "Andhra Pradesh" },
  { code: "KPD", name: "Katpadi Jn", city: "Vellore", state: "Tamil Nadu" },
  { code: "JTJ", name: "Jolarpettai Jn", city: "Jolarpettai", state: "Tamil Nadu" },
  { code: "MYS", name: "Mysuru Jn", city: "Mysuru", state: "Karnataka" },
];

export function searchStations(query: string, limit = 8): Station[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return STATIONS.map((s) => {
    const code = s.code.toLowerCase();
    let score = 0;
    if (code === q) score = 100;
    else if (code.startsWith(q)) score = 80;
    else if (s.city.toLowerCase().startsWith(q)) score = 70;
    else if (s.name.toLowerCase().startsWith(q)) score = 60;
    else if (q.length >= 2 && (s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q))) score = 40;
    return { s, score };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.s);
}
/** Look up one station by its code ("NDLS" → New Delhi), or undefined if there isn't one. */
export function getStation(code: string): Station | undefined {
  return STATIONS.find((s) => s.code === code);
}

/** Shown in the station dropdown before the user types anything. */
export const POPULAR_STATION_CODES = ["NDLS", "MMCT", "HWH", "MAS", "SBC", "HYB"];

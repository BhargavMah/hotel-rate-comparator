import type { Hotel, Search, Supplier } from "./model";

// Illustrative properties only. Both mock suppliers quote the same inventory.
const inventory = new Map<string, [string, string]>(
  [
    ["Agra", "ITC Mughal", "Tajview, Agra"],
    ["Ahmedabad", "Hyatt Regency Ahmedabad", "The House of MG"],
    ["Amritsar", "Taj Swarna", "Hyatt Regency Amritsar"],
    ["Bengaluru", "The Oberoi, Bengaluru", "The Ritz-Carlton, Bangalore"],
    ["Bhopal", "Jehan Numa Palace", "Taj Lakefront Bhopal"],
    ["Bhubaneswar", "Trident Bhubaneswar", "Mayfair Lagoon"],
    ["Chandigarh", "JW Marriott Chandigarh", "Hyatt Regency Chandigarh"],
    ["Chennai", "ITC Grand Chola", "The Leela Palace Chennai"],
    ["Coimbatore", "Vivanta Coimbatore", "The Residency Towers Coimbatore"],
    ["Dehradun", "Hyatt Regency Dehradun", "Fairfield by Marriott Dehradun"],
    ["New Delhi", "The Imperial, New Delhi", "The Leela Palace New Delhi"],
    ["Goa", "Taj Fort Aguada Resort & Spa", "Grand Hyatt Goa"],
    ["Gurugram", "The Oberoi, Gurgaon", "Trident Gurgaon"],
    ["Guwahati", "Vivanta Guwahati", "Radisson Blu Guwahati"],
    ["Hyderabad", "Taj Falaknuma Palace", "Park Hyatt Hyderabad"],
    ["Indore", "Indore Marriott Hotel", "Radisson Blu Indore"],
    ["Jaipur", "Rambagh Palace", "Jaipur Marriott Hotel"],
    ["Jodhpur", "Umaid Bhawan Palace", "RAAS Jodhpur"],
    ["Kochi", "Grand Hyatt Kochi Bolgatty", "Kochi Marriott Hotel"],
    ["Kolkata", "ITC Royal Bengal", "Taj Bengal"],
    ["Lucknow", "Taj Mahal Lucknow", "Renaissance Lucknow Hotel"],
    ["Manali", "The Himalayan, Manali", "Span Resort & Spa"],
    ["Mumbai", "The Taj Mahal Palace, Mumbai", "Trident Nariman Point"],
    ["Mysuru", "Radisson Blu Plaza Hotel Mysore", "Grand Mercure Mysore"],
    ["Nagpur", "Radisson Blu Hotel Nagpur", "Le Méridien Nagpur"],
    ["Noida", "Radisson Blu MBD Hotel Noida", "Fortune Sector 27 Noida"],
    ["Panaji", "Vivanta Goa, Panaji", "Goa Marriott Resort & Spa"],
    ["Patna", "Hotel Maurya Patna", "Taj City Centre Patna"],
    ["Pune", "Conrad Pune", "JW Marriott Hotel Pune"],
    ["Rishikesh", "GANGA KINARE", "The Roseate Ganges"],
    ["Shimla", "The Oberoi Cecil", "Radisson Jass Shimla"],
    [
      "Srinagar",
      "The LaLiT Grand Palace Srinagar",
      "The Orchard Retreat & Spa",
    ],
    ["Surat", "Surat Marriott Hotel", "Courtyard by Marriott Surat"],
    ["Udaipur", "Taj Lake Palace", "The Oberoi Udaivilas"],
    ["Varanasi", "Taj Ganges, Varanasi", "BrijRama Palace"],
    [
      "Visakhapatnam",
      "Novotel Visakhapatnam Varun Beach",
      "The Park Visakhapatnam",
    ],
  ].map(([city, a, b]) => [city, [a, b]] as [string, [string, string]]),
);

export const cities = [...inventory.keys(), "Delhi"].sort();
const lookup = new Map(
  [...inventory.keys()].map((city) => [city.toLowerCase(), city]),
);
for (const [alias, city] of Object.entries({
  delhi: "New Delhi",
  bangalore: "Bengaluru",
  bombay: "Mumbai",
  gurgaon: "Gurugram",
  mysore: "Mysuru",
  cochin: "Kochi",
  calcutta: "Kolkata",
  madras: "Chennai",
  vizag: "Visakhapatnam",
  panjim: "Panaji",
}))
  lookup.set(alias, city);

export function quote(
  { city, checkIn, checkOut }: Search,
  supplier: Supplier,
): Hotel[] {
  const key = city.trim().replace(/\s+/g, " ").toLowerCase();
  const location =
    lookup.get(key) ?? key.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const hotels = inventory.get(location);
  if (!hotels) return [];
  const seed = Array.from(location + checkIn + checkOut).reduce(
    (n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0,
    0,
  );
  const base = 2200 + (seed % 90) * 50;
  return hotels.map((name, index) => {
    const premium = index === seed % 2 ? 0 : 900;
    const cheaper = (Math.floor(seed / 2) + index) % 2 === 0 ? "A" : "B";
    return {
      hotelId: location.toLowerCase().replaceAll(" ", "-") + "-" + (index + 1),
      name,
      price: base + premium + (supplier === cheaper ? 0 : 650),
    };
  });
}

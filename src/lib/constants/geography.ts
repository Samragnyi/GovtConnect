export interface StateInfo {
  name: string;
  code: string;
  type: "State" | "Union Territory";
  pilotStatus: "Pilot Region (Deep Coverage)" | "Expanding Coverage";
  districts: string[];
}

export const WEST_BENGAL_DISTRICTS = [
  "Alipurduar",
  "Bankura",
  "Birbhum",
  "Cooch Behar",
  "Dakshin Dinajpur",
  "Darjeeling",
  "Hooghly",
  "Howrah",
  "Jalpaiguri",
  "Jhargram",
  "Kalimpong",
  "Kolkata",
  "Malda",
  "Murshidabad",
  "Nadia",
  "North 24 Parganas",
  "Paschim Bardhaman",
  "Paschim Medinipur",
  "Purba Bardhaman",
  "Purba Medinipur",
  "Purulia",
  "South 24 Parganas",
  "Uttar Dinajpur",
] as const;

export const INDIAN_STATES_AND_UTS: StateInfo[] = [
  {
    name: "West Bengal",
    code: "WB",
    type: "State",
    pilotStatus: "Pilot Region (Deep Coverage)",
    districts: [...WEST_BENGAL_DISTRICTS],
  },
  { name: "Andhra Pradesh", code: "AP", type: "State", pilotStatus: "Expanding Coverage", districts: ["Visakhapatnam", "Vijayawada (NTR)", "Guntur", "Tirupati"] },
  { name: "Arunachal Pradesh", code: "AR", type: "State", pilotStatus: "Expanding Coverage", districts: ["Itanagar Capital Complex", "Tawang", "Papum Pare"] },
  { name: "Assam", code: "AS", type: "State", pilotStatus: "Expanding Coverage", districts: ["Kamrup Metropolitan", "Dibrugarh", "Jorhat", "Cachar"] },
  { name: "Bihar", code: "BR", type: "State", pilotStatus: "Expanding Coverage", districts: ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur"] },
  { name: "Chhattisgarh", code: "CG", type: "State", pilotStatus: "Expanding Coverage", districts: ["Raipur", "Bilaspur", "Durg", "Bastar"] },
  { name: "Goa", code: "GA", type: "State", pilotStatus: "Expanding Coverage", districts: ["North Goa", "South Goa"] },
  { name: "Gujarat", code: "GJ", type: "State", pilotStatus: "Expanding Coverage", districts: ["Ahmedabad", "Surat", "Vadodara", "Rajkot"] },
  { name: "Haryana", code: "HR", type: "State", pilotStatus: "Expanding Coverage", districts: ["Gurugram", "Faridabad", "Hisar", "Ambala"] },
  { name: "Himachal Pradesh", code: "HP", type: "State", pilotStatus: "Expanding Coverage", districts: ["Shimla", "Kangra", "Mandi", "Kullu"] },
  { name: "Jharkhand", code: "JH", type: "State", pilotStatus: "Expanding Coverage", districts: ["Ranchi", "East Singhbhum", "Dhanbad", "Bokaro"] },
  { name: "Karnataka", code: "KA", type: "State", pilotStatus: "Expanding Coverage", districts: ["Bengaluru Urban", "Mysuru", "Dakshina Kannada", "Belagavi"] },
  { name: "Kerala", code: "KL", type: "State", pilotStatus: "Expanding Coverage", districts: ["Thiruvananthapuram", "Ernakulam", "Kozhikode", "Thrissur"] },
  { name: "Madhya Pradesh", code: "MP", type: "State", pilotStatus: "Expanding Coverage", districts: ["Bhopal", "Indore", "Jabalpur", "Gwalior"] },
  { name: "Maharashtra", code: "MH", type: "State", pilotStatus: "Expanding Coverage", districts: ["Mumbai City", "Pune", "Nagpur", "Nashik"] },
  { name: "Manipur", code: "MN", type: "State", pilotStatus: "Expanding Coverage", districts: ["Imphal West", "Imphal East", "Bishnupur"] },
  { name: "Meghalaya", code: "ML", type: "State", pilotStatus: "Expanding Coverage", districts: ["East Khasi Hills", "West Garo Hills"] },
  { name: "Mizoram", code: "MZ", type: "State", pilotStatus: "Expanding Coverage", districts: ["Aizawl", "Lunglei"] },
  { name: "Nagaland", code: "NL", type: "State", pilotStatus: "Expanding Coverage", districts: ["Kohima", "Dimapur"] },
  { name: "Odisha", code: "OD", type: "State", pilotStatus: "Expanding Coverage", districts: ["Khordha", "Cuttack", "Puri", "Sambalpur"] },
  { name: "Punjab", code: "PB", type: "State", pilotStatus: "Expanding Coverage", districts: ["Ludhiana", "Amritsar", "Jalandhar", "Patiala"] },
  { name: "Rajasthan", code: "RJ", type: "State", pilotStatus: "Expanding Coverage", districts: ["Jaipur", "Jodhpur", "Udaipur", "Kota"] },
  { name: "Sikkim", code: "SK", type: "State", pilotStatus: "Expanding Coverage", districts: ["Gangtok", "Namchi"] },
  { name: "Tamil Nadu", code: "TN", type: "State", pilotStatus: "Expanding Coverage", districts: ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli"] },
  { name: "Telangana", code: "TS", type: "State", pilotStatus: "Expanding Coverage", districts: ["Hyderabad", "Rangareddy", "Warangal"] },
  { name: "Tripura", code: "TR", type: "State", pilotStatus: "Expanding Coverage", districts: ["West Tripura", "Gomati"] },
  { name: "Uttar Pradesh", code: "UP", type: "State", pilotStatus: "Expanding Coverage", districts: ["Lucknow", "Varanasi", "Kanpur Nagar", "Gautam Buddha Nagar"] },
  { name: "Uttarakhand", code: "UK", type: "State", pilotStatus: "Expanding Coverage", districts: ["Dehradun", "Haridwar", "Nainital"] },
  { name: "Andaman and Nicobar Islands", code: "AN", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["South Andaman", "Nicobar"] },
  { name: "Chandigarh", code: "CH", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Chandigarh"] },
  { name: "Dadra and Nagar Haveli and Daman and Diu", code: "DN", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Daman", "Diu", "Silvassa"] },
  { name: "Delhi (NCT)", code: "DL", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Central Delhi", "New Delhi", "South Delhi", "East Delhi"] },
  { name: "Jammu and Kashmir", code: "JK", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Srinagar", "Jammu", "Anantnag"] },
  { name: "Ladakh", code: "LA", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Leh", "Kargil"] },
  { name: "Lakshadweep", code: "LD", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Kavaratti"] },
  { name: "Puducherry", code: "PY", type: "Union Territory", pilotStatus: "Expanding Coverage", districts: ["Puducherry", "Karaikal"] },
];

export function getDistrictsForState(stateName: string): string[] {
  const found = INDIAN_STATES_AND_UTS.find((s) => s.name === stateName);
  return found ? found.districts : [];
}

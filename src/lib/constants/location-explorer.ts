import { INDIAN_STATES_AND_UTS, type StateInfo } from "@/lib/constants/geography";
import type { ServiceCenter, VerificationStatus } from "@/lib/types";

export type IndiaRegion =
  | "All"
  | "North"
  | "East"
  | "Northeast"
  | "West"
  | "Central"
  | "South"
  | "Islands";

export interface GeoBoundingBox {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

export interface StateDepartmentInfo {
  name: string;
  focus: string;
  officialUrl: string | null;
  schemeCount?: number;
}

export interface StateProfileMeta {
  name: string;
  slug: string;
  code: string;
  type: "State" | "Union Territory";
  capital: string;
  region: Exclude<IndiaRegion, "All">;
  pilotStatus: StateInfo["pilotStatus"];
  officialPortal: string | null;
  officialPortalLabel: string;
  overview: string;
  departments: StateDepartmentInfo[];
  bounds: GeoBoundingBox;
}

export type StateExplorerMeta = StateProfileMeta;
export type FacilityCategory = PublicFacilityType;
export type PublicFacilityItem = PublicFacility;

export interface IndiaMapNode {
  state: string;
  slug: string;
  abbr: string;
  region: Exclude<IndiaRegion, "All">;
  type: "State" | "Union Territory";
  x: number;
  y: number;
  w: number;
  h: number;
  pilot?: boolean;
}

export interface LocalBodyOption {
  name: string;
  type: "Municipal Corporation" | "Municipality" | "CD Block" | "Local Body";
  areaType: "urban" | "rural";
}

export type PublicFacilityType =
  | "hospital"
  | "school"
  | "service_centre"
  | "govt_office"
  | "employment_centre"
  | "other";

export interface PublicFacility {
  id: string;
  name: string;
  facilityType: PublicFacilityType;
  facilityTypeLabel: string;
  governmentLevel: "Central" | "State" | "District" | "Local";
  state: string;
  district: string;
  blockOrMunicipality: string | null;
  areaType: "rural" | "urban" | "both";
  address: string;
  openingHours: string;
  contactInfo: string;
  sourceName: string;
  sourceUrl: string | null;
  verificationStatus: VerificationStatus;
  lat: number | null;
  lng: number | null;
  isNationalLocator?: boolean;
  services?: string[];
  workingHours?: string;
  helpline?: string | null;
  eligibilityOrNote?: string;
  officialPortal?: string | null;
  department?: string;
  localBody?: string;
}

export const INDIA_GEO_BOUNDS: GeoBoundingBox = {
  latMin: 6.5,
  latMax: 37.2,
  lngMin: 68.0,
  lngMax: 97.5,
};

export function slugifyPlace(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STATE_EXTENDED_META: Record<
  string,
  Omit<StateProfileMeta, "name" | "slug" | "code" | "type" | "pilotStatus">
> = {
  "West Bengal": {
    capital: "Kolkata",
    region: "East",
    officialPortal: "https://wb.gov.in/",
    officialPortalLabel: "Egiye Bangla — Govt. of West Bengal",
    overview:
      "Pilot coverage region featuring verified state schemes, all 23 districts, municipal & block subdivisions, and Bangla Sahayata Kendra (BSK) facilitation centres.",
    bounds: { latMin: 21.4, latMax: 27.3, lngMin: 85.8, lngMax: 89.9 },
    departments: [
      {
        name: "Department of Women & Child Development and Social Welfare",
        focus: "Kanyashree, Annapurna Bhandar, Rupashree, Disability & Old-Age Pensions",
        officialUrl: "https://wbcdwdsw.gov.in/",
      },
      {
        name: "Higher Education Department, Govt. of West Bengal",
        focus: "Swami Vivekananda Merit-cum-Means Scholarship & WB Student Credit Card",
        officialUrl: "https://banglaruchchashiksha.wb.gov.in/",
      },
      {
        name: "Department of Health & Family Welfare",
        focus: "Swasthya Sathi cashless assurance & District/Medical College Hospitals",
        officialUrl: "https://www.wbhealth.gov.in/",
      },
      {
        name: "Department of Agriculture",
        focus: "Krishak Bandhu (Natun), Bangla Shasya Bima & Block Krishi Helpdesks",
        officialUrl: "https://matirkatha.net/",
      },
      {
        name: "Department of Labour & Employment",
        focus: "Employment Bank (Yuvasree) & Vocational Skill Exchanges",
        officialUrl: "https://employmentbankwb.gov.in/",
      },
      {
        name: "Department of Urban Development & Municipal Affairs / P&RD",
        focus: "Bangla Awas Yojana, DAY-NULM urban livelihoods & Gram Panchayat housing",
        officialUrl: "https://www.wburbanservices.gov.in/",
      },
    ],
  },
  "Andhra Pradesh": {
    capital: "Amaravati",
    region: "South",
    officialPortal: "https://www.ap.gov.in/",
    officialPortalLabel: "Govt. of Andhra Pradesh Portal",
    overview: "Central Government schemes are active statewide; state welfare, health, and farmer registries are linked to official state portals.",
    bounds: { latMin: 12.6, latMax: 19.2, lngMin: 76.7, lngMax: 84.8 },
    departments: [
      { name: "Department of Grama / Ward Sachivalayam & Volunteer Services", focus: "Local citizen service delivery", officialUrl: "https://gramawardsachivalayam.ap.gov.in/" },
      { name: "Department of School & Higher Education, AP", focus: "State scholarships & student welfare", officialUrl: "https://www.ap.gov.in/" },
    ],
  },
  "Arunachal Pradesh": {
    capital: "Itanagar",
    region: "Northeast",
    officialPortal: "https://arunachalpradesh.gov.in/",
    officialPortalLabel: "Govt. of Arunachal Pradesh Portal",
    overview: "Central Government schemes apply statewide across all districts; state-level schemes are expanding.",
    bounds: { latMin: 26.6, latMax: 29.5, lngMin: 91.5, lngMax: 97.4 },
    departments: [
      { name: "Department of Social Justice, Empowerment & Tribal Affairs", focus: "Social welfare & tribal student aid", officialUrl: "https://arunachalpradesh.gov.in/" },
    ],
  },
  Assam: {
    capital: "Dispur",
    region: "Northeast",
    officialPortal: "https://assam.gov.in/",
    officialPortalLabel: "Govt. of Assam Official Portal",
    overview: "Central Government schemes apply statewide; Assam state portal hosts Orunodoi, education, and agriculture services.",
    bounds: { latMin: 24.1, latMax: 28.0, lngMin: 89.7, lngMax: 96.0 },
    departments: [
      { name: "Department of Social Justice & Empowerment, Assam", focus: "Welfare pensions & family support", officialUrl: "https://assam.gov.in/" },
      { name: "Sewa Setu — Govt. of Assam", focus: "Right to Public Services citizen portal", officialUrl: "https://sewasetu.assam.gov.in/" },
    ],
  },
  Bihar: {
    capital: "Patna",
    region: "East",
    officialPortal: "https://state.bihar.gov.in/",
    officialPortalLabel: "Govt. of Bihar Official Portal",
    overview: "Central Government schemes apply statewide across all districts; Bihar state student, health, and RTPS citizen services are accessible via official state portals.",
    bounds: { latMin: 24.3, latMax: 27.5, lngMin: 83.3, lngMax: 88.3 },
    departments: [
      { name: "ServicePlus / RTPS Bihar", focus: "Certificates, social security & public services", officialUrl: "https://serviceonline.bihar.gov.in/" },
      { name: "Education Department, Govt. of Bihar", focus: "Student Credit Card & Post-Matric Scholarships", officialUrl: "https://state.bihar.gov.in/educationbihar/" },
    ],
  },
  Chhattisgarh: {
    capital: "Raipur",
    region: "Central",
    officialPortal: "https://cgstate.gov.in/",
    officialPortalLabel: "Govt. of Chhattisgarh Portal",
    overview: "Central Government schemes apply statewide; state portals provide farmer, tribal welfare, and public distribution services.",
    bounds: { latMin: 17.8, latMax: 24.1, lngMin: 80.2, lngMax: 84.4 },
    departments: [
      { name: "e-District Chhattisgarh", focus: "Citizen certificates & welfare delivery", officialUrl: "https://edistrict.cgstate.gov.in/" },
    ],
  },
  Goa: {
    capital: "Panaji",
    region: "West",
    officialPortal: "https://www.goa.gov.in/",
    officialPortalLabel: "Govt. of Goa Official Portal",
    overview: "Central Government schemes apply across North and South Goa alongside state social welfare programs.",
    bounds: { latMin: 14.8, latMax: 15.8, lngMin: 73.6, lngMax: 74.4 },
    departments: [
      { name: "Directorate of Social Welfare, Goa", focus: "Dayanand Social Security & disability support", officialUrl: "https://www.goa.gov.in/" },
    ],
  },
  Gujarat: {
    capital: "Gandhinagar",
    region: "West",
    officialPortal: "https://gujaratindia.gov.in/",
    officialPortalLabel: "Govt. of Gujarat Official Portal",
    overview: "Central Government schemes apply statewide; Digital Gujarat hosts scholarship, housing, and citizen service applications.",
    bounds: { latMin: 20.1, latMax: 24.7, lngMin: 68.1, lngMax: 74.5 },
    departments: [
      { name: "Digital Gujarat Portal", focus: "Scholarships, ration & citizen services", officialUrl: "https://www.digitalgujarat.gov.in/" },
      { name: "Department of Agriculture, Farmers Welfare & Co-operation", focus: "Farmer assistance & i-Khedut services", officialUrl: "https://ikhedut.gujarat.gov.in/" },
    ],
  },
  Haryana: {
    capital: "Chandigarh",
    region: "North",
    officialPortal: "https://haryana.gov.in/",
    officialPortalLabel: "Govt. of Haryana Portal",
    overview: "Central Government schemes apply statewide; Antyodaya-SARAL integrates state welfare, pension, and employment schemes.",
    bounds: { latMin: 27.6, latMax: 30.9, lngMin: 74.4, lngMax: 77.6 },
    departments: [
      { name: "Antyodaya-SARAL Haryana", focus: "Unified citizen service & scheme portal", officialUrl: "https://saralharyana.gov.in/" },
    ],
  },
  "Himachal Pradesh": {
    capital: "Shimla",
    region: "North",
    officialPortal: "https://himachal.nic.in/",
    officialPortalLabel: "Govt. of Himachal Pradesh Portal",
    overview: "Central Government schemes apply across all hill districts; Himachal e-District and Mukhyamantri portals serve state programs.",
    bounds: { latMin: 30.3, latMax: 33.2, lngMin: 75.5, lngMax: 79.1 },
    departments: [
      { name: "Lok Mitra Kendra / e-District HP", focus: "Citizen certificates & social pensions", officialUrl: "https://edistrict.hp.gov.in/" },
    ],
  },
  Jharkhand: {
    capital: "Ranchi",
    region: "East",
    officialPortal: "https://www.jharkhand.gov.in/",
    officialPortalLabel: "Govt. of Jharkhand Official Portal",
    overview: "Central Government schemes apply statewide; e-Kalyan Jharkhand and Jharsewa deliver scholarships and district services.",
    bounds: { latMin: 21.9, latMax: 25.4, lngMin: 83.3, lngMax: 87.9 },
    departments: [
      { name: "e-Kalyan Jharkhand", focus: "Post-matric scholarships & welfare", officialUrl: "https://ekalyan.cgg.gov.in/" },
    ],
  },
  Karnataka: {
    capital: "Bengaluru",
    region: "South",
    officialPortal: "https://www.karnataka.gov.in/",
    officialPortalLabel: "Govt. of Karnataka Official Portal",
    overview: "Central Government schemes apply statewide; Seva Sindhu serves state guarantee, scholarship, and employment portals.",
    bounds: { latMin: 11.5, latMax: 18.5, lngMin: 74.0, lngMax: 78.6 },
    departments: [
      { name: "Seva Sindhu — Govt. of Karnataka", focus: "Unified state benefits & citizen services", officialUrl: "https://sevasindhu.karnataka.gov.in/" },
      { name: "State Scholarship Portal (SSP Karnataka)", focus: "Post-matric & pre-matric student aid", officialUrl: "https://ssp.postmatric.karnataka.gov.in/" },
    ],
  },
  Kerala: {
    capital: "Thiruvananthapuram",
    region: "South",
    officialPortal: "https://kerala.gov.in/",
    officialPortalLabel: "Govt. of Kerala Official Portal",
    overview: "Central Government schemes apply statewide alongside Kerala Akshaya centres, LIFE Mission, and social security pensions.",
    bounds: { latMin: 8.2, latMax: 12.8, lngMin: 74.8, lngMax: 77.5 },
    departments: [
      { name: "Akshaya e-Centres / e-District Kerala", focus: "Local civic & welfare facilitation", officialUrl: "https://edistrict.kerala.gov.in/" },
    ],
  },
  "Madhya Pradesh": {
    capital: "Bhopal",
    region: "Central",
    officialPortal: "https://mp.gov.in/",
    officialPortalLabel: "Govt. of Madhya Pradesh Portal",
    overview: "Central Government schemes apply statewide; Samagra, MP e-District, and Ladli Behna portals administer state programs.",
    bounds: { latMin: 21.1, latMax: 26.9, lngMin: 74.0, lngMax: 82.8 },
    departments: [
      { name: "Samagra Social Security Portal, MP", focus: "Welfare pensions, scholarships & household IDs", officialUrl: "https://samagra.gov.in/" },
    ],
  },
  Maharashtra: {
    capital: "Mumbai",
    region: "West",
    officialPortal: "https://www.maharashtra.gov.in/",
    officialPortalLabel: "Govt. of Maharashtra Official Portal",
    overview: "Central Government schemes apply statewide; Aaple Sarkar and MahaDBT deliver state scholarships, farmer aid, and civic services.",
    bounds: { latMin: 15.6, latMax: 22.1, lngMin: 72.6, lngMax: 80.9 },
    departments: [
      { name: "MahaDBT Portal — Govt. of Maharashtra", focus: "Scholarships, farmer subsidies & pensions", officialUrl: "https://mahadbt.maharashtra.gov.in/" },
      { name: "Aaple Sarkar Citizen Services", focus: "District & municipal e-Governance", officialUrl: "https://aaplesarkar.mahaonline.gov.in/" },
    ],
  },
  Manipur: {
    capital: "Imphal",
    region: "Northeast",
    officialPortal: "https://manipur.gov.in/",
    officialPortalLabel: "Govt. of Manipur Portal",
    overview: "Central Government schemes apply statewide across valley and hill districts; state-specific coverage is expanding.",
    bounds: { latMin: 23.8, latMax: 25.7, lngMin: 93.0, lngMax: 94.8 },
    departments: [
      { name: "Department of Social Welfare, Manipur", focus: "Senior, disability & women welfare", officialUrl: "https://manipur.gov.in/" },
    ],
  },
  Meghalaya: {
    capital: "Shillong",
    region: "Northeast",
    officialPortal: "https://meghalaya.gov.in/",
    officialPortalLabel: "Govt. of Meghalaya Portal",
    overview: "Central Government schemes apply statewide; state healthcare (MHIS) and e-Services portals support citizen access.",
    bounds: { latMin: 25.0, latMax: 26.1, lngMin: 89.8, lngMax: 92.8 },
    departments: [
      { name: "Meghalaya State Portal & e-Services", focus: "Certificates, scholarships & health insurance", officialUrl: "https://meghalaya.gov.in/" },
    ],
  },
  Mizoram: {
    capital: "Aizawl",
    region: "Northeast",
    officialPortal: "https://mizoram.gov.in/",
    officialPortalLabel: "Govt. of Mizoram Portal",
    overview: "Central Government schemes apply statewide across all districts; state-specific datasets are progressively onboarding.",
    bounds: { latMin: 21.9, latMax: 24.5, lngMin: 92.2, lngMax: 93.4 },
    departments: [
      { name: "Department of Social Welfare & Tribal Affairs, Mizoram", focus: "Social security & student scholarships", officialUrl: "https://mizoram.gov.in/" },
    ],
  },
  Nagaland: {
    capital: "Kohima",
    region: "Northeast",
    officialPortal: "https://nagaland.gov.in/",
    officialPortalLabel: "Govt. of Nagaland Portal",
    overview: "Central Government schemes apply statewide; Nagaland e-District and Common Scholarship portals assist residents.",
    bounds: { latMin: 25.2, latMax: 27.0, lngMin: 93.3, lngMax: 95.3 },
    departments: [
      { name: "Directorate of Higher Education & e-District Nagaland", focus: "State scholarships & district services", officialUrl: "https://nagaland.gov.in/" },
    ],
  },
  Odisha: {
    capital: "Bhubaneswar",
    region: "East",
    officialPortal: "https://odisha.gov.in/",
    officialPortalLabel: "Govt. of Odisha Official Portal",
    overview: "Central Government schemes apply statewide; Mo Seba Kendras, State Scholarship Portal, and Krushak Odisha support state benefits.",
    bounds: { latMin: 17.7, latMax: 22.6, lngMin: 81.3, lngMax: 87.5 },
    departments: [
      { name: "Odisha State Scholarship Portal", focus: "Pre-matric, post-matric & technical aid", officialUrl: "https://scholarship.odisha.gov.in/" },
      { name: "Department of Agriculture & Farmers' Empowerment", focus: "Farmer registration & crop support", officialUrl: "https://odisha.gov.in/" },
    ],
  },
  Punjab: {
    capital: "Chandigarh",
    region: "North",
    officialPortal: "https://punjab.gov.in/",
    officialPortalLabel: "Govt. of Punjab Official Portal",
    overview: "Central Government schemes apply statewide; Sewa Kendras and Dr. Ambedkar Scholarship Portal manage state workflows.",
    bounds: { latMin: 29.5, latMax: 32.5, lngMin: 73.8, lngMax: 76.9 },
    departments: [
      { name: "e-Sewa Punjab", focus: "Citizen certificates & social security pensions", officialUrl: "https://esewa.punjab.gov.in/" },
    ],
  },
  Rajasthan: {
    capital: "Jaipur",
    region: "North",
    officialPortal: "https://rajasthan.gov.in/",
    officialPortalLabel: "Govt. of Rajasthan Official Portal",
    overview: "Central Government schemes apply statewide; Jan Aadhaar, e-Mitra, and SSO Rajasthan serve state benefits.",
    bounds: { latMin: 23.0, latMax: 30.2, lngMin: 69.5, lngMax: 78.3 },
    departments: [
      { name: "SSO Rajasthan & e-Mitra", focus: "Jan Aadhaar, scholarships & welfare delivery", officialUrl: "https://sso.rajasthan.gov.in/" },
    ],
  },
  Sikkim: {
    capital: "Gangtok",
    region: "Northeast",
    officialPortal: "https://sikkim.gov.in/",
    officialPortalLabel: "Govt. of Sikkim Official Portal",
    overview: "Central Government schemes apply across all districts alongside state education and social security portals.",
    bounds: { latMin: 27.0, latMax: 28.2, lngMin: 88.0, lngMax: 88.9 },
    departments: [
      { name: "Social Justice & Welfare Department, Sikkim", focus: "Pensions & disability support", officialUrl: "https://sikkim.gov.in/" },
    ],
  },
  "Tamil Nadu": {
    capital: "Chennai",
    region: "South",
    officialPortal: "https://www.tn.gov.in/",
    officialPortalLabel: "Govt. of Tamil Nadu Official Portal",
    overview: "Central Government schemes apply statewide; TNeGA e-Sevai centres and Kalaignar Magalir / Pudhumai Penn portals run state programs.",
    bounds: { latMin: 8.0, latMax: 13.6, lngMin: 76.2, lngMax: 80.4 },
    departments: [
      { name: "Tamil Nadu e-Governance Agency (TNeGA)", focus: "e-Sevai centres & citizen services", officialUrl: "https://www.tnesevai.tn.gov.in/" },
      { name: "Health & Family Welfare Dept, TN", focus: "CMCHIS health cover & Govt Hospitals", officialUrl: "https://www.tn.gov.in/" },
    ],
  },
  Telangana: {
    capital: "Hyderabad",
    region: "South",
    officialPortal: "https://www.telangana.gov.in/",
    officialPortalLabel: "Govt. of Telangana Official Portal",
    overview: "Central Government schemes apply statewide; MeeSeva, Telangana ePASS scholarships, and Praja Palana facilitate state schemes.",
    bounds: { latMin: 15.8, latMax: 19.9, lngMin: 77.2, lngMax: 81.3 },
    departments: [
      { name: "Telangana ePASS & MeeSeva", focus: "Scholarships, welfare & district services", officialUrl: "https://telanganaepass.cgg.gov.in/" },
    ],
  },
  Tripura: {
    capital: "Agartala",
    region: "Northeast",
    officialPortal: "https://tripura.gov.in/",
    officialPortalLabel: "Govt. of Tripura Official Portal",
    overview: "Central Government schemes apply statewide; e-District Tripura and state social welfare portals support citizens.",
    bounds: { latMin: 22.9, latMax: 24.6, lngMin: 91.1, lngMax: 92.4 },
    departments: [
      { name: "Social Welfare & Social Education, Tripura", focus: "Social pensions & women/child welfare", officialUrl: "https://tripura.gov.in/" },
    ],
  },
  "Uttar Pradesh": {
    capital: "Lucknow",
    region: "North",
    officialPortal: "https://up.gov.in/",
    officialPortalLabel: "Govt. of Uttar Pradesh Official Portal",
    overview: "Central Government schemes apply statewide; UP Scholarship Portal, e-District UP, and SSPY pension portals manage state delivery.",
    bounds: { latMin: 23.8, latMax: 30.4, lngMin: 77.0, lngMax: 84.7 },
    departments: [
      { name: "UP Scholarship & Fee Reimbursement System", focus: "Pre/Post-matric & Dashmottar scholarships", officialUrl: "https://scholarship.up.gov.in/" },
      { name: "Integrated Social Pension Portal (SSPY UP)", focus: "Old age, widow & divyang pensions", officialUrl: "https://sspy-up.gov.in/" },
    ],
  },
  Uttarakhand: {
    capital: "Dehradun",
    region: "North",
    officialPortal: "https://uk.gov.in/",
    officialPortalLabel: "Govt. of Uttarakhand Official Portal",
    overview: "Central Government schemes apply statewide; Apuni Sarkar e-District portal manages state welfare and certificates.",
    bounds: { latMin: 28.7, latMax: 31.5, lngMin: 77.5, lngMax: 81.1 },
    departments: [
      { name: "Apuni Sarkar — Govt. of Uttarakhand", focus: "Unified e-services & social welfare", officialUrl: "https://eservices.uk.gov.in/" },
    ],
  },
  "Andaman and Nicobar Islands": {
    capital: "Sri Vijaya Puram (Port Blair)",
    region: "Islands",
    officialPortal: "https://www.andaman.gov.in/",
    officialPortalLabel: "Andaman & Nicobar Administration",
    overview: "Central Government schemes and UT administration social welfare services apply across island districts.",
    bounds: { latMin: 6.7, latMax: 13.7, lngMin: 92.1, lngMax: 94.0 },
    departments: [
      { name: "Directorate of Social Welfare, A&N", focus: "Island welfare & pension assistance", officialUrl: "https://www.andaman.gov.in/" },
    ],
  },
  Chandigarh: {
    capital: "Chandigarh",
    region: "North",
    officialPortal: "https://chandigarh.gov.in/",
    officialPortalLabel: "Chandigarh Administration",
    overview: "Central Government schemes and UT Sampark e-Governance centres serve residents across Chandigarh.",
    bounds: { latMin: 30.65, latMax: 30.82, lngMin: 76.68, lngMax: 76.86 },
    departments: [
      { name: "Department of Social Welfare, Chandigarh", focus: "Scholarships, pensions & Sampark centres", officialUrl: "https://chandigarh.gov.in/" },
    ],
  },
  "Dadra and Nagar Haveli and Daman and Diu": {
    capital: "Daman",
    region: "West",
    officialPortal: "https://ddd.gov.in/",
    officialPortalLabel: "UT Administration of DNH & DD",
    overview: "Central Government schemes and UT social welfare programs apply across Daman, Diu, and Silvassa.",
    bounds: { latMin: 20.0, latMax: 20.9, lngMin: 70.8, lngMax: 73.3 },
    departments: [
      { name: "Social Welfare & Education, DNH & DD", focus: "UT scholarships & welfare schemes", officialUrl: "https://ddd.gov.in/" },
    ],
  },
  "Delhi (NCT)": {
    capital: "New Delhi",
    region: "North",
    officialPortal: "https://delhi.gov.in/",
    officialPortalLabel: "Govt. of NCT of Delhi Portal",
    overview: "Central Government schemes apply alongside NCT Delhi e-District services, AIIMS/Lok Nayak public hospitals, and employment exchanges.",
    bounds: { latMin: 28.4, latMax: 28.88, lngMin: 76.84, lngMax: 77.35 },
    departments: [
      { name: "e-District Delhi (Revenue Dept)", focus: "Income/caste certificates & social pensions", officialUrl: "https://edistrict.delhigovt.nic.in/" },
      { name: "Department for Welfare of SC/ST/OBC, Delhi", focus: "Scholarships & financial aid", officialUrl: "https://delhi.gov.in/" },
      { name: "Directorate of Health Services, Delhi", focus: "Public hospitals & Mohalla/Polyclinic network", officialUrl: "https://health.delhi.gov.in/" },
    ],
  },
  "Jammu and Kashmir": {
    capital: "Srinagar / Jammu",
    region: "North",
    officialPortal: "https://www.jk.gov.in/",
    officialPortalLabel: "Govt. of Jammu & Kashmir Portal",
    overview: "Central Government schemes apply across all districts alongside J&K e-UNNAT citizen services and JK-SEHAT healthcare.",
    bounds: { latMin: 32.2, latMax: 34.8, lngMin: 73.7, lngMax: 76.9 },
    departments: [
      { name: "e-UNNAT J&K Citizen Portal", focus: "Public services & welfare certificates", officialUrl: "https://jan-sugam.jk.gov.in/" },
    ],
  },
  Ladakh: {
    capital: "Leh",
    region: "North",
    officialPortal: "https://ladakh.gov.in/",
    officialPortalLabel: "Administration of UT of Ladakh",
    overview: "Central Government schemes and UT administration programs serve Leh and Kargil districts.",
    bounds: { latMin: 32.3, latMax: 36.1, lngMin: 75.7, lngMax: 79.9 },
    departments: [
      { name: "Social & Tribal Welfare Department, Ladakh", focus: "Scholarships, pensions & tribal aid", officialUrl: "https://ladakh.gov.in/" },
    ],
  },
  Lakshadweep: {
    capital: "Kavaratti",
    region: "Islands",
    officialPortal: "https://lakshadweep.gov.in/",
    officialPortalLabel: "UT of Lakshadweep Administration",
    overview: "Central Government schemes and island welfare programs apply across Kavaratti and inhabited islands.",
    bounds: { latMin: 8.2, latMax: 12.4, lngMin: 71.7, lngMax: 74.1 },
    departments: [
      { name: "Department of Social Welfare & Tribal Affairs, Lakshadweep", focus: "Island welfare & education aid", officialUrl: "https://lakshadweep.gov.in/" },
    ],
  },
  Puducherry: {
    capital: "Puducherry",
    region: "South",
    officialPortal: "https://www.py.gov.in/",
    officialPortalLabel: "Govt. of Puducherry Portal",
    overview: "Central Government schemes and UT welfare services apply across Puducherry, Karaikal, Mahe, and Yanam.",
    bounds: { latMin: 10.8, latMax: 12.1, lngMin: 79.6, lngMax: 79.9 },
    departments: [
      { name: "Department of Women & Child Development, Puducherry", focus: "Social pensions & family assistance", officialUrl: "https://www.py.gov.in/" },
    ],
  },
};

export const STATE_PROFILES: StateProfileMeta[] = INDIAN_STATES_AND_UTS.map((s) => {
  const ext = STATE_EXTENDED_META[s.name];
  return {
    name: s.name,
    slug: slugifyPlace(s.name),
    code: s.code,
    type: s.type,
    capital: ext?.capital || s.districts[0] || s.name,
    region: ext?.region || "Central",
    pilotStatus: s.pilotStatus,
    officialPortal: ext?.officialPortal || null,
    officialPortalLabel: ext?.officialPortalLabel || `Official ${s.name} Portal`,
    overview:
      ext?.overview ||
      `Central Government schemes apply across ${s.name}. State-specific schemes are progressively onboarded.`,
    departments: ext?.departments || [],
    bounds: ext?.bounds || INDIA_GEO_BOUNDS,
  };
});

export function getStateProfileByName(name: string): StateProfileMeta | undefined {
  return STATE_PROFILES.find((s) => s.name.toLowerCase() === name.toLowerCase());
}

export function getStateProfileBySlug(slug: string): StateProfileMeta | undefined {
  const normalized = slugifyPlace(slug);
  return STATE_PROFILES.find(
    (s) => s.slug === normalized || s.code.toLowerCase() === normalized
  );
}

export function getDistrictNameBySlug(
  stateName: string,
  districtSlug: string
): string | undefined {
  const state = INDIAN_STATES_AND_UTS.find((s) => s.name === stateName);
  if (!state) return undefined;
  const normalized = slugifyPlace(districtSlug);
  return state.districts.find((d) => slugifyPlace(d) === normalized);
}

// Interactive schematic India map covering ALL 28 States + 8 Union Territories (36 total)
export const INDIA_INTERACTIVE_MAP_NODES: IndiaMapNode[] = [
  { state: "Jammu and Kashmir", slug: "jammu-and-kashmir", abbr: "JK", region: "North", type: "Union Territory", x: 112, y: 18, w: 46, h: 30 },
  { state: "Ladakh", slug: "ladakh", abbr: "LA", region: "North", type: "Union Territory", x: 162, y: 18, w: 48, h: 30 },
  { state: "Himachal Pradesh", slug: "himachal-pradesh", abbr: "HP", region: "North", type: "State", x: 130, y: 54, w: 42, h: 28 },
  { state: "Punjab", slug: "punjab", abbr: "PB", region: "North", type: "State", x: 84, y: 66, w: 40, h: 28 },
  { state: "Chandigarh", slug: "chandigarh", abbr: "CH", region: "North", type: "Union Territory", x: 128, y: 86, w: 26, h: 20 },
  { state: "Uttarakhand", slug: "uttarakhand", abbr: "UK", region: "North", type: "State", x: 176, y: 66, w: 42, h: 28 },
  { state: "Haryana", slug: "haryana", abbr: "HR", region: "North", type: "State", x: 96, y: 100, w: 40, h: 28 },
  { state: "Delhi (NCT)", slug: "delhi-nct", abbr: "DL", region: "North", type: "Union Territory", x: 140, y: 108, w: 32, h: 24 },
  { state: "Rajasthan", slug: "rajasthan", abbr: "RJ", region: "North", type: "State", x: 34, y: 112, w: 56, h: 48 },
  { state: "Uttar Pradesh", slug: "uttar-pradesh", abbr: "UP", region: "North", type: "State", x: 144, y: 136, w: 62, h: 36 },
  { state: "Bihar", slug: "bihar", abbr: "BR", region: "East", type: "State", x: 212, y: 140, w: 46, h: 32 },
  { state: "Sikkim", slug: "sikkim", abbr: "SK", region: "Northeast", type: "State", x: 264, y: 114, w: 28, h: 24 },
  { state: "Assam", slug: "assam", abbr: "AS", region: "Northeast", type: "State", x: 298, y: 122, w: 46, h: 26 },
  { state: "Arunachal Pradesh", slug: "arunachal-pradesh", abbr: "AR", region: "Northeast", type: "State", x: 322, y: 88, w: 52, h: 28 },
  { state: "Gujarat", slug: "gujarat", abbr: "GJ", region: "West", type: "State", x: 20, y: 168, w: 54, h: 40 },
  { state: "Dadra and Nagar Haveli and Daman and Diu", slug: "dadra-and-nagar-haveli-and-daman-and-diu", abbr: "DN", region: "West", type: "Union Territory", x: 24, y: 212, w: 32, h: 22 },
  { state: "Madhya Pradesh", slug: "madhya-pradesh", abbr: "MP", region: "Central", type: "State", x: 82, y: 174, w: 68, h: 38 },
  { state: "Jharkhand", slug: "jharkhand", abbr: "JH", region: "East", type: "State", x: 208, y: 176, w: 44, h: 32 },
  { state: "West Bengal", slug: "west-bengal", abbr: "WB", region: "East", type: "State", x: 256, y: 164, w: 46, h: 46, pilot: true },
  { state: "Meghalaya", slug: "meghalaya", abbr: "ML", region: "Northeast", type: "State", x: 302, y: 152, w: 38, h: 24 },
  { state: "Nagaland", slug: "nagaland", abbr: "NL", region: "Northeast", type: "State", x: 348, y: 122, w: 34, h: 24 },
  { state: "Manipur", slug: "manipur", abbr: "MN", region: "Northeast", type: "State", x: 346, y: 150, w: 34, h: 24 },
  { state: "Tripura", slug: "tripura", abbr: "TR", region: "Northeast", type: "State", x: 310, y: 180, w: 32, h: 24 },
  { state: "Mizoram", slug: "mizoram", abbr: "MZ", region: "Northeast", type: "State", x: 346, y: 178, w: 34, h: 26 },
  { state: "Maharashtra", slug: "maharashtra", abbr: "MH", region: "West", type: "State", x: 64, y: 220, w: 64, h: 42 },
  { state: "Chhattisgarh", slug: "chhattisgarh", abbr: "CG", region: "Central", type: "State", x: 154, y: 214, w: 44, h: 42 },
  { state: "Odisha", slug: "odisha", abbr: "OD", region: "East", type: "State", x: 206, y: 214, w: 48, h: 40 },
  { state: "Goa", slug: "goa", abbr: "GA", region: "West", type: "State", x: 56, y: 266, w: 30, h: 24 },
  { state: "Telangana", slug: "telangana", abbr: "TS", region: "South", type: "State", x: 132, y: 258, w: 48, h: 32 },
  { state: "Andhra Pradesh", slug: "andhra-pradesh", abbr: "AP", region: "South", type: "State", x: 148, y: 294, w: 54, h: 38 },
  { state: "Karnataka", slug: "karnataka", abbr: "KA", region: "South", type: "State", x: 88, y: 280, w: 46, h: 44 },
  { state: "Kerala", slug: "kerala", abbr: "KL", region: "South", type: "State", x: 90, y: 330, w: 38, h: 42 },
  { state: "Tamil Nadu", slug: "tamil-nadu", abbr: "TN", region: "South", type: "State", x: 132, y: 336, w: 50, h: 40 },
  { state: "Puducherry", slug: "puducherry", abbr: "PY", region: "South", type: "Union Territory", x: 186, y: 344, w: 32, h: 24 },
  { state: "Lakshadweep", slug: "lakshadweep", abbr: "LD", region: "Islands", type: "Union Territory", x: 24, y: 334, w: 38, h: 26 },
  { state: "Andaman and Nicobar Islands", slug: "andaman-and-nicobar-islands", abbr: "AN", region: "Islands", type: "Union Territory", x: 318, y: 322, w: 44, h: 46 },
];

// Blocks & Municipalities for supported districts (never fabricated for unsupported districts)
export const SUPPORTED_LOCAL_BODIES: Record<string, LocalBodyOption[]> = {
  "West Bengal::Kolkata": [
    { name: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI", type: "Municipal Corporation", areaType: "urban" },
  ],
  "West Bengal::Howrah": [
    { name: "Howrah Municipal Corporation", type: "Municipal Corporation", areaType: "urban" },
    { name: "Uluberia Municipality", type: "Municipality", areaType: "urban" },
    { name: "Bally-Jagacha CD Block", type: "CD Block", areaType: "rural" },
    { name: "Domjur CD Block", type: "CD Block", areaType: "rural" },
    { name: "Sankrail CD Block", type: "CD Block", areaType: "rural" },
    { name: "Amta-I CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::North 24 Parganas": [
    { name: "Bidhannagar Municipal Corporation", type: "Municipal Corporation", areaType: "urban" },
    { name: "Barasat Municipality", type: "Municipality", areaType: "urban" },
    { name: "Barrackpore Municipality", type: "Municipality", areaType: "urban" },
    { name: "Barasat-I CD Block", type: "CD Block", areaType: "rural" },
    { name: "Habra-I CD Block", type: "CD Block", areaType: "rural" },
    { name: "Basirhat-I CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::South 24 Parganas": [
    { name: "Baruipur Municipality", type: "Municipality", areaType: "urban" },
    { name: "Diamond Harbour Municipality", type: "Municipality", areaType: "urban" },
    { name: "Canning-I CD Block", type: "CD Block", areaType: "rural" },
    { name: "Kakdwip CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Darjeeling": [
    { name: "Siliguri Municipal Corporation", type: "Municipal Corporation", areaType: "urban" },
    { name: "Darjeeling Municipality", type: "Municipality", areaType: "urban" },
    { name: "Kurseong Municipality", type: "Municipality", areaType: "urban" },
    { name: "Matigara CD Block", type: "CD Block", areaType: "rural" },
    { name: "Naxalbari CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Purba Bardhaman": [
    { name: "Bardhaman Municipality", type: "Municipality", areaType: "urban" },
    { name: "Kalna Municipality", type: "Municipality", areaType: "urban" },
    { name: "Katwa Municipality", type: "Municipality", areaType: "urban" },
    { name: "Burdwan-I CD Block", type: "CD Block", areaType: "rural" },
    { name: "Bhatar CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Hooghly": [
    { name: "Chandannagar Municipal Corporation", type: "Municipal Corporation", areaType: "urban" },
    { name: "Serampore Municipality", type: "Municipality", areaType: "urban" },
    { name: "Chinsurah-Mogra CD Block", type: "CD Block", areaType: "rural" },
    { name: "Arambagh CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Nadia": [
    { name: "Krishnanagar Municipality", type: "Municipality", areaType: "urban" },
    { name: "Kalyani Municipality", type: "Municipality", areaType: "urban" },
    { name: "Ranaghat-I CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Murshidabad": [
    { name: "Berhampore Municipality", type: "Municipality", areaType: "urban" },
    { name: "Jangipur Municipality", type: "Municipality", areaType: "urban" },
    { name: "Murshidabad-Jiaganj CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Bankura": [
    { name: "Bankura Municipality", type: "Municipality", areaType: "urban" },
    { name: "Bishnupur Municipality", type: "Municipality", areaType: "urban" },
    { name: "Khatra CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Paschim Medinipur": [
    { name: "Medinipur Municipality", type: "Municipality", areaType: "urban" },
    { name: "Kharagpur Municipality", type: "Municipality", areaType: "urban" },
    { name: "Ghatal CD Block", type: "CD Block", areaType: "rural" },
  ],
  "West Bengal::Malda": [
    { name: "English Bazar Municipality", type: "Municipality", areaType: "urban" },
    { name: "Old Malda Municipality", type: "Municipality", areaType: "urban" },
    { name: "Chanchal-I CD Block", type: "CD Block", areaType: "rural" },
  ],
  "Delhi (NCT)::New Delhi": [
    { name: "New Delhi Municipal Council (NDMC)", type: "Local Body", areaType: "urban" },
    { name: "Delhi Cantonment Board", type: "Local Body", areaType: "urban" },
  ],
  "Delhi (NCT)::Central Delhi": [
    { name: "Municipal Corporation of Delhi (MCD) — City-SP Zone", type: "Municipal Corporation", areaType: "urban" },
  ],
  "Maharashtra::Mumbai City": [
    { name: "Brihanmumbai Municipal Corporation (BMC)", type: "Municipal Corporation", areaType: "urban" },
  ],
  "Maharashtra::Pune": [
    { name: "Pune Municipal Corporation (PMC)", type: "Municipal Corporation", areaType: "urban" },
    { name: "Haveli Taluka / Panchayat Samiti", type: "CD Block", areaType: "rural" },
  ],
  "Karnataka::Bengaluru Urban": [
    { name: "Bruhat Bengaluru Mahanagara Palike (BBMP)", type: "Municipal Corporation", areaType: "urban" },
    { name: "Anekal Taluk Panchayat", type: "CD Block", areaType: "rural" },
  ],
  "Tamil Nadu::Chennai": [
    { name: "Greater Chennai Corporation (GCC)", type: "Municipal Corporation", areaType: "urban" },
  ],
};

export function getSupportedLocalBodies(
  stateName: string,
  districtName: string
): LocalBodyOption[] {
  if (!stateName || !districtName || districtName === "All") return [];
  return SUPPORTED_LOCAL_BODIES[`${stateName}::${districtName}`] || [];
}

export const DISTRICT_BOUNDS: Record<string, GeoBoundingBox> = {
  "West Bengal::Kolkata": { latMin: 22.45, latMax: 22.64, lngMin: 88.26, lngMax: 88.43 },
  "West Bengal::Howrah": { latMin: 22.22, latMax: 22.78, lngMin: 87.84, lngMax: 88.36 },
  "West Bengal::North 24 Parganas": { latMin: 22.15, latMax: 23.25, lngMin: 88.32, lngMax: 89.10 },
  "West Bengal::Darjeeling": { latMin: 26.45, latMax: 27.22, lngMin: 87.98, lngMax: 88.58 },
  "West Bengal::Purba Bardhaman": { latMin: 22.95, latMax: 23.85, lngMin: 87.45, lngMax: 88.38 },
  "West Bengal::Nadia": { latMin: 22.88, latMax: 24.08, lngMin: 88.15, lngMax: 88.82 },
  "Delhi (NCT)::New Delhi": { latMin: 28.50, latMax: 28.66, lngMin: 77.10, lngMax: 77.27 },
  "Delhi (NCT)::Central Delhi": { latMin: 28.60, latMax: 28.72, lngMin: 77.15, lngMax: 77.26 },
};

export const FACILITY_TYPE_LABELS: Record<PublicFacilityType, string> = {
  hospital: "Government Hospital",
  school: "Government School",
  service_centre: "Public Service Centre",
  govt_office: "Government Office",
  employment_centre: "Employment Centre",
  other: "Other Public Facility",
};

// Strictly curated, real landmark public facilities; never invented for unsupported districts
const ADDITIONAL_PUBLIC_FACILITIES: PublicFacility[] = [
  {
    id: "fac-wb-kol-medcollege",
    name: "Medical College and Hospital, Kolkata",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Kolkata",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    address: "88, College Street, Kolkata - 700073, West Bengal",
    openingHours: "Emergency: 24x7 · OPD: Confirm morning ticket window via official hospital desk",
    contactInfo: "Check WB Health Directory / Hospital Enquiry",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5736,
    lng: 88.3619,
  },
  {
    id: "fac-wb-kol-sskm",
    name: "IPGMER & SSKM Hospital, Kolkata",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Kolkata",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    address: "244, Acharya Jagadish Chandra Bose Road, Bhowanipore, Kolkata - 700020",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule (Verify via WB Health Portal)",
    contactInfo: "Verify current OPD helpline on WB Health Portal",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5396,
    lng: 88.3426,
  },
  {
    id: "fac-wb-kol-hareschool",
    name: "Hare School, Kolkata (Government Institution)",
    facilityType: "school",
    facilityTypeLabel: "Government School",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Kolkata",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    address: "87, Peary Mohan Sarkar Street, College Square, Kolkata - 700073",
    openingHours: "Mon–Sat academic hours (Confirm seasonal school schedule directly)",
    contactInfo: "Verify directly via School Education Dept / Banglar Shiksha",
    sourceName: "School Education Department, Govt. of West Bengal (Banglar Shiksha)",
    sourceUrl: "https://banglarshiksha.wb.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5754,
    lng: 88.3638,
  },
  {
    id: "fac-wb-kol-kmc",
    name: "Kolkata Municipal Corporation (KMC) Central Municipal Office",
    facilityType: "govt_office",
    facilityTypeLabel: "Government Office",
    governmentLevel: "Local",
    state: "West Bengal",
    district: "Kolkata",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    address: "5, S.N. Banerjee Road, Esplanade, Kolkata - 700013",
    openingHours: "Mon–Fri, 10:00 AM – 5:30 PM (Verify municipal counter hours)",
    contactInfo: "Visit official KMC Portal for department & borough helplines",
    sourceName: "Kolkata Municipal Corporation Official Portal",
    sourceUrl: "https://www.kmcgov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5618,
    lng: 88.3526,
  },
  {
    id: "fac-wb-kol-emp",
    name: "Regional Employment Exchange, Kolkata",
    facilityType: "employment_centre",
    facilityTypeLabel: "Employment Centre",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Kolkata",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    address: "5, Council House Street, B.B.D. Bagh, Kolkata - 700001",
    openingHours: "Mon–Fri, 10:00 AM – 5:00 PM (Verify local holiday schedule)",
    contactInfo: "Use Employment Bank WB portal for registration & inquiries",
    sourceName: "Directorate of Employment, Govt. of West Bengal",
    sourceUrl: "https://employmentbankwb.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5701,
    lng: 88.3484,
  },
  {
    id: "fac-wb-hwh-hosp",
    name: "Howrah District Hospital",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "District",
    state: "West Bengal",
    district: "Howrah",
    blockOrMunicipality: "Howrah Municipal Corporation",
    areaType: "urban",
    address: "10, Biplabi Haren Ghosh Sarani, Howrah Maidan, Howrah - 711101",
    openingHours: "Emergency: 24x7 · OPD: Morning schedule (Confirm at hospital counter)",
    contactInfo: "Check WB Health Directory / Howrah District Portal",
    sourceName: "Department of Health & Family Welfare / Howrah District Portal",
    sourceUrl: "https://howrah.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5835,
    lng: 88.3292,
  },
  {
    id: "fac-wb-hwh-school",
    name: "Howrah Zilla School (Government High School)",
    facilityType: "school",
    facilityTypeLabel: "Government School",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Howrah",
    blockOrMunicipality: "Howrah Municipal Corporation",
    areaType: "urban",
    address: "9, Church Road, Howrah Maidan, Howrah - 711101",
    openingHours: "Mon–Sat school hours (Confirm academic calendar directly)",
    contactInfo: "Verify via Banglar Shiksha School Directory",
    sourceName: "Banglar Shiksha — Dept. of School Education, WB",
    sourceUrl: "https://banglarshiksha.wb.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.5855,
    lng: 88.3347,
  },
  {
    id: "fac-wb-n24-hosp",
    name: "Barasat Government Medical College & Hospital",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "North 24 Parganas",
    blockOrMunicipality: "Barasat Municipality",
    areaType: "urban",
    address: "Banamalipur, Barasat, North 24 Parganas - 700124, West Bengal",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule",
    contactInfo: "Verify OPD counters via WB Health Portal",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 22.7219,
    lng: 88.4819,
  },
  {
    id: "fac-wb-dar-nbmch",
    name: "North Bengal Medical College & Hospital (NBMCH), Siliguri",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Darjeeling",
    blockOrMunicipality: "Matigara CD Block",
    areaType: "both",
    address: "Sushrut Nagar, Matigara, Siliguri, Darjeeling - 734012, West Bengal",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule",
    contactInfo: "Verify current helpline on WB Health Portal",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 26.6939,
    lng: 88.3748,
  },
  {
    id: "fac-wb-pbd-bmch",
    name: "Burdwan Medical College & Hospital, Purba Bardhaman",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Purba Bardhaman",
    blockOrMunicipality: "Bardhaman Municipality",
    areaType: "both",
    address: "Baburbag, Rajbati, Bardhaman, Purba Bardhaman - 713104",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule",
    contactInfo: "Verify current desk contacts on Purba Bardhaman / WB Health Portal",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 23.2504,
    lng: 87.8492,
  },
  {
    id: "fac-dl-aiims",
    name: "All India Institute of Medical Sciences (AIIMS), New Delhi",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "Central",
    state: "Delhi (NCT)",
    district: "New Delhi",
    blockOrMunicipality: "New Delhi Municipal Council (NDMC)",
    areaType: "urban",
    address: "Sri Aurobindo Marg, Ansari Nagar East, New Delhi - 110029",
    openingHours: "Emergency: 24x7 · OPD appointments via ORS Patient Portal",
    contactInfo: "Use Official AIIMS / ORS Portal (ors.gov.in)",
    sourceName: "Ministry of Health & Family Welfare / AIIMS New Delhi",
    sourceUrl: "https://www.aiims.edu/",
    verificationStatus: "demo_sample",
    lat: 28.5672,
    lng: 77.2100,
  },
  {
    id: "fac-dl-lnjp",
    name: "Lok Nayak Hospital, Delhi",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "Delhi (NCT)",
    district: "Central Delhi",
    blockOrMunicipality: "Municipal Corporation of Delhi (MCD) — City-SP Zone",
    areaType: "urban",
    address: "Jawaharlal Nehru Marg, near Delhi Gate, New Delhi - 110002",
    openingHours: "Emergency: 24x7 · OPD: Morning schedule (Confirm via Delhi Health Portal)",
    contactInfo: "Verify via Directorate of Health Services, Delhi",
    sourceName: "Directorate of Health Services, Govt. of NCT of Delhi",
    sourceUrl: "https://health.delhi.gov.in/",
    verificationStatus: "demo_sample",
    lat: 28.6382,
    lng: 77.2392,
  },
  {
    id: "fac-wb-nad-ranaghat-bdo",
    name: "Ranaghat-I Block Development Office (BDO Office)",
    facilityType: "govt_office",
    facilityTypeLabel: "Government Office",
    governmentLevel: "Local",
    state: "West Bengal",
    district: "Nadia",
    blockOrMunicipality: "Ranaghat-I CD Block",
    areaType: "rural",
    address: "Office of the Block Development Officer, Habibpur, Ranaghat, Nadia - 741403, West Bengal",
    openingHours: "Mon–Fri, 10:00 AM – 5:30 PM (Verify local holiday schedule)",
    contactInfo: "03473-281885 / 03473-281161",
    sourceName: "Ranaghat Sub-Division & Nadia District Administration",
    sourceUrl: "https://ranaghat.gov.in/",
    verificationStatus: "demo_sample",
    lat: 23.1755,
    lng: 88.5673,
  },
  {
    id: "fac-wb-nad-ranaghat-sdh",
    name: "Ranaghat Sub-Divisional Hospital (Anulia Hospital)",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Nadia",
    blockOrMunicipality: "Ranaghat-I CD Block",
    areaType: "both",
    address: "5H83+QCR, Subhas Avenue, Sreenath Pur, Anulia, Ranaghat, Nadia - 741201, West Bengal",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule (Confirm at hospital counter)",
    contactInfo: "Verify current helpline via WB Health Portal",
    sourceName: "Department of Health & Family Welfare, Govt. of West Bengal",
    sourceUrl: "https://www.wbhealth.gov.in/",
    verificationStatus: "demo_sample",
    lat: 23.166987,
    lng: 88.553516,
  },
  {
    id: "fac-wb-nad-kv-ranaghat",
    name: "PM SHRI Kendriya Vidyalaya Ranaghat",
    facilityType: "school",
    facilityTypeLabel: "Government School",
    governmentLevel: "Central",
    state: "West Bengal",
    district: "Nadia",
    blockOrMunicipality: "Ranaghat-I CD Block",
    areaType: "both",
    address: "Village Kumarshatpur, P.O. Ranaghat, Near Aistala, Nadia - 741201, West Bengal",
    openingHours: "Mon–Sat academic hours (Confirm seasonal school timings on official portal)",
    contactInfo: "Verify school office details via official KVS portal",
    sourceName: "Kendriya Vidyalaya Sangathan (KVS), Ministry of Education",
    sourceUrl: "https://ranaghat.kvs.ac.in/",
    verificationStatus: "demo_sample",
    lat: 23.1920,
    lng: 88.5645,
  },
  {
    id: "fac-wb-nad-pc-highschool",
    name: "Ranaghat Pal Choudhury High School",
    facilityType: "school",
    facilityTypeLabel: "Government School",
    governmentLevel: "State",
    state: "West Bengal",
    district: "Nadia",
    blockOrMunicipality: "Ranaghat-I CD Block",
    areaType: "both",
    address: "School Lane, Choto Bazar, Netaji Subhash Avenue, Ranaghat, Nadia - 741201, West Bengal",
    openingHours: "Mon–Sat academic hours (Confirm academic calendar directly)",
    contactInfo: "Verify via Banglar Shiksha School Directory",
    sourceName: "Banglar Shiksha — Dept. of School Education, WB",
    sourceUrl: "https://banglarshiksha.wb.gov.in/",
    verificationStatus: "demo_sample",
    lat: 23.1782,
    lng: 88.5642,
  },
  {
    id: "fac-wb-nad-dist-hosp",
    name: "Nadia District Hospital (Saktinagar), Krishnagar",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "District",
    state: "West Bengal",
    district: "Nadia",
    blockOrMunicipality: "Krishnanagar Municipality",
    areaType: "both",
    address: "T.D. Banerjee Road, Saktinagar, P.O. Krishnagar, P.S. Kotwali, Nadia - 741102, West Bengal",
    openingHours: "Emergency: 24x7 · OPD: Mon–Sat morning schedule",
    contactInfo: "helpdeskndh26@wbhealth.gov.in",
    sourceName: "Nadia District Hospital / WB Health Department",
    sourceUrl: "https://www.nadiadistricthospital.com/",
    verificationStatus: "demo_sample",
    lat: 23.4045,
    lng: 88.4865,
  },
  {
    id: "fac-in-udise-kys",
    name: "Know Your School (UDISE+) — All-India Government School Directory",
    facilityType: "school",
    facilityTypeLabel: "Government School",
    governmentLevel: "Central",
    state: "All India",
    district: "All Districts",
    blockOrMunicipality: null,
    areaType: "both",
    address: "Search verified government and aided schools by state, district, block, or PIN code",
    openingHours: "Portal 24x7 · School office hours vary locally",
    contactInfo: "Ministry of Education Official School Locator",
    sourceName: "Department of School Education & Literacy, Govt. of India",
    sourceUrl: "https://kys.udiseplus.gov.in/",
    verificationStatus: "demo_sample",
    lat: null,
    lng: null,
    isNationalLocator: true,
  },
  {
    id: "fac-in-abdm-hfr",
    name: "Ayushman Bharat Digital Mission (ABDM) — Health Facility Registry",
    facilityType: "hospital",
    facilityTypeLabel: "Government Hospital",
    governmentLevel: "Central",
    state: "All India",
    district: "All Districts",
    blockOrMunicipality: null,
    areaType: "both",
    address: "Official nationwide registry to verify public hospitals, PHCs, CHCs, and clinics by district",
    openingHours: "Portal 24x7 · Emergency desks 24x7 at district hospitals",
    contactInfo: "14555 / Verify hospital listings on facility.abdm.gov.in",
    sourceName: "National Health Authority, Govt. of India",
    sourceUrl: "https://facility.abdm.gov.in/",
    verificationStatus: "demo_sample",
    lat: null,
    lng: null,
    isNationalLocator: true,
  },
  {
    id: "fac-in-igod",
    name: "Integrated Government Online Directory (IGOD)",
    facilityType: "govt_office",
    facilityTypeLabel: "Government Office",
    governmentLevel: "Central",
    state: "All India",
    district: "All Districts",
    blockOrMunicipality: null,
    areaType: "both",
    address: "Official directory of Central, State, District Collectorate, and Block government offices across India",
    openingHours: "Portal 24x7 · Office hours generally Mon–Fri / Sat",
    contactInfo: "Verify specific office contact via igod.gov.in",
    sourceName: "National Informatics Centre (NIC), Govt. of India",
    sourceUrl: "https://igod.gov.in/",
    verificationStatus: "demo_sample",
    lat: null,
    lng: null,
    isNationalLocator: true,
  },
  {
    id: "fac-in-ncs",
    name: "National Career Service (NCS) — Employment & Model Career Centres",
    facilityType: "employment_centre",
    facilityTypeLabel: "Employment Centre",
    governmentLevel: "Central",
    state: "All India",
    district: "All Districts",
    blockOrMunicipality: null,
    areaType: "both",
    address: "Pan-India locator directory for State Employment Exchanges & Model Career Centres",
    openingHours: "Portal 24x7 · Physical centre hours vary by district",
    contactInfo: "1514 (NCS Helpline — verify active hours on ncs.gov.in)",
    sourceName: "Ministry of Labour & Employment, Govt. of India",
    sourceUrl: "https://www.ncs.gov.in/",
    verificationStatus: "demo_sample",
    lat: null,
    lng: null,
    isNationalLocator: true,
  },
];

// Coordinates for the seeded DB service centers so they appear cleanly on the facility map
const SEEDED_CENTER_GEO: Record<
  string,
  {
    facilityType: PublicFacilityType;
    blockOrMunicipality: string | null;
    areaType: "rural" | "urban" | "both";
    lat: number | null;
    lng: number | null;
    sourceName: string;
    isNationalLocator?: boolean;
  }
> = {
  "Bangla Sahayata Kendra (BSK) — Kolkata Collectorate Hub": {
    facilityType: "service_centre",
    blockOrMunicipality: "Kolkata Municipal Corporation (KMC) — Central / Boroughs I–XVI",
    areaType: "urban",
    lat: 22.5712,
    lng: 88.3489,
    sourceName: "Bangla Sahayata Kendra Portal, Govt. of West Bengal",
  },
  "Bangla Sahayata Kendra (BSK) — Howrah Sadar": {
    facilityType: "service_centre",
    blockOrMunicipality: "Howrah Municipal Corporation",
    areaType: "both",
    lat: 22.5852,
    lng: 88.3418,
    sourceName: "Bangla Sahayata Kendra Portal, Govt. of West Bengal",
  },
  "District Social Welfare Office — North 24 Parganas (Barasat)": {
    facilityType: "govt_office",
    blockOrMunicipality: "Barasat Municipality",
    areaType: "both",
    lat: 22.7244,
    lng: 88.4785,
    sourceName: "North 24 Parganas District Administration Portal",
  },
  "District Employment Exchange — Darjeeling / Siliguri": {
    facilityType: "employment_centre",
    blockOrMunicipality: "Siliguri Municipal Corporation",
    areaType: "both",
    lat: 26.7271,
    lng: 88.3953,
    sourceName: "Directorate of Employment, Govt. of West Bengal",
  },
  "Purba Bardhaman Krishi Bhawan (Block/District Agriculture Office)": {
    facilityType: "other",
    blockOrMunicipality: "Bardhaman Municipality",
    areaType: "rural",
    lat: 23.2324,
    lng: 87.8615,
    sourceName: "Purba Bardhaman District Official Portal",
  },
  "Common Service Centre (CSC) Digital Seva — National Network": {
    facilityType: "service_centre",
    blockOrMunicipality: null,
    areaType: "both",
    lat: null,
    lng: null,
    sourceName: "CSC e-Governance Services India Ltd.",
    isNationalLocator: true,
  },
};

export function mergePublicFacilities(
  dbServiceCenters: ServiceCenter[]
): PublicFacility[] {
  const mappedDb: PublicFacility[] = dbServiceCenters.map((sc) => {
    const geo = SEEDED_CENTER_GEO[sc.name];
    const facilityType: PublicFacilityType =
      geo?.facilityType ||
      (sc.service_type.toLowerCase().includes("employment")
        ? "employment_centre"
        : sc.service_type.toLowerCase().includes("hospital")
        ? "hospital"
        : sc.service_type.toLowerCase().includes("school")
        ? "school"
        : sc.service_type.toLowerCase().includes("office")
        ? "govt_office"
        : "service_centre");

    return {
      id: sc.id,
      name: sc.name,
      facilityType,
      facilityTypeLabel: FACILITY_TYPE_LABELS[facilityType],
      governmentLevel: sc.government_level,
      state: sc.state,
      district: sc.district,
      blockOrMunicipality: geo?.blockOrMunicipality ?? null,
      areaType: geo?.areaType ?? "both",
      address: sc.address,
      openingHours: sc.timings,
      contactInfo: sc.helpline || "Unavailable — Check official portal",
      sourceName: geo?.sourceName || sc.service_type,
      sourceUrl: sc.official_url,
      verificationStatus: sc.verification_status,
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
      isNationalLocator: geo?.isNationalLocator ?? false,
    };
  });

  return [...mappedDb, ...ADDITIONAL_PUBLIC_FACILITIES];
}

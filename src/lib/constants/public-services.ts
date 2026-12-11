import type { PublicFacilityType } from "@/lib/constants/location-explorer";

export type ServiceCategorySlug =
  | "identity-certificates"
  | "education"
  | "healthcare"
  | "employment"
  | "agriculture"
  | "banking-financial"
  | "housing"
  | "transport"
  | "women-child"
  | "senior-citizens"
  | "disability"
  | "public-grievance"
  | "local-government";

export interface ServiceCategoryMeta {
  slug: ServiceCategorySlug;
  title: string;
  shortTitle: string;
  description: string;
}

export interface PublicServiceItem {
  id: string;
  slug: string;
  name: string;
  category: ServiceCategorySlug;
  responsibleDepartment: string;
  governmentLevel: "Central" | "State" | "Local";
  stateApplicability: string;
  description: string;
  whoCanUse: string;
  eligibility: string | null;
  documentsRequired: string[];
  serviceFees: string;
  processingTime: string;
  applicationProcedure: string[];
  officialPortalUrl: string | null;
  officialPortalLabel: string;
  officeLocation: string;
  contactInfo: string;
  relatedFacilityTypes: PublicFacilityType[];
  sourceAttribution: string;
  lastVerifiedDate: string;
}

export const SERVICE_CATEGORIES: ServiceCategoryMeta[] = [
  {
    slug: "identity-certificates",
    title: "Identity and Certificates",
    shortTitle: "Identity & Certificates",
    description:
      "Statutory identity documents, birth/death registration, income, domicile, caste certificates, and ration cards.",
  },
  {
    slug: "education",
    title: "Education Services",
    shortTitle: "Education",
    description:
      "Academic document verification (DigiLocker/NAD), school portals, university admissions, and board certificate services.",
  },
  {
    slug: "healthcare",
    title: "Healthcare Services",
    shortTitle: "Healthcare",
    description:
      "Public hospital OPD booking (ORS), ABHA health IDs, blood bank locators, and immunization record access.",
  },
  {
    slug: "employment",
    title: "Employment Services",
    shortTitle: "Employment",
    description:
      "National Career Service registration, state employment exchanges, e-Shram unorganized worker cards, and EPFO services.",
  },
  {
    slug: "agriculture",
    title: "Agriculture Services",
    shortTitle: "Agriculture",
    description:
      "Soil health cards, land record (RoR/Banglarbhumi) extracts, mandi price advisories, and Kisan helplines.",
  },
  {
    slug: "banking-financial",
    title: "Banking and Financial Inclusion",
    shortTitle: "Banking & Finance",
    description:
      "Jan Dhan basic bank accounts, Aadhaar-DBT seeding checks, India Post savings, and pension life certificates (Jeevan Pramaan).",
  },
  {
    slug: "housing",
    title: "Housing Services",
    shortTitle: "Housing",
    description:
      "Property registration, building plan approvals, municipal holding assessment, and RERA grievance/project checks.",
  },
  {
    slug: "transport",
    title: "Transport Services",
    shortTitle: "Transport",
    description:
      "Learner & driving licences (Sarathi), vehicle RC & fitness services (Vahan), and state transport passes.",
  },
  {
    slug: "women-child",
    title: "Women and Child Support",
    shortTitle: "Women & Child",
    description:
      "One Stop Centres (Sakhi), women & child protection helplines, Anganwadi nutrition tracking, and legal aid access.",
  },
  {
    slug: "senior-citizens",
    title: "Senior Citizen Services",
    shortTitle: "Senior Citizens",
    description:
      "Elderline assistance, digital life certificate (Jeevan Pramaan), senior citizen identity, and maintenance tribunal info.",
  },
  {
    slug: "disability",
    title: "Disability Services",
    shortTitle: "Disability",
    description:
      "UDID medical board scheduling, railway concession certificates, and accessible public building/legal aid services.",
  },
  {
    slug: "public-grievance",
    title: "Public Grievance Services",
    shortTitle: "Public Grievance",
    description:
      "CPGRAMS central grievance filing, Right to Information (RTI) online requests, and state citizen grievance portals.",
  },
  {
    slug: "local-government",
    title: "Local Government Services",
    shortTitle: "Local Government",
    description:
      "Gram Panchayat & Municipal trade licences, water connections, property tax, sanitation complaints, and BSK/CSC desks.",
  },
];

export const SERVICE_CATEGORY_MAP: Record<ServiceCategorySlug, ServiceCategoryMeta> =
  Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c.slug, c])) as Record<
    ServiceCategorySlug,
    ServiceCategoryMeta
  >;

export const PUBLIC_SERVICES: PublicServiceItem[] = [
  // 1. Identity & Certificates
  {
    id: "svc-aadhaar-update",
    slug: "aadhaar-enrolment-and-update",
    name: "Aadhaar Enrolment, Address & Demographic Update",
    category: "identity-certificates",
    responsibleDepartment: "Unique Identification Authority of India (UIDAI)",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Enrol for an Aadhaar number or update address, mobile number, photograph, or biometrics at an authorized Aadhaar Seva Kendra or online via myAadhaar.",
    whoCanUse: "Any resident of India (including newborns via Baal Aadhaar).",
    eligibility: "Resided in India for 182 days or more in the 12 months preceding enrolment (or resident citizen).",
    documentsRequired: [
      "Proof of Identity (PoI) — Passport, PAN, Voter ID, or Driving Licence",
      "Proof of Address (PoA) — Utility bill, Bank Passbook, Ration Card, or Rent Agreement",
      "Proof of Relationship / Birth Certificate (for child enrolment)",
    ],
    serviceFees:
      "New Aadhaar Enrolment & Mandatory Biometric Updates (age 5 & 15): Free · Demographic Update: ₹50 · Biometric Update: ₹100 (Official UIDAI fee schedule; verify current circular)",
    processingTime:
      "Usually up to 30 days (varies up to 90 days depending on verification quality checks per UIDAI)",
    applicationProcedure: [
      "Book an appointment at an authorized Aadhaar Seva Kendra / Bank / Post Office or log in to myaadhaar.uidai.gov.in for online address updates.",
      "Submit original supporting PoI/PoA documents for scanning and complete biometric authentication.",
      "Collect the acknowledgement slip containing the 14-digit Enrolment/Update Request Number (URN) and track status online.",
    ],
    officialPortalUrl: "https://myaadhaar.uidai.gov.in/",
    officialPortalLabel: "myAadhaar Official Portal",
    officeLocation: "Authorized Aadhaar Seva Kendra, designated Post Office, or Bank Aadhaar Centre",
    contactInfo: "Toll-Free: 1947 · help@uidai.gov.in",
    relatedFacilityTypes: ["service_centre", "govt_office"],
    sourceAttribution: "UIDAI Official Fee & Service Schedule",
    lastVerifiedDate: "2026-10-14",
  },
  {
    id: "svc-edistrict-certificates",
    slug: "birth-income-domicile-caste-certificates",
    name: "Income, Domicile, Caste & Birth/Death Certificates (e-District)",
    category: "identity-certificates",
    responsibleDepartment: "State Revenue, Municipal Affairs & e-District Portals (e.g., WB e-District)",
    governmentLevel: "State",
    stateApplicability: "All States (State-specific e-District portals; e.g., West Bengal e-District)",
    description:
      "Apply online or via local facilitation desks for digitally signed Income Certificates, Residential/Domicile Certificates, SC/ST/OBC Certificates, and Birth/Death Registration extracts.",
    whoCanUse: "Residents needing statutory proof for admissions, scholarships, employment, or legal transactions.",
    eligibility: "Must reside in the concerned state/sub-division and provide supporting residence/birth/lineage records.",
    documentsRequired: [
      "Identity & Address Proof (Voter ID, Ration Card, Utility Bill)",
      "Self-declaration & local Ward/Panchayat/BDO enquiry report (where required)",
      "Hospital discharge slip (for Birth) or medical/cremation certificate (for Death)",
    ],
    serviceFees:
      "Official online statutory certificate issuance is generally free or carries nominal state stamp/user charges; BSKs in West Bengal provide citizen assistance free of charge (confirm local CSC service charge if used)",
    processingTime:
      "Varies by State Public Services Guarantee / Right to Public Services timeline (typically 7–30 working days after field verification; verify on state portal)",
    applicationProcedure: [
      "Visit your state e-District portal (e.g., edistrict.wb.gov.in in West Bengal) or visit a Bangla Sahayata Kendra (BSK) / CSC.",
      "Select the required certificate service, fill applicant details, and upload scanned proofs.",
      "Track field verification by BDO/SDO/Municipal office and download the QR-verified PDF certificate once approved.",
    ],
    officialPortalUrl: "https://edistrict.wb.gov.in/",
    officialPortalLabel: "West Bengal e-District Portal",
    officeLocation: "BDO / SDO Office, Municipal Corporation Ward Office, or Bangla Sahayata Kendra (BSK) / CSC",
    contactInfo: "Check state e-District helpdesk or visit local BSK / District Collectorate",
    relatedFacilityTypes: ["service_centre", "govt_office"],
    sourceAttribution: "State e-District / BSK Citizen Charter",
    lastVerifiedDate: "2026-10-12",
  },
  {
    id: "svc-voter-id",
    slug: "voter-id-electoral-roll-services",
    name: "Voter ID Registration & Electoral Roll Correction (NVSP / Voters' Service)",
    category: "identity-certificates",
    responsibleDepartment: "Election Commission of India (ECI)",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Register as a new voter (Form 6), transfer constituency or correct EPIC details (Form 8), and download your digital e-EPIC Voter ID card.",
    whoCanUse: "Indian citizens aged 18 years or above (advance Form 6 applications accepted at 17+ for qualifying dates).",
    eligibility: "Citizen of India, ordinary resident of the constituency, aged 18+ on qualifying date.",
    documentsRequired: [
      "Passport-size photograph",
      "Proof of Date of Birth (Birth Certificate, Class 10 Marksheet, PAN, or Passport)",
      "Proof of Ordinary Residence (Utility bill, Bank Passbook, Passport, Land/Rent record)",
    ],
    serviceFees: "Free (No government fee for online registration or correction)",
    processingTime:
      "Not fixed uniformly — depends on Booth Level Officer (BLO) field verification and Electoral Registration Officer (ERO) schedule",
    applicationProcedure: [
      "Create an account on voters.eci.gov.in or the Voter Helpline mobile app.",
      "Submit Form 6 (New Voter) or Form 8 (Correction/Shifting) with photo and address/age proof.",
      "Complete BLO verification and download e-EPIC once your EPIC number is generated.",
    ],
    officialPortalUrl: "https://voters.eci.gov.in/",
    officialPortalLabel: "ECI Voters' Service Portal",
    officeLocation: "Electoral Registration Officer (ERO) / District Election Office / Booth Level Officer",
    contactInfo: "Toll-Free Voter Helpline: 1950",
    relatedFacilityTypes: ["govt_office", "service_centre"],
    sourceAttribution: "Election Commission of India",
    lastVerifiedDate: "2026-10-15",
  },

  // 2. Education Services
  {
    id: "svc-digilocker-abc",
    slug: "digilocker-academic-bank-of-credits",
    name: "DigiLocker Verified Marksheets & Academic Bank of Credits (ABC ID)",
    category: "education",
    responsibleDepartment: "Ministry of Electronics & IT (NeGD) & Ministry of Education",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Access digitally authentic CBSE, ICSE, State Board marksheets, university degree certificates, and generate your mandatory Academic Bank of Credits (ABC) ID for college admissions.",
    whoCanUse: "School students, college/university applicants, and graduates.",
    eligibility: "Enrolled or alumni of boards/universities integrated with DigiLocker / NAD.",
    documentsRequired: [
      "Mobile number / Aadhaar for DigiLocker account authentication",
      "Board Roll Number, Year of Passing, or University Registration Number",
    ],
    serviceFees: "Free",
    processingTime: "Instant digital fetch when board/university records are digitized and linked",
    applicationProcedure: [
      "Sign in at digilocker.gov.in or the DigiLocker mobile app.",
      "Search for your State/Central Education Board or University under 'Education & Learning'.",
      "Enter roll number and passing year to pull legally valid digital certificates or generate an ABC ID.",
    ],
    officialPortalUrl: "https://www.digilocker.gov.in/",
    officialPortalLabel: "DigiLocker Official Portal",
    officeLocation: "Online portal (or school/university Academic Nodal Desk for record discrepancies)",
    contactInfo: "support@digitallocker.gov.in (via DigiLocker Helpdesk)",
    relatedFacilityTypes: ["school", "service_centre"],
    sourceAttribution: "National e-Governance Division (NeGD)",
    lastVerifiedDate: "2026-10-14",
  },
  {
    id: "svc-banglar-shiksha",
    slug: "government-school-admission-and-transfer-directory",
    name: "Government School Directory, Transfer Certificate & Enrolment Support",
    category: "education",
    responsibleDepartment: "Department of School Education (Central UDISE+ / State Portals e.g., Banglar Shiksha)",
    governmentLevel: "State",
    stateApplicability: "All India (UDISE+) · Deep coverage for West Bengal (Banglar Shiksha)",
    description:
      "Locate recognized government and government-aided schools, verify UDISE school codes, manage student transfer requests, and check textbook/uniform entitlements.",
    whoCanUse: "Parents, guardians, and school students from Pre-Primary to Class XII.",
    eligibility: "Age-appropriate school admission norms under the Right to Education (RTE) Act.",
    documentsRequired: [
      "Child's Birth Certificate (or parent declaration where unavailable per RTE norms)",
      "Previous School Transfer Certificate (TC) for Class II onwards",
      "Passport-size photo and Residence proof",
    ],
    serviceFees: "Free admission & tuition in Government schools under RTE norms (Class I–VIII)",
    processingTime: "Admission windows follow state academic calendar (typically December–April)",
    applicationProcedure: [
      "Locate nearby government schools using the UDISE+ directory or state portal (e.g., banglarshiksha.wb.gov.in).",
      "Contact the Head of Institution during admission/transfer windows with student documents.",
      "Ensure student ID generation on the state school portal for scholarship/benefit tracking.",
    ],
    officialPortalUrl: "https://udiseplus.gov.in/",
    officialPortalLabel: "UDISE+ School Locator",
    officeLocation: "District Inspector of Schools (DI) Office or Local Government School",
    contactInfo: "Verify directly with local Government School or District Education Officer",
    relatedFacilityTypes: ["school"],
    sourceAttribution: "Ministry of Education UDISE+ & Dept. of School Education, WB",
    lastVerifiedDate: "2026-10-10",
  },

  // 3. Healthcare Services
  {
    id: "svc-ors-opd",
    slug: "online-opd-appointment-ors-patient-portal",
    name: "Government Hospital Online OPD Appointment (ORS Patient Portal)",
    category: "healthcare",
    responsibleDepartment: "Ministry of Health & Family Welfare / NIC",
    governmentLevel: "Central",
    stateApplicability: "All India (Participating Central & State Govt Hospitals including AIIMS & State Medical Colleges)",
    description:
      "Book Outpatient Department (OPD) appointments, check blood availability, and view lab reports at participating Central and State government hospitals without standing in early-morning queues.",
    whoCanUse: "Any patient seeking specialist or general OPD consultation at participating public hospitals.",
    eligibility: "Open to all citizens (ABHA ID optional or linked during booking).",
    documentsRequired: [
      "Mobile number for OTP booking confirmation",
      "ABHA Number / Identity ID & previous medical prescriptions (at hospital counter)",
    ],
    serviceFees: "Online appointment booking is free; hospital OPD slip charges follow respective govt hospital tariffs (often free or ₹10 nominal)",
    processingTime: "Instant appointment slot confirmation subject to daily hospital quota",
    applicationProcedure: [
      "Visit ors.gov.in and select 'Book Appointment'.",
      "Choose your State, Hospital (e.g., AIIMS or participating State Medical College), Department, and available date.",
      "Carry the SMS/appointment slip to the hospital OPD registration counter on the scheduled day.",
    ],
    officialPortalUrl: "https://ors.gov.in/",
    officialPortalLabel: "ORS Patient Portal",
    officeLocation: "OPD Registration Counter of participating Government Hospitals & Medical Colleges",
    contactInfo: "National Health Helpline (State-wise): 104 · Hospital helpdesks listed on ORS",
    relatedFacilityTypes: ["hospital"],
    sourceAttribution: "Ministry of Health & Family Welfare / NIC e-Hospital",
    lastVerifiedDate: "2026-10-14",
  },
  {
    id: "svc-abha-health-id",
    slug: "abha-ayushman-bharat-health-account",
    name: "Ayushman Bharat Health Account (ABHA) Digital Health ID",
    category: "healthcare",
    responsibleDepartment: "National Health Authority (NHA)",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Create a 14-digit ABHA number to link and share digital prescriptions, diagnostic lab reports, and hospital discharge summaries across verified doctors and public hospitals.",
    whoCanUse: "Any resident seeking unified digital health records across India.",
    eligibility: "Voluntary for all residents.",
    documentsRequired: [
      "Aadhaar or Driving Licence + Active mobile number",
    ],
    serviceFees: "Free",
    processingTime: "Instant online generation",
    applicationProcedure: [
      "Visit abha.abdm.gov.in and choose 'Create ABHA Number'.",
      "Authenticate via Aadhaar or Driving Licence OTP.",
      "Download your ABHA card and use it at participating hospital counters via Scan & Share.",
    ],
    officialPortalUrl: "https://abha.abdm.gov.in/",
    officialPortalLabel: "ABHA Official Portal",
    officeLocation: "Online portal or Scan & Share Registration Desk at participating Government Hospitals",
    contactInfo: "ABDM Toll-Free Helpline: 1800-11-4477 / 14477",
    relatedFacilityTypes: ["hospital", "service_centre"],
    sourceAttribution: "National Health Authority (ABDM)",
    lastVerifiedDate: "2026-10-13",
  },

  // 4. Employment Services
  {
    id: "svc-ncs-employment",
    slug: "national-career-service-and-employment-exchange",
    name: "Job Seeker Registration & Employment Exchange Services (NCS / Employment Bank)",
    category: "employment",
    responsibleDepartment: "Ministry of Labour & Employment / State Directorate of Employment",
    governmentLevel: "Central",
    stateApplicability: "All India (NCS) & State Exchanges (e.g., WB Employment Bank)",
    description:
      "Register as a job seeker, get an official Employment Exchange / NCS Registration Card, attend government job fairs, and access free career counselling and skill training links.",
    whoCanUse: "Unemployed youth, graduates, ITI/diploma holders, and skilled workers seeking employment.",
    eligibility: "Working-age Indian residents (typically age 15+ or 18+ depending on job role).",
    documentsRequired: [
      "Identity & Address proof",
      "Educational qualification certificates & ITI/Diploma/Experience proofs",
      "Caste / Disability certificate (if claiming reserved vacancy notifications)",
    ],
    serviceFees: "Free",
    processingTime: "Instant online registration; physical exchange validation varies by district",
    applicationProcedure: [
      "Register as a Jobseeker on ncs.gov.in (and on your state exchange such as employmentbankwb.gov.in if in West Bengal).",
      "Complete profile education, skill tags, and preferred district.",
      "Download registration card or visit your nearest Model Career Centre / District Employment Exchange for validation.",
    ],
    officialPortalUrl: "https://www.ncs.gov.in/",
    officialPortalLabel: "National Career Service Portal",
    officeLocation: "District Employment Exchange or NCS Model Career Centre",
    contactInfo: "NCS Toll-Free Helpline: 1514 (Tue–Sun, verify active hours)",
    relatedFacilityTypes: ["employment_centre"],
    sourceAttribution: "Ministry of Labour & Employment",
    lastVerifiedDate: "2026-10-11",
  },
  {
    id: "svc-eshram-epfo",
    slug: "eshram-unorganized-worker-uan-card",
    name: "e-Shram Unorganized Worker Registration & Universal Account (UAN)",
    category: "employment",
    responsibleDepartment: "Ministry of Labour & Employment, Govt. of India",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "National database registration providing a 12-digit Universal Account Number (UAN) card for unorganized, gig, migrant, construction, and domestic workers to connect with social security & ration/pension portability.",
    whoCanUse: "Unorganized sector workers (street vendors, agricultural workers, gig workers, construction/domestic workers).",
    eligibility: "Age 16–59 years, not a member of EPFO/ESIC or an income tax payer.",
    documentsRequired: [
      "Aadhaar number linked with active mobile (or biometric at CSC)",
      "Active bank account IFSC & account number",
    ],
    serviceFees: "Free (via self-portal or first-time CSC registration)",
    processingTime: "Instant e-Shram UAN card download",
    applicationProcedure: [
      "Visit register.eshram.gov.in or a nearby Common Service Centre (CSC).",
      "Verify Aadhaar OTP, enter occupation (NCO code), skills, and bank details.",
      "Download your e-Shram UAN Card immediately.",
    ],
    officialPortalUrl: "https://eshram.gov.in/",
    officialPortalLabel: "e-Shram Official Portal",
    officeLocation: "Common Service Centre (CSC) / State Labour Facilitation Desk",
    contactInfo: "e-Shram National Helpline: 14434",
    relatedFacilityTypes: ["service_centre", "employment_centre"],
    sourceAttribution: "Ministry of Labour & Employment",
    lastVerifiedDate: "2026-10-11",
  },

  // 5. Agriculture Services
  {
    id: "svc-land-records-banglarbhumi",
    slug: "land-records-ror-parcha-and-mutation",
    name: "Digital Land Records (RoR / Khatian / Parcha) & Mutation Status",
    category: "agriculture",
    responsibleDepartment: "State Land & Land Reforms / Revenue Departments (e.g., Banglarbhumi in WB)",
    governmentLevel: "State",
    stateApplicability: "State-specific portals (e.g., West Bengal Banglarbhumi, Bihar Bhumi, MahaBhulekh)",
    description:
      "Check Plot & Khatian information, download certified Record of Rights (RoR / Parcha), apply for land mutation/conversion, and verify agricultural land records needed for PM-KISAN or Krishak Bandhu.",
    whoCanUse: "Landowners, farmers, sharecroppers (Bargadars), and property buyers.",
    eligibility: "Recorded landholder or legal applicant with deed/khatian details.",
    documentsRequired: [
      "Registered Sale Deed / Previous Khatian & Plot Number",
      "Applicant ID & fee receipt (for certified RoR / mutation application)",
    ],
    serviceFees:
      "Viewing basic plot info online is free; certified RoR copy & mutation processing fees follow state revenue gazette rates (confirm on state portal)",
    processingTime: "Online uncertified view is instant; certified RoR/mutation timeline varies by BL&LRO/Tehsil verification",
    applicationProcedure: [
      "Visit your state land portal (e.g., banglarbhumi.gov.in in West Bengal) or visit a BSK/CSC.",
      "Select 'Citizen Services' -> 'ROR Request' or 'Online Application' -> 'Mutation'.",
      "Enter District, Block, Mouza, Khatian/Plot number, and submit required fee if applying for certified copy.",
    ],
    officialPortalUrl: "https://banglarbhumi.gov.in/",
    officialPortalLabel: "Banglarbhumi (WB Land Reforms)",
    officeLocation: "Block Land & Land Reforms Office (BL&LRO) / Tehsildar Office / BSK",
    contactInfo: "Contact local BL&LRO or check state Revenue portal grievance desk",
    relatedFacilityTypes: ["govt_office", "other", "service_centre"],
    sourceAttribution: "Dept. of Land & Land Reforms, Govt. of West Bengal / State Revenue Portals",
    lastVerifiedDate: "2026-10-12",
  },
  {
    id: "svc-kisan-call-soil",
    slug: "kisan-call-centre-and-soil-health-card",
    name: "Kisan Call Centre Advisory & Soil Health Card Services",
    category: "agriculture",
    responsibleDepartment: "Ministry of Agriculture & Farmers Welfare / State Krishi Offices",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Get free local-language agronomy, pest-control, and weather crop advice via phone, plus soil nutrient testing and Soil Health Card reports through local Krishi Vigyan Kendras / Block Agriculture Offices.",
    whoCanUse: "Farmers, livestock keepers, and horticultural growers across India.",
    eligibility: "Open to all farmers (no land size floor for advisory).",
    documentsRequired: [
      "Soil sample & basic farmer/plot details (for Soil Health Card testing)",
    ],
    serviceFees: "Kisan Call Centre advice is free; soil testing is free or subsidized under Soil Health Card mission",
    processingTime: "KCC phone advisory is immediate; soil lab report typically takes 2–4 weeks",
    applicationProcedure: [
      "Dial 1800-180-1551 between 6:00 AM and 10:00 PM in your local language for instant expert advice.",
      "For Soil Health Card, submit a soil sample via your Block Agriculture Office or Krishi Vigyan Kendra.",
      "Track or print your Soil Health Card on soilhealth.dac.gov.in.",
    ],
    officialPortalUrl: "https://soilhealth.dac.gov.in/",
    officialPortalLabel: "Soil Health Card Portal",
    officeLocation: "District Krishi Bhawan / Block Agriculture Office / Krishi Vigyan Kendra (KVK)",
    contactInfo: "Kisan Call Centre Toll-Free: 1800-180-1551",
    relatedFacilityTypes: ["other", "govt_office"],
    sourceAttribution: "Ministry of Agriculture & Farmers Welfare",
    lastVerifiedDate: "2026-10-12",
  },

  // 6. Banking and Financial Inclusion
  {
    id: "svc-pmjdy-dbt",
    slug: "jan-dhan-basic-account-and-dbt-seeding",
    name: "Basic Savings Bank Account (PMJDY) & Aadhaar DBT Seeding Check",
    category: "banking-financial",
    responsibleDepartment: "Department of Financial Services (DFS) / NPCI / Public Sector Banks",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Open a zero-balance Basic Savings Bank Deposit Account (BSBDA) under PM Jan Dhan Yojana with RuPay debit card, and verify NPCI Aadhaar-bank mapping required to receive government DBT scholarships/pensions.",
    whoCanUse: "Unbanked citizens, students opening single-holder scholarship accounts, and welfare beneficiaries.",
    eligibility: "Indian resident aged 10+ (minor accounts with guardian) without an existing BSBDA.",
    documentsRequired: [
      "Officially Valid Document (OVD) — Aadhaar, Voter ID, Passport, or Driving Licence",
      "Passport-size photographs & NPCI Aadhaar Seeding Consent Form (at bank branch)",
    ],
    serviceFees: "Zero balance requirement; no account opening fee",
    processingTime: "Account opening usually 1–7 working days; NPCI DBT mapper sync within 2–5 working days",
    applicationProcedure: [
      "Visit any Public/Regional Rural Bank branch or Bank Mitra (BC Sakhi) with KYC documents.",
      "Submit the account opening + NPCI Aadhaar Seeding consent form.",
      "Verify DBT seeding status under 'Bank Seeding Status' on myaadhaar.uidai.gov.in or npci.org.in.",
    ],
    officialPortalUrl: "https://pmjdy.gov.in/",
    officialPortalLabel: "PMJDY Official Portal",
    officeLocation: "Nearest Scheduled Commercial Bank / Gramin Bank Branch / India Post Payments Bank",
    contactInfo: "PMJDY National Toll-Free: 1800-11-0001 / 1800-180-1111",
    relatedFacilityTypes: ["service_centre", "other"],
    sourceAttribution: "Dept. of Financial Services, Ministry of Finance",
    lastVerifiedDate: "2026-10-10",
  },
  {
    id: "svc-ippb-post-office",
    slug: "india-post-savings-and-doorstep-banking",
    name: "India Post Savings, Sukanya Samriddhi & Doorstep Banking Services",
    category: "banking-financial",
    responsibleDepartment: "Department of Posts (India Post & IPPB), Govt. of India",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Open sovereign-backed Post Office Savings, Senior Citizen Savings Scheme (SCSS), or Sukanya Samriddhi accounts, plus doorstep Aadhaar-enabled cash withdrawal (AePS) in rural and urban areas.",
    whoCanUse: "All residents, parents of girl children (under 10 for SSY), senior citizens, and rural households.",
    eligibility: "Varies by small savings product (e.g., SCSS for age 60+; Sukanya Samriddhi for girl child under 10).",
    documentsRequired: [
      "KYC Identity & Address Proof",
      "Birth Certificate of girl child (for Sukanya Samriddhi Account)",
    ],
    serviceFees: "No account opening fee; minimum initial deposit varies by savings scheme (check Post Office tariff)",
    processingTime: "Same-day to 3 working days at branch/IPPB access point",
    applicationProcedure: [
      "Visit your nearest Post Office or request an India Post Payments Bank (IPPB) Gramin Dak Sevak visit.",
      "Submit KYC and small-savings account form.",
      "Track balances via India Post Internet Banking / IPPB app.",
    ],
    officialPortalUrl: "https://www.indiapost.gov.in/",
    officialPortalLabel: "India Post Official Portal",
    officeLocation: "Nearest Head Post Office / Sub Post Office / Branch Post Office",
    contactInfo: "India Post Toll-Free: 1800-266-6868 · IPPB Helpline: 155299",
    relatedFacilityTypes: ["other", "service_centre"],
    sourceAttribution: "Department of Posts, Ministry of Communications",
    lastVerifiedDate: "2026-10-10",
  },

  // 7. Housing Services
  {
    id: "svc-property-registration",
    slug: "property-deed-registration-and-stamp-duty",
    name: "Property Deed Registration, e-Stamp Duty & Encumbrance Verification",
    category: "housing",
    responsibleDepartment: "State Registration & Stamp Revenue Directorate (e.g., WB Registration / IGR)",
    governmentLevel: "State",
    stateApplicability: "State-specific IGR portals (e.g., wbregistration.gov.in)",
    description:
      "Calculate official market value and stamp duty, book Sub-Registrar appointments, and search historical property encumbrance / deed indices.",
    whoCanUse: "Homebuyers, sellers, tenants executing registered leases, and legal heirs.",
    eligibility: "Parties executing property transfer, gift, mortgage, or lease instruments.",
    documentsRequired: [
      "Draft Sale/Gift/Lease Deed & Chain Deeds",
      "PAN & Identity proof of Executant, Claimant & Witnesses",
      "e-Challan / e-Stamp Payment Receipt",
    ],
    serviceFees:
      "Statutory Stamp Duty & Registration Fee percentage depends on state circle rates and property value (verify via official e-Assessment calculator)",
    processingTime: "Deed presentation completed on appointment day; certified copy timeline varies by state",
    applicationProcedure: [
      "Access your state Registration/IGR portal (e.g., wbregistration.gov.in) to calculate market value and stamp duty.",
      "Pay stamp duty/registration fees online via official GRIPS / treasury portal.",
      "Book a slot and appear before the Additional/District Sub-Registrar (ADSR) for biometric execution.",
    ],
    officialPortalUrl: "https://wbregistration.gov.in/",
    officialPortalLabel: "WB e-Registration (IGR) Portal",
    officeLocation: "District Sub-Registrar (DSR) / Additional District Sub-Registrar (ADSR) Office",
    contactInfo: "Check state IGR helpdesk on the official portal",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Directorate of Registration & Stamp Revenue",
    lastVerifiedDate: "2026-10-08",
  },
  {
    id: "svc-rera-housing",
    slug: "state-rera-project-verification-and-complaint",
    name: "Real Estate Project Verification & Homebuyer Complaint (RERA)",
    category: "housing",
    responsibleDepartment: "State Real Estate Regulatory Authority (e.g., WBRERA / MahaRERA)",
    governmentLevel: "State",
    stateApplicability: "All States & UTs (via State RERA Portals)",
    description:
      "Verify whether a residential building project or real estate agent is legally registered, inspect sanctioned building plans, and file homebuyer delay/defect complaints.",
    whoCanUse: "Prospective homebuyers, allottees, resident welfare associations, and promoters.",
    eligibility: "Open to any buyer or citizen checking a covered real estate project.",
    documentsRequired: [
      "Agreement for Sale / Allotment Letter & Payment Receipts (if filing a buyer complaint)",
    ],
    serviceFees: "Searching registered projects is free; RERA formal complaint filing fee varies by state (e.g., ₹1,000 in many states — confirm on state RERA portal)",
    processingTime: "Project lookup is instant; complaint adjudication timeline depends on Authority hearing schedule",
    applicationProcedure: [
      "Visit your State RERA website (e.g., rera.wb.gov.in in West Bengal) and search by project name or promoter.",
      "Review quarterly construction updates and sanctioned plans before purchasing.",
      "For disputes, submit Form M / Form N online with allotment documents.",
    ],
    officialPortalUrl: "https://rera.wb.gov.in/",
    officialPortalLabel: "West Bengal RERA Portal",
    officeLocation: "State RERA Authority Office / Online Adjudication Portal",
    contactInfo: "Refer to respective State RERA portal contact section",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Real Estate (Regulation & Development) Act State Portals",
    lastVerifiedDate: "2026-10-07",
  },

  // 8. Transport Services
  {
    id: "svc-sarathi-driving-licence",
    slug: "sarathi-learner-and-driving-licence",
    name: "Learner Licence, Driving Licence & Renewal (Sarathi Parivahan)",
    category: "transport",
    responsibleDepartment: "Ministry of Road Transport & Highways (MoRTH) & State RTOs",
    governmentLevel: "Central",
    stateApplicability: "All India (State RTO portals integrated on Parivahan)",
    description:
      "Apply online for a Learner's Licence (LL), Permanent Driving Licence (DL), DL renewal, address change, or International Driving Permit through your local Regional Transport Office (RTO).",
    whoCanUse: "Residents aged 18+ (or 16+ for gearless 50cc motorcycles with parental consent).",
    eligibility: "Minimum age 18 for standard LMV/MCWG; Medical Certificate (Form 1A) required for applicants aged 40+ or commercial vehicles.",
    documentsRequired: [
      "Age Proof & Address Proof (Passport, Birth Certificate, Aadhaar, Voter ID)",
      "Passport-size photo & signature scan",
      "Form 1 / Form 1A Medical Certificate (if age 40+ or transport category)",
    ],
    serviceFees:
      "Central Motor Vehicles Rules statutory fee schedule (e.g., LL test/issue ₹150–₹200, DL test/smart card ₹500–₹700 + state smart-card/user charges; confirm exact fee on Parivahan checkout)",
    processingTime:
      "Learner Licence issued same day after passing online/RTO test; Permanent DL eligible 30 days after LL issuance and dispatched within 7–30 days post driving test",
    applicationProcedure: [
      "Visit sarathi.parivahan.gov.in and select your State and nearest RTO.",
      "Fill Form 2, upload documents, pay statutory fee online, and take the Learner Licence test (online/RTO).",
      "After holding LL for at least 30 days, book a driving skill test slot at the RTO track.",
    ],
    officialPortalUrl: "https://sarathi.parivahan.gov.in/",
    officialPortalLabel: "Sarathi Parivahan Portal",
    officeLocation: "Regional Transport Office (RTO) / Motor Vehicles Department (MVD) Office",
    contactInfo: "Parivahan Helpdesk: 0120-4925505 (Mon–Sat; check portal for updated timings)",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Ministry of Road Transport & Highways (Parivahan Sewa)",
    lastVerifiedDate: "2026-10-14",
  },
  {
    id: "svc-vahan-rc",
    slug: "vahan-vehicle-registration-rc-transfer",
    name: "Vehicle Registration (RC), Ownership Transfer & Fitness Status (Vahan)",
    category: "transport",
    responsibleDepartment: "Ministry of Road Transport & Highways (MoRTH) & State Transport Depts",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Verify vehicle RC & insurance/PUC validity, apply for ownership transfer (Form 29/30), hypothecation termination, NOC, or duplicate RC.",
    whoCanUse: "Vehicle owners, buyers, and commercial fleet operators.",
    eligibility: "Valid vehicle registration with updated PUCC and insurance.",
    documentsRequired: [
      "Original Registration Certificate (RC) & Valid Insurance / PUCC",
      "Form 29 & Form 30 (Ownership transfer) or Bank NOC & Form 35 (Hypothecation cancellation)",
    ],
    serviceFees: "Statutory CMVR + State Road Tax fees vary by vehicle class and state",
    processingTime: "Typically 7–21 working days after RTO document verification",
    applicationProcedure: [
      "Visit vahan.parivahan.gov.in and choose your State & RTO.",
      "Select the vehicle service, authenticate via OTP, upload forms, and pay fees.",
      "Submit original RC/forms at the RTO counter if physical endorsement is required.",
    ],
    officialPortalUrl: "https://vahan.parivahan.gov.in/",
    officialPortalLabel: "Vahan Citizen Services",
    officeLocation: "Local Regional Transport Office (RTO) / ARTO",
    contactInfo: "Parivahan Helpdesk: 0120-4925505",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Ministry of Road Transport & Highways (Parivahan Sewa)",
    lastVerifiedDate: "2026-10-14",
  },

  // 9. Women and Child Support
  {
    id: "svc-women-helpline-osc",
    slug: "women-helpline-181-and-one-stop-centre",
    name: "Women Helpline (181) & Sakhi One Stop Centre (OSC) Support",
    category: "women-child",
    responsibleDepartment: "Ministry of Women & Child Development / State WCD Departments",
    governmentLevel: "Central",
    stateApplicability: "All India (District One Stop Centres)",
    description:
      "24x7 emergency and non-emergency support for women facing violence or distress, connecting callers to medical aid, police assistance, temporary shelter, psycho-social counselling, and free legal aid.",
    whoCanUse: "Any woman or girl seeking protection, legal guidance, shelter, or emergency help.",
    eligibility: "Open to all women and girls regardless of age, class, or marital status.",
    documentsRequired: [
      "No documents required for emergency access or helpline support",
    ],
    serviceFees: "Free",
    processingTime: "Immediate 24x7 telephone response and emergency dispatch",
    applicationProcedure: [
      "Dial 181 (Women Helpline) or 112 (Emergency Response) from any mobile or landline.",
      "Alternatively visit the district Sakhi One Stop Centre (usually located near the District Hospital or Collectorate).",
      "For online cyber or workplace harassment complaints, use shebox.wcd.gov.in or ncw.nic.in.",
    ],
    officialPortalUrl: "https://wcd.gov.in/",
    officialPortalLabel: "Ministry of WCD Portal",
    officeLocation: "District Sakhi One Stop Centre / District Social Welfare Office / Police Women Helpdesk",
    contactInfo: "24x7 Women Helpline: 181 · Emergency: 112 · NCW Helpline: 7827170170",
    relatedFacilityTypes: ["govt_office", "hospital"],
    sourceAttribution: "Ministry of Women & Child Development",
    lastVerifiedDate: "2026-10-15",
  },
  {
    id: "svc-childline-1098",
    slug: "childline-1098-and-child-welfare-committee",
    name: "CHILDLINE 1098 Emergency Protection & Child Welfare Support",
    category: "women-child",
    responsibleDepartment: "Ministry of Women & Child Development (Mission Vatsalya) & State DCPU",
    governmentLevel: "Central",
    stateApplicability: "All India (Integrated with 112)",
    description:
      "24x7 national child protection helpline for missing children, child labour rescue, medical emergencies, orphan care, and Child Welfare Committee (CWC) legal protection.",
    whoCanUse: "Children in distress, parents, teachers, or concerned citizens reporting child vulnerability.",
    eligibility: "Children aged 0–18 years needing care and protection.",
    documentsRequired: [
      "No documents required to report or seek emergency protection",
    ],
    serviceFees: "Free",
    processingTime: "Immediate 24x7 emergency dispatch and CWC follow-up",
    applicationProcedure: [
      "Dial 1098 (or 112) anytime to report a child in distress or missing child.",
      "District Child Protection Unit (DCPU) & Child Welfare Committee (CWC) coordinate rescue, shelter, and family/institutional care.",
    ],
    officialPortalUrl: "https://missionvatsalya.wcd.gov.in/",
    officialPortalLabel: "Mission Vatsalya Portal",
    officeLocation: "District Child Protection Unit (DCPU) / Child Welfare Committee (CWC) Office",
    contactInfo: "24x7 Child Helpline: 1098 · Emergency: 112",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Mission Vatsalya, Ministry of Women & Child Development",
    lastVerifiedDate: "2026-10-14",
  },

  // 10. Senior Citizen Services
  {
    id: "svc-elderline-14567",
    slug: "elderline-14567-national-senior-helpline",
    name: "Elderline (14567) — National Helpline & Legal/Care Support for Senior Citizens",
    category: "senior-citizens",
    responsibleDepartment: "Ministry of Social Justice & Empowerment & State Social Welfare Depts",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Dedicated toll-free helpline offering pension guidance, legal information on the Maintenance and Welfare of Parents and Senior Citizens Act, elder abuse intervention, and emotional support.",
    whoCanUse: "Senior citizens aged 60+ and their caregivers or family members.",
    eligibility: "Open to all senior citizens aged 60+.",
    documentsRequired: [
      "No mandatory documents for phone consultation; ID/pension PPO helpful if resolving pension queries",
    ],
    serviceFees: "Free",
    processingTime: "Immediate telephone guidance; field intervention varies by district",
    applicationProcedure: [
      "Dial toll-free 14567 (typically 8:00 AM – 8:00 PM daily; verify state hours).",
      "Speak with a state Elderline response officer regarding pension, shelter, health, or maintenance tribunal filing.",
    ],
    officialPortalUrl: "https://socialjustice.gov.in/",
    officialPortalLabel: "Ministry of Social Justice Portal",
    officeLocation: "Sub-Divisional Magistrate (Maintenance Tribunal) / District Social Welfare Office",
    contactInfo: "National Senior Citizen Helpline (Elderline): 14567",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Department of Social Justice & Empowerment",
    lastVerifiedDate: "2026-10-12",
  },
  {
    id: "svc-jeevan-pramaan",
    slug: "jeevan-pramaan-digital-life-certificate",
    name: "Jeevan Pramaan — Digital Life Certificate for Pensioners",
    category: "senior-citizens",
    responsibleDepartment: "Ministry of Electronics & IT / Department of Pension & Pensioners' Welfare",
    governmentLevel: "Central",
    stateApplicability: "All India",
    description:
      "Generate a biometric or face-authenticated Digital Life Certificate (DLC) from home, a CSC, bank branch, or Post Office so senior pensioners do not need to visit their pension disbursing office physically.",
    whoCanUse: "Central, State, Defence, Railway, EPFO, and PSU pensioners.",
    eligibility: "Existing government/EPFO pensioners with Aadhaar-linked Pension Payment Order (PPO).",
    documentsRequired: [
      "Pension Payment Order (PPO) number & Bank Account number",
      "Aadhaar number & registered mobile number",
    ],
    serviceFees: "Free via Jeevan Pramaan / FaceRD mobile app; nominal CSC/Post Office doorstep charge if availed",
    processingTime: "Instant digital certificate generation and electronic dispatch to pension agency",
    applicationProcedure: [
      "Install AadhaarFaceRD and Jeevan Pramaan mobile apps or visit a nearby Bank/Post Office/CSC/BSK.",
      "Enter PPO number, bank details, and complete face/fingerprint authentication.",
      "Receive Pramaan ID via SMS and download certificate from jeevanpramaan.gov.in.",
    ],
    officialPortalUrl: "https://jeevanpramaan.gov.in/",
    officialPortalLabel: "Jeevan Pramaan Portal",
    officeLocation: "Bank Branch, Post Office (IPPB Doorstep), Common Service Centre (CSC), or BSK",
    contactInfo: "Online helpdesk via jeevanpramaan.gov.in",
    relatedFacilityTypes: ["service_centre", "other"],
    sourceAttribution: "Dept. of Pension & Pensioners' Welfare / NIC",
    lastVerifiedDate: "2026-10-12",
  },

  // 11. Disability Services
  {
    id: "svc-udid-medical-board",
    slug: "udid-card-medical-board-assessment",
    name: "UDID Disability Certificate & District Medical Board Scheduling",
    category: "disability",
    responsibleDepartment: "DEPwD, Ministry of Social Justice & Empowerment / State Health Dept",
    governmentLevel: "Central",
    stateApplicability: "All India (District Hospitals)",
    description:
      "Apply for medical disability assessment or digitize an existing disability certificate into a single pan-India Unique Disability ID (UDID) card accepted for pensions, scholarships, and concessions.",
    whoCanUse: "Persons with any of the 21 specified disabilities under the RPwD Act 2016.",
    eligibility: "Resident of India undergoing District Medical Board assessment (40%+ for benchmark benefits).",
    documentsRequired: [
      "Passport-size photo & Identity/Address Proof",
      "Medical records or existing disability certificate (if renewing)",
    ],
    serviceFees: "Free",
    processingTime: "Typically 30–60 days depending on District Medical Board assessment dates",
    applicationProcedure: [
      "Submit application at swavlambancard.gov.in selecting your state and nearest District Hospital.",
      "Attend the notified Medical Board evaluation date with medical records.",
      "Download e-UDID once digitally signed by the Chief Medical Officer (CMO).",
    ],
    officialPortalUrl: "https://www.swavlambancard.gov.in/",
    officialPortalLabel: "Swavlamban UDID Portal",
    officeLocation: "District Hospital Medical Board / District Social Welfare Office",
    contactInfo: "Check CMO / District Hospital desk or Swavlamban portal helpdesk",
    relatedFacilityTypes: ["hospital", "govt_office"],
    sourceAttribution: "DEPwD, Govt. of India",
    lastVerifiedDate: "2026-10-09",
  },
  {
    id: "svc-divyangjan-rail-concession",
    slug: "indian-railways-divyangjan-concession-card",
    name: "Indian Railways Divyangjan Photo Identity Card (Ticket Concession)",
    category: "disability",
    responsibleDepartment: "Ministry of Railways (Indian Railways)",
    governmentLevel: "Central",
    stateApplicability: "All India (Divisional Railway Offices)",
    description:
      "Apply online or at Divisional Railway Manager (DRM) commercial offices for a smart Divyangjan Photo ID Card enabling subsidized online IRCTC and counter railway ticket concessions.",
    whoCanUse: "Eligible Divyangjan travellers (orthopaedically handicapped/paraplegic, visually impaired, hearing & speech impaired, intellectually disabled) with valid Railway Concession Certificate.",
    eligibility: "Valid Railway Concession Certificate signed by a Government Medical Officer + UDID/Disability Certificate.",
    documentsRequired: [
      "Railway Prescribed Concession Certificate (signed & stamped by Govt Doctor)",
      "UDID Card / Disability Certificate & Identity/Address Proof",
      "Passport-size photograph",
    ],
    serviceFees: "Free",
    processingTime: "Typically 15–30 working days after DRM Commercial office verification",
    applicationProcedure: [
      "Obtain the prescribed Railway Concession Certificate from a Government Hospital doctor.",
      "Apply via the Indian Railways Divyangjan Card portal (divyangjanid.indianrail.gov.in) or nearest DRM Commercial Office.",
      "Use the issued ID number for discounted IRCTC bookings.",
    ],
    officialPortalUrl: "https://divyangjanid.indianrail.gov.in/",
    officialPortalLabel: "Divyangjan Railway Card Portal",
    officeLocation: "Divisional Railway Manager (DRM) Commercial Office / Major Railway Reservation Office",
    contactInfo: "Indian Railways Helpline: 139",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "Ministry of Railways, Govt. of India",
    lastVerifiedDate: "2026-10-08",
  },

  // 12. Public Grievance Services
  {
    id: "svc-cpgrams",
    slug: "cpgrams-central-public-grievance-portal",
    name: "CPGRAMS — Central Public Grievance Redress & Monitoring System",
    category: "public-grievance",
    responsibleDepartment: "Department of Administrative Reforms & Public Grievances (DARPG)",
    governmentLevel: "Central",
    stateApplicability: "All India (Central Ministries & State Integrations)",
    description:
      "File formal complaints against Central or State government service delays, pension bottlenecks, banking/post/railway issues, and track official officer action with an appeal mechanism.",
    whoCanUse: "Any citizen facing unresolved government department service delays or administrative issues.",
    eligibility: "Open to all citizens (except sub-judice court matters or service-rule appeals where prohibited).",
    documentsRequired: [
      "Supporting PDF copy of prior department application, receipt, or grievance letter (optional but recommended)",
    ],
    serviceFees: "Free",
    processingTime: "Target disposal guideline is 21–30 days per DARPG Citizen Charter (complex inter-departmental matters may take longer)",
    applicationProcedure: [
      "Register or log in at pgportal.gov.in (or via UMANG app).",
      "Select the relevant Ministry/Department or State Government and describe your grievance with reference numbers.",
      "Track action status using your registration number and file a feedback/appeal if closed unsatisfactorily.",
    ],
    officialPortalUrl: "https://pgportal.gov.in/",
    officialPortalLabel: "CPGRAMS Official Portal",
    officeLocation: "Online portal / Common Service Centre (CSC) / State CMO Grievance Desk (e.g., Sorasori Mukhyamantri in WB)",
    contactInfo: "CPGRAMS Portal Helpdesk · In West Bengal: Sorasori Mukhyamantri 9137091370 (verify hours)",
    relatedFacilityTypes: ["service_centre", "govt_office"],
    sourceAttribution: "DARPG, Ministry of Personnel, Public Grievances & Pensions",
    lastVerifiedDate: "2026-10-15",
  },
  {
    id: "svc-rti-online",
    slug: "right-to-information-rti-online-request",
    name: "Right to Information (RTI) Online Request & First Appeal",
    category: "public-grievance",
    responsibleDepartment: "Department of Personnel & Training (DoPT) / State Information Commissions",
    governmentLevel: "Central",
    stateApplicability: "All India (Central Public Authorities & participating State RTI portals)",
    description:
      "Submit formal Right to Information requests under the RTI Act, 2005 to inspect official public records, verify scheme fund utilization, or ask about delayed applications.",
    whoCanUse: "Any citizen of India.",
    eligibility: "Indian citizenship (BPL cardholders are exempt from the ₹10 application fee).",
    documentsRequired: [
      "BPL Certificate / Ration Card (only if claiming ₹10 fee exemption)",
    ],
    serviceFees:
      "₹10 statutory RTI application fee for Central Public Authorities (Free for Below Poverty Line citizens; state fees vary slightly — verify state RTI rules)",
    processingTime:
      "Statutory 30 days from receipt by Public Information Officer (48 hours if concerning life or liberty per RTI Act Section 7)",
    applicationProcedure: [
      "Visit rtionline.gov.in for Central ministries/departments (or your State RTI portal / physical PIO address).",
      "Choose the Public Authority, write clear specific questions, and pay ₹10 (or upload BPL proof).",
      "If no reply is received within 30 days, file a First Appeal online at no additional fee.",
    ],
    officialPortalUrl: "https://rtionline.gov.in/",
    officialPortalLabel: "RTI Online Portal",
    officeLocation: "Central/State Public Information Officer (PIO) Office of the concerned department",
    contactInfo: "RTI Online Helpdesk: 011-24622461 (working hours; verify on portal)",
    relatedFacilityTypes: ["govt_office"],
    sourceAttribution: "RTI Act 2005 / DoPT Official Portal",
    lastVerifiedDate: "2026-10-15",
  },

  // 13. Local Government Services
  {
    id: "svc-bsk-citizen-facilitation",
    slug: "bangla-sahayata-kendra-and-csc-local-desk",
    name: "Local Citizen Facilitation Desks (Bangla Sahayata Kendra / Common Service Centre)",
    category: "local-government",
    responsibleDepartment: "State Panchayat & Municipal Affairs (BSK) & CSC e-Governance India",
    governmentLevel: "Local",
    stateApplicability: "West Bengal (BSK across all districts) & All India (CSC Digital Seva)",
    description:
      "Walk-in assisted digital government counters located at BDO offices, Municipalities, Gram Panchayats, and local markets helping citizens submit online forms, print certificates, and check scheme status.",
    whoCanUse: "Any local resident needing assisted digital access for schemes, certificates, or utilities.",
    eligibility: "Open to all residents.",
    documentsRequired: [
      "Relevant scheme/service original documents for scanning at the counter",
    ],
    serviceFees:
      "BSK (West Bengal) government services are provided free of cost to citizens; CSC Village Level Entrepreneurs charge regulated nominal service fees for non-free transactions",
    processingTime: "Same-day form submission & acknowledgement receipt",
    applicationProcedure: [
      "Locate your nearest BSK (bsk.wb.gov.in) or CSC (locator.csccloud.in).",
      "Carry original documents and mobile phone for OTP verification.",
      "Collect the printed acknowledgement reference slip after submission.",
    ],
    officialPortalUrl: "https://bsk.wb.gov.in/",
    officialPortalLabel: "Bangla Sahayata Kendra (BSK) Portal",
    officeLocation: "Gram Panchayat Bhawan, BDO Office, Municipal Borough Office, or CSC Centre",
    contactInfo: "CSC National Toll-Free: 14599 · BSK Directory via bsk.wb.gov.in",
    relatedFacilityTypes: ["service_centre"],
    sourceAttribution: "Govt. of West Bengal BSK & CSC e-Governance India",
    lastVerifiedDate: "2026-10-15",
  },
  {
    id: "svc-municipal-trade-property",
    slug: "municipal-trade-licence-property-tax-sanitation",
    name: "Municipal Trade Licence, Property Tax & Local Civic Services",
    category: "local-government",
    responsibleDepartment: "Urban Local Bodies / Municipal Corporations & Gram Panchayats (e.g., KMC / WB e-Municipal)",
    governmentLevel: "Local",
    stateApplicability: "Local Urban & Rural Bodies (e.g., Kolkata Municipal Corporation, WB e-Municipal)",
    description:
      "Apply for or renew Certificates of Enlistment (Trade Licence), pay municipal property tax, request domestic water connections, or report street-light and sanitation repairs.",
    whoCanUse: "Local shopkeepers, micro-entrepreneurs, homeowners, and municipal/panchayat residents.",
    eligibility: "Property owner, tenant with valid NOC/lease, or business operating within municipal/panchayat jurisdiction.",
    documentsRequired: [
      "Property Tax Receipt / Lease Agreement / Rent Receipt & Landlord NOC",
      "Identity proof & business address details (for Trade Licence)",
    ],
    serviceFees:
      "Trade Licence & Property Tax depend on municipal ward valuation and business category (verify on official municipal calculator)",
    processingTime: "Provisional Certificate of Enlistment often instant online; physical inspection varies by ULB",
    applicationProcedure: [
      "Visit your Municipal Corporation portal (e.g., kmcgov.in or wbdma.gov.in / Silpasathi) or Ward/Panchayat office.",
      "Select Trade Licence / Property Tax / Civic Grievance.",
      "Upload proof of occupancy, pay statutory assessment fee, and download receipt.",
    ],
    officialPortalUrl: "https://www.kmcgov.in/",
    officialPortalLabel: "Kolkata Municipal Corporation Portal",
    officeLocation: "Municipal Corporation Borough Office, Municipality Office, or Gram Panchayat Office",
    contactInfo: "Refer to local Municipal / Borough helpline on official ULB portal",
    relatedFacilityTypes: ["govt_office", "service_centre"],
    sourceAttribution: "Municipal Affairs / Urban Local Body Official Portals",
    lastVerifiedDate: "2026-10-12",
  },
];

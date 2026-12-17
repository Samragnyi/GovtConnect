import type { Scheme } from "@/lib/types";

export interface SchemeSupplementalDetails {
  benefitFrequency: {
    type: "Recurring" | "One-Time" | "Mixed (Recurring + One-Time)" | "Credit / Guarantee" | "Annual Coverage" | "Unverified";
    summary: string;
  };
  importantLimitations: string[];
  renewalDeadline: string;
  commonRejectionReasons: string[];
  govtConnectOverview: string;
  faqs: Array<{
    question: string;
    answer: string;
  }>;
}

const SUPPLEMENTAL_BY_ID: Record<string, SchemeSupplementalDetails> = {
  "WB-WCD-KANYASHREE-001": {
    benefitFrequency: {
      type: "Mixed (Recurring + One-Time)",
      summary: "K1 is a recurring annual scholarship (ages 13–18); K2 is a one-time milestone grant at age 18+.",
    },
    importantLimitations: [
      "Strictly restricted to unmarried girls enrolled in recognized schools, colleges, or vocational institutions in West Bengal.",
      "Applicants who marry before completing the K2 milestone lose eligibility for the K2 one-time grant.",
      "DBT transfer requires a single-holder bank account solely in the student's own name (joint parent accounts are typically declined).",
    ],
    renewalDeadline:
      "Annual institutional renewal/upgradation required for K1 continuity and K2 transition; exact dates depend on the state education notice.",
    commonRejectionReasons: [
      "Mismatch between student name/date of birth on school records and bank passbook.",
      "Providing a joint or inactive bank account instead of an active single-holder DBT account.",
      "Incomplete Head of Institution verification or missing income/unmarried declaration.",
    ],
    govtConnectOverview:
      "Kanyashree works through schools and colleges rather than standalone cyber-cafe self-uploads. Even if your family income exceeds ₹1,20,000, check whether exemption clauses (such as orphan status or 40%+ benchmark disability) apply before ruling yourself out.",
    faqs: [
      {
        question: "Can a girl already receiving K1 apply separately for K2?",
        answer:
          "Existing K1 beneficiaries are typically upgraded to K2 through their institution upon turning 18 rather than filing a duplicate fresh profile, subject to unmarried and enrollment verification.",
      },
      {
        question: "Is Kanyashree available for open-schooling or private coaching only?",
        answer:
          "Enrollment must be in a government-recognized school, college, madrasah, or authorized vocational/ITI stream under scheme norms.",
      },
      {
        question: "Where should corrections to bank IFSC or Aadhaar seeding be made?",
        answer:
          "Submit updated passbook copies directly to your Head of Institution so the institutional nodal officer updates the portal record.",
      },
    ],
  },
  "WB-HED-SVMCM-002": {
    benefitFrequency: {
      type: "Recurring",
      summary: "Recurring academic-year scholarship credited periodically subject to annual renewal.",
    },
    importantLimitations: [
      "Applicants cannot simultaneously receive another major State or Central government scholarship (such as NSP or Aikyashree) for the same academic course.",
      "Minimum qualifying mark thresholds apply for both fresh awards and yearly renewals (confirm exact percentage in the current session circular).",
      "Minority community students in West Bengal generally apply under the corresponding WBMDFC SVMCM route rather than the HED portal.",
    ],
    renewalDeadline:
      "Annual renewal must be submitted after promotion to the next academic year/semester with qualifying marks; check svmcm.wbhed.gov.in for session schedules.",
    commonRejectionReasons: [
      "Failure to submit both sides of marksheets or unreadable income certificate scans.",
      "Income certificate issued by an authority not authorized under current SVMCM rules (e.g., Panchayat Pradhan certificate where BDO/SDO/Municipal Commissioner is required).",
      "Applicant already flagged as receiving another scholarship for the same academic session.",
    ],
    govtConnectOverview:
      "SVMCM verifies both merit (last board/university percentage) and family income (up to ₹2,50,000/year). After submitting online, your application stays pending until your college or university Principal/Registrar forwards it from the institutional login.",
    faqs: [
      {
        question: "Do students who passed in an earlier year qualify for Fresh SVMCM?",
        answer:
          "Usually fresh applications apply to the current qualifying year unless a justified gap declaration is permitted under the official circular.",
      },
      {
        question: "Why does my application show 'Submitted' even after weeks?",
        answer:
          "After student submission, verification flows from your Institution Head to the Higher Education Directorate (DI/DHE/DTE). Check with your college scholarship desk first.",
      },
      {
        question: "Can postgraduate or engineering students apply?",
        answer:
          "Yes, SVMCM covers Class 11–12, UG, PG, Polytechnic, Engineering, Medical, and research levels with course-specific stipend slabs.",
      },
    ],
  },
  "WB-HED-SCC-003": {
    benefitFrequency: {
      type: "Credit / Guarantee",
      summary: "Repayable institutional education loan facility backed by State Government credit guarantee (not a free cash grant).",
    },
    importantLimitations: [
      "This is a repayable bank loan with subsidized interest, not a scholarship or non-repayable grant.",
      "Requires at least 10 years of continuous West Bengal residency and an eligible co-borrower.",
      "Loan sanction and disbursement stages depend on participating bank verification and institutional fee validation.",
    ],
    renewalDeadline:
      "Not an annual renewal grant — subsequent semester disbursements follow bank sanction terms upon fee demand submission.",
    commonRejectionReasons: [
      "Missing or unattested 10-year West Bengal residence declaration.",
      "Incomplete fee structure from an unrecognized institution or unverified co-borrower KYC.",
      "Existing unresolved credit default associated with co-borrower records at the financing bank.",
    ],
    govtConnectOverview:
      "Use the West Bengal Student Credit Card when course fees, hostel charges, or competitive-exam coaching costs exceed scholarship amounts. Repayment begins after a moratorium period following course completion under bank norms.",
    faqs: [
      {
        question: "Can I use Student Credit Card along with a scholarship?",
        answer:
          "Check institutional fee adjustment rules; loans typically cover remaining tuition, hostel, books, and essential equipment not met by other aid.",
      },
      {
        question: "Are coaching centres for UPSC, WBCS, JEE, or NEET covered?",
        answer:
          "Recognized coaching institutes meeting scheme guidelines are eligible for coverage under the prescribed sub-limit.",
      },
      {
        question: "Is collateral property required up to ₹10 lakh?",
        answer:
          "The State Government acts as guarantor under scheme guidelines, though banks still conduct standard KYC and co-borrower assessment.",
      },
    ],
  },
  "IN-MOE-NSP-POSTMATRIC-004": {
    benefitFrequency: {
      type: "Recurring",
      summary: "Recurring academic-year scholarship (tuition reimbursement + monthly maintenance allowance) requiring yearly renewal.",
    },
    importantLimitations: [
      "Different Central Ministries (Social Justice, Tribal Affairs, Minority Affairs, DEPwD) set separate income caps and mark rules under NSP.",
      "Students must complete One-Time Registration (OTR) and Face Authentication/e-KYC before scheme selection.",
      "Duplication across Central and State post-matric scholarships is prohibited.",
    ],
    renewalDeadline:
      "Annual renewal window opens on scholarships.gov.in alongside fresh applications each academic cycle; institute & state nodal deadlines also apply.",
    commonRejectionReasons: [
      "Bank account not seeded with NPCI / DBT mapper (causes payment failure even after sanction).",
      "Institute Nodal Officer fails to verify the student record before state cutoffs.",
      "Caste, minority, or income certificate expired or missing competent revenue authority signature.",
    ],
    govtConnectOverview:
      "NSP acts as a single national portal hosting multiple ministry scholarships. Ensure your bank account is NPCI/DBT-mapped before applying so approved disbursements do not bounce.",
    faqs: [
      {
        question: "What is OTR on the National Scholarship Portal?",
        answer:
          "One-Time Registration (OTR) issues a unique 14-digit reference tied to your identity verification so you can apply and renew across academic years.",
      },
      {
        question: "What if I belong to General category without EWS/PwD?",
        answer:
          "Post-matric NSP schemes primarily serve SC, ST, OBC, Minority, EWS, or PwD students depending on the active ministry sub-scheme; General Merit students should check Central Sector Scheme (CSSS) eligibility.",
      },
    ],
  },
  "WB-AGR-KRISHAKBANDHU-005": {
    benefitFrequency: {
      type: "Mixed (Recurring + One-Time)",
      summary: "Recurring Kharif & Rabi seasonal transfers twice a year, plus a one-time ₹2,00,000 family death assurance claim (ages 18–60).",
    },
    importantLimitations: [
      "Applies strictly to cultivable agricultural land in West Bengal recorded in Banglarbhumi RoR/Parcha or valid Bargadar/Patta documents.",
      "Urban non-agricultural residential plots do not qualify.",
      "The ₹2,00,000 death assurance component applies to enrolled farmers aged 18–60 at the time of demise.",
    ],
    renewalDeadline:
      "Ongoing once verified in the portal; update records immediately at the Block Agriculture Office if land ownership changes.",
    commonRejectionReasons: [
      "Land parcel (Khatian/Dag) not yet updated or mutated in Banglarbhumi digital records.",
      "Name mismatch between EPIC (Voter ID), land RoR, and bank passbook.",
      "Non-cultivable homestead land submitted instead of agricultural land classification.",
    ],
    govtConnectOverview:
      "Unlike Central PM-KISAN, Krishak Bandhu covers both recorded landowning farmers and officially registered sharecroppers (Bargadars) in West Bengal. Keep your Voter ID and Banglarbhumi Khatian numbers consistent across documents.",
    faqs: [
      {
        question: "Can a West Bengal farmer receive both PM-KISAN and Krishak Bandhu?",
        answer:
          "Yes, landholding farmers meeting both schemes' individual rules frequently receive Central PM-KISAN installments alongside State Krishak Bandhu seasonal transfers.",
      },
      {
        question: "What is the minimum support for very small plots?",
        answer:
          "Under Krishak Bandhu (Natun), even marginal holdings below 1 acre qualify for the minimum prescribed annual slab split across Kharif and Rabi seasons.",
      },
    ],
  },
  "IN-AGRI-PMKISAN-006": {
    benefitFrequency: {
      type: "Recurring",
      summary: "Recurring income support of ₹6,000/year paid in three ₹2,000 installments every four months.",
    },
    importantLimitations: [
      "Covers one eligible landholding farmer family unit (husband, wife, and minor children) rather than separate payments for each family member on the same holding.",
      "Excludes institutional landholders, income tax payers in the previous assessment year, and serving/retired higher-grade government/constitutional post holders.",
      "Installments stop automatically if mandatory e-KYC or DBT bank seeding lapses.",
    ],
    renewalDeadline:
      "No annual re-application needed once approved, but periodic e-KYC and state land-seeding verification remain mandatory to receive upcoming installments.",
    commonRejectionReasons: [
      "e-KYC status showing incomplete on pmkisan.gov.in.",
      "Land Seeding status marked 'No' in state revenue verification.",
      "Bank account not linked with NPCI Direct Benefit Transfer (DBT).",
    ],
    govtConnectOverview:
      "Most stopped PM-KISAN installments trace back to three checks visible on the portal's 'Know Your Status' page: Land Seeding, e-KYC, and Bank Seeding. Fix any 'No' flag at your local CSC or Block Agriculture office.",
    faqs: [
      {
        question: "Are tenant farmers without land ownership titles eligible for PM-KISAN?",
        answer:
          "No, Central PM-KISAN strictly requires cultivable land ownership recorded in state revenue/land records.",
      },
      {
        question: "Can I check why an installment was withheld online?",
        answer:
          "Yes, use 'Know Your Status' on pmkisan.gov.in with your Registration Number to see exact land, bank, or e-KYC status.",
      },
    ],
  },
  "WB-HLTH-SWASTHYASATHI-007": {
    benefitFrequency: {
      type: "Annual Coverage",
      summary: "Annual recurring ₹5,00,000 family health assurance cover per year on a cashless floater basis.",
    },
    importantLimitations: [
      "Intended for West Bengal resident families not already covered by government/employer-sponsored medical insurance or reimbursement.",
      "Cashless treatment applies only at Swasthya Sathi empaneled hospitals and for approved secondary/tertiary treatment packages.",
      "Outpatient (OPD) routine doctor visits and standalone pharmacy purchases are generally not covered unless part of approved hospitalization packages.",
    ],
    renewalDeadline:
      "Annual policy coverage renews automatically per state cycle; update family additions/deletions via local BDO/Municipality/BSK.",
    commonRejectionReasons: [
      "Family member already flagged under ESIC, CGHS, or State Government medical allowance.",
      "Eldest woman family head missing during biometric smart-card capture.",
      "Mismatch in ration card / residence verification.",
    ],
    govtConnectOverview:
      "The Swasthya Sathi smart card is issued in the name of the eldest female member of the family and covers all listed dependents. Always verify hospital empanelment status on the official portal before planned admissions.",
    faqs: [
      {
        question: "Is there any annual premium or enrollment fee?",
        answer:
          "No, Swasthya Sathi enrollment and smart card issuance are free of charge for eligible West Bengal families.",
      },
      {
        question: "Can pre-existing illnesses be treated immediately?",
        answer:
          "Yes, covered pre-existing conditions are included from day one under approved hospitalization packages.",
      },
    ],
  },
  "IN-NHA-PMJAY-008": {
    benefitFrequency: {
      type: "Annual Coverage",
      summary: "Annual recurring ₹5,00,000 per family/year cashless inpatient cover (including dedicated 70+ Vaya Vandana senior coverage).",
    },
    importantLimitations: [
      "State-level integration and hospital empanelment vary across India — some states operate parallel or co-branded health schemes.",
      "Standard eligibility requires SECC-2011/state ration inclusion, except for the universal Vaya Vandana expansion for citizens aged 70 and above.",
      "Covers empaneled secondary/tertiary hospitalization packages rather than routine OPD visits.",
    ],
    renewalDeadline:
      "Coverage renews annually once your Ayushman Card is activated via e-KYC.",
    commonRejectionReasons: [
      "Family not mapped in SECC-2011 / state eligible beneficiary database (for under-70 applicants).",
      "Incomplete e-KYC biometric authentication for the specific family member.",
    ],
    govtConnectOverview:
      "Citizens aged 70 and above qualify regardless of income under the Vaya Vandana extension via beneficiary.nha.gov.in. For citizens under 70, verify your family record first before visiting an Ayushman Mitra desk.",
    faqs: [
      {
        question: "Do senior citizens aged 70+ need a BPL or SECC card?",
        answer:
          "No, under the Vaya Vandana expansion, all senior citizens aged 70+ can apply for dedicated ₹5 lakh cover regardless of family income.",
      },
      {
        question: "Where do I confirm which hospitals accept Ayushman cards near me?",
        answer:
          "Check the empaneled hospital search tool on pmjay.gov.in before admission.",
      },
    ],
  },
  "WB-WCD-LAKSHMIRBHANDAR-009": {
    benefitFrequency: {
      type: "Recurring",
      summary: "Recurring monthly Direct Benefit Transfer (DBT) of ₹3,000 credited to the beneficiary woman's personal bank account.",
    },
    importantLimitations: [
      "Strictly restricted to permanent resident women of West Bengal aged 25–60.",
      "Income-tax payers and permanent salaried employees of Central/State Government, PSUs, statutory bodies, or government pension holders are excluded.",
      "Requires a single-holder Aadhaar-seeded bank account linked with DBT; joint accounts cannot be used.",
    ],
    renewalDeadline:
      "No annual renewal required once approved; monthly transfers continue until age 60 (where eligible social security transition rules apply).",
    commonRejectionReasons: [
      "Submitting a joint bank account instead of a single-holder account in the applicant's name.",
      "Bank account not linked for Direct Benefit Transfer / Aadhaar-bank seeding error.",
      "Age outside 25–60 bracket, income-tax payer status, or applicant found in excluded government payroll.",
    ],
    govtConnectOverview:
      "Verify that your bank passbook is an active single-holder savings account with Aadhaar DBT enabled before applying. Existing verified Lakshmir Bhandar beneficiaries are transitioned under Annapurna Bhandar (effective June 2026).",
    faqs: [
      {
        question: "Is there any income ceiling for Annapurna Bhandar?",
        answer:
          "Income-tax payers, permanent salaried government/PSU employees, and government pensioners are strictly excluded. Verify the latest state notification for any additional household criteria.",
      },
      {
        question: "Do existing Lakshmir Bhandar beneficiaries need to reapply?",
        answer:
          "Verified beneficiaries of the former Lakshmir Bhandar scheme were slated for transition to Annapurna Bhandar (Annapurna Yojana). Check your status and Aadhaar-bank seeding on the official West Bengal portal.",
      },
    ],
  },
  "IN-NSAP-IGNOAPS-010": {
    benefitFrequency: {
      type: "Recurring",
      summary: "Recurring monthly old-age social security pension (Central NSAP share + State top-up).",
    },
    importantLimitations: [
      "Requires inclusion in official State BPL / SECC-2011 household lists (APL households do not qualify under Central NSAP rules).",
      "Total monthly payout varies widely by State depending on state top-up contributions.",
      "Life certificate / periodic physical verification may be mandated by state social welfare offices.",
    ],
    renewalDeadline:
      "Continues monthly after sanction; respond promptly to any annual life-certificate or Gram Panchayat/ULB verification notice.",
    commonRejectionReasons: [
      "Applicant household missing from verified State BPL / SECC priority list.",
      "Age proof does not conclusively establish 60+ years.",
      "Inactive bank/post office account or beneficiary already receiving another state/central old-age pension.",
    ],
    govtConnectOverview:
      "IGNOAPS combines a Central pension share with State social security top-ups. Contact your Gram Panchayat, Municipality, or Block Social Welfare Officer to confirm your household's BPL/SECC status before submitting documents.",
    faqs: [
      {
        question: "Does the monthly pension increase after turning 80?",
        answer:
          "Yes, under Central NSAP guidelines, the Central pension contribution increases for beneficiaries aged 80 years and above.",
      },
    ],
  },
  "IN-MSDE-PMKVY4-011": {
    benefitFrequency: {
      type: "One-Time",
      summary: "One-time enrollment per job-role training & certification cycle (free tuition and assessment; no monthly wage guarantee).",
    },
    importantLimitations: [
      "PMKVY provides free skill training and certification, NOT a guaranteed monthly salary or cash grant.",
      "Minimum educational prerequisite varies by selected NSQF sector skill job role.",
      "Attendance and biometric verification rules apply during training batches.",
    ],
    renewalDeadline:
      "Not a recurring cash benefit; enrollment follows open training centre batch schedules.",
    commonRejectionReasons: [
      "Low attendance below centre requirement disqualifies candidates from final assessment.",
      "Incorrect educational certificate uploaded for higher-NSQF technical trades.",
    ],
    govtConnectOverview:
      "Browse nearby accredited Skill India centres on skillindiadigital.gov.in before paying any middleman — PMKVY short-term training and assessment fees are government-funded.",
    faqs: [
      {
        question: "Does PMKVY guarantee a salaried job after completion?",
        answer:
          "Training partners facilitate placement drives and apprenticeship links, though employment offers depend on employer hiring and candidate assessment.",
      },
    ],
  },
  "IN-MSME-PMMY-MUDRA-012": {
    benefitFrequency: {
      type: "Credit / Guarantee",
      summary: "Repayable micro-enterprise bank loan across Shishu, Kishore, Tarun & Tarun Plus tiers (not a subsidy grant).",
    },
    importantLimitations: [
      "MUDRA is a repayable business loan carrying bank interest rates — failure to repay impacts credit score and legal recovery norms.",
      "Applies strictly to non-farm income-generating micro/small enterprises, trading, services, and allied activities.",
      "Final sanction amount and interest rate rest solely with the lending bank based on business viability.",
    ],
    renewalDeadline:
      "Loan repayment follows the bank's EMI schedule; working capital cash-credit limits may undergo annual bank review.",
    commonRejectionReasons: [
      "Vague or unviable project proposal without equipment quotations or cash-flow rationale.",
      "Prior unpaid loan defaults or poor CIBIL / credit history.",
      "Applying for personal/consumption spending instead of a verifiable business activity.",
    ],
    govtConnectOverview:
      "Register for Udyam / Udyam Assist and prepare a clear 1-page breakdown of equipment costs and expected monthly sales before applying on jansamarth.in or at your bank branch.",
    faqs: [
      {
        question: "Do banks charge collateral security for MUDRA loans?",
        answer:
          "Under PMMY guidelines, eligible micro-enterprise loans up to prescribed limits are collateral-free, backed by institutional credit guarantees.",
      },
    ],
  },
  "IN-DEPWD-UDID-ADIP-013": {
    benefitFrequency: {
      type: "Mixed (Recurring + One-Time)",
      summary: "Permanent/periodic UDID digital identity card unlocking one-time ADIP assistive devices and recurring State/Central disability pensions.",
    },
    importantLimitations: [
      "Most financial pensions, ADIP assistive devices, and PwD reservation quotas require 40% or higher benchmark disability certified by an authorized Medical Board.",
      "Temporary UDID certificates must be renewed before expiry.",
      "ADIP free assistive device eligibility depends on prescribed monthly family income thresholds.",
    ],
    renewalDeadline:
      "Permanent UDID cards have no expiry; temporary disability certificates must be re-evaluated before their validity end date.",
    commonRejectionReasons: [
      "Missed scheduled Medical Board evaluation appointment at the District Hospital.",
      "Certified disability percentage assessed below the 40% benchmark cutoff for pension/ADIP benefits.",
    ],
    govtConnectOverview:
      "Getting your UDID card on swavlambancard.gov.in is the foundational step—once approved, your single UDID number streamlines applications for State disability pensions (such as West Bengal Manabik), railway/bus concessions, and ADIP aid camps.",
    faqs: [
      {
        question: "If I already have a paper disability certificate, do I still need UDID?",
        answer:
          "Yes, digitizing your certificate through swavlambancard.gov.in issues a unified national UDID card increasingly required across state and central portals.",
      },
    ],
  },
  "IN-MOHUA-PMAY-014": {
    benefitFrequency: {
      type: "One-Time",
      summary: "One-time family housing grant / interest subsidy released in geo-tagged construction tranches.",
    },
    importantLimitations: [
      "Beneficiary household (applicant, spouse, unmarried children) must NOT own a pucca house anywhere in India.",
      "Only one housing benefit can be availed per family under central housing missions.",
      "Tranches require verified land/plot status and geo-tagged construction stage photographs.",
    ],
    renewalDeadline:
      "Not a recurring benefit; phased registration windows depend on ULB (Urban) or Gram Panchayat Awaas+ (Rural) survey schedules.",
    commonRejectionReasons: [
      "Household or family member found owning an existing pucca dwelling in property/tax records.",
      "Unclear land title/Patta or failure to start foundation construction within prescribed timeframe.",
    ],
    govtConnectOverview:
      "Rural residents check eligibility through their Gram Panchayat / Awaas+ survey list (PMAY-G), while urban families apply through Municipal/ULB desks or pmaymis.gov.in (PMAY-U 2.0).",
    faqs: [
      {
        question: "Can an unmarried adult living in a family pucca house apply separately?",
        answer:
          "PMAY evaluates the household unit and existing pucca house ownership; verify current PMAY-U 2.0 / PMAY-G family definition rules with your ULB or Gram Panchayat.",
      },
    ],
  },
  "WB-WCD-RUPASHREE-015": {
    benefitFrequency: {
      type: "One-Time",
      summary: "One-time financial grant of ₹25,000 for an adult unmarried woman's first marriage.",
    },
    importantLimitations: [
      "Applies strictly to the applicant's first marriage; bride must be 18+ and groom must be 21+ on application.",
      "Must be submitted 30 to 60 days PRIOR to the marriage date — post-marriage applications are generally declined under normal rules.",
      "Family annual income ceiling is ₹1,50,000, verified through local inquiry.",
    ],
    renewalDeadline:
      "Not applicable — strict one-time pre-marriage application window (submit 30–60 days prior to wedding date).",
    commonRejectionReasons: [
      "Application submitted after the wedding has already taken place.",
      "Bride under 18 or groom under 21 on official age proof documents.",
      "Single-holder bank account missing or family income found above ₹1,50,000 during field inquiry.",
    ],
    govtConnectOverview:
      "Timing is critical for Rupashree: gather age proofs for both bride and groom plus the wedding invitation/notice early so your BDO or Municipal office can complete physical verification before the marriage date.",
    faqs: [
      {
        question: "Can a Kanyashree K2 recipient also apply for Rupashree?",
        answer:
          "Yes, provided she meets Rupashree's 18+ age, ₹1.5 lakh income limit, first-marriage, and pre-marriage submission rules independently.",
      },
    ],
  },
  "WB-KOL-MUNICIPAL-SKILL-016": {
    benefitFrequency: {
      type: "Unverified",
      summary: "Unverified local grant/micro-credit facilitation — confirm frequency and exact payout terms at your ULB/Municipal office.",
    },
    importantLimitations: [
      "Currently marked Unverified in GovtConnect pending official Municipal Corporation / DUDA circular confirmation.",
      "Ward coverage, SHG group criteria, and micro-grant availability vary by urban local body budget cycles.",
    ],
    renewalDeadline:
      "Unavailable / Pending official verification — inquire at your Municipal Borough or BSK office.",
    commonRejectionReasons: [],
    govtConnectOverview:
      "Because municipal urban livelihood circulars update ward by ward, visit your nearest Municipal Corporation, Borough office, or Bangla Sahayata Kendra (BSK) to confirm active DAY-NULM / DUDA schemes before preparing paperwork.",
    faqs: [
      {
        question: "Why is no official portal link listed for this entry?",
        answer:
          "GovtConnect never guesses or fabricates portal URLs. Until an official ULB circular URL is verified, we direct citizens to confirm directly with their local Municipal / BSK desk.",
      },
    ],
  },
  "WB-YSS-YUVASATHI-017": {
    benefitFrequency: {
      type: "Recurring",
      summary:
        "Monthly DBT allowance of ₹1,500 (payable for up to 5 years or until employed). Under the reported BHARSHA successor framework (effective Jan 2027), confirm tiered monthly rates (₹1,500–₹2,000) on the official portal.",
    },
    importantLimitations: [
      "Open strictly to permanent residents of West Bengal who have passed at least Madhyamik (Class 10) and are currently unemployed.",
      "Under Banglar Yuva Sathi rules, the allowance is capped at 5 years or stops earlier once the beneficiary gains employment.",
      "Cannot generally be combined with another overlapping monthly state social security allowance (verify current circular for scholarship rules).",
      "Original Banglar Yuva Sathi intake is transitioning into the BHARSHA (Yuva Shakti) framework (effective Jan 2027); existing applicants should watch local block/municipality verification notices.",
    ],
    renewalDeadline:
      "Confirm periodic self-declaration, camp verification, or BHARSHA migration deadlines directly on the official portal (wbsportsandyouth.gov.in / bharsha.wb.gov.in) or at your local BDO/Municipality office.",
    commonRejectionReasons: [
      "Bank account not Aadhaar-seeded / NPCI-mapped or submitted as a joint account instead of a single-holder account.",
      "Name or date-of-birth mismatch between Madhyamik admit card, Aadhaar, and bank passbook.",
      "Applicant found to be employed, outside the eligible age band, or already receiving an overlapping state allowance.",
    ],
    govtConnectOverview:
      "Ensure your bank account is active and NPCI/Aadhaar-seeded before submitting, and keep your Madhyamik admit card and marksheet handy as they establish both age and minimum qualification. Because the scheme is transitioning to the BHARSHA framework, always verify the latest official notice at your BDO, Municipality, BSK, or official .wb.gov.in portal — never pay any agent or fill unofficial third-party sites.",
    faqs: [
      {
        question: "How much financial assistance does Yuva Sathi Prakalpa provide?",
        answer:
          "Under Banglar Yuva Sathi, eligible unemployed youth receive ₹1,500 per month via DBT for up to 5 years or until securing employment. Under the restructured BHARSHA (Yuva Shakti) successor framework (effective Jan 2027), published guidelines indicate ₹1,500/month for Madhyamik/HS pass and ₹2,000/month for graduates, diploma, and Govt. ITI holders — verify the latest official Government Order.",
      },
      {
        question: "What is the minimum qualification and age limit?",
        answer:
          "Applicants must be permanent residents of West Bengal, have passed at least Madhyamik (Class 10) or equivalent, and be aged 21–40 years under the original Yuva Sathi rules (21–45 years is referenced under the successor BHARSHA framework — confirm active guidelines).",
      },
      {
        question: "Where should I check my application or transition status?",
        answer:
          "Use only official government portals ending in .gov.in (such as wbsportsandyouth.gov.in, bharsha.wb.gov.in, or legacy yubasathi.wb.gov.in) or visit your local BDO, Municipality, or Bangla Sahayata Kendra (BSK).",
      },
    ],
  },
};

export function getSchemeSupplementalDetails(
  scheme: Scheme
): SchemeSupplementalDetails {
  const exact = SUPPLEMENTAL_BY_ID[scheme.scheme_id];
  if (exact) return exact;

  const isUnverified = scheme.verification_status === "unverified";
  return {
    benefitFrequency: {
      type: isUnverified
        ? "Unverified"
        : scheme.financial_assistance.toLowerCase().includes("loan")
        ? "Credit / Guarantee"
        : scheme.financial_assistance.toLowerCase().includes("one-time")
        ? "One-Time"
        : "Recurring",
      summary: isUnverified
        ? "Benefit cycle and disbursement schedule are unverified; confirm directly with the administering office."
        : "Check official scheme circular for exact disbursement schedule and renewal rules.",
    },
    importantLimitations:
      scheme.other_eligibility.length > 0
        ? scheme.other_eligibility
        : ["Verify current departmental exclusions and income/document norms on the official portal."],
    renewalDeadline:
      "Not verified — confirm fresh and renewal schedules directly with the administering department.",
    commonRejectionReasons: [],
    govtConnectOverview:
      "This summary is organized by GovtConnect to help citizens review eligibility conditions and documents before opening the official government portal.",
    faqs: [
      {
        question: "Where should I confirm live deadlines and final benefit amounts?",
        answer:
          "Always confirm final dates, slabs, and circulars directly with the official department source listed on this page.",
      },
    ],
  };
}

export function getRelatedSchemes(
  current: Scheme,
  allSchemes: Scheme[],
  limit = 3
): Scheme[] {
  return allSchemes
    .filter((s) => s.scheme_id !== current.scheme_id)
    .map((s) => {
      let score = 0;
      if (s.category === current.category) score += 5;
      if (s.state_coverage === current.state_coverage) score += 3;
      if (s.government_level === current.government_level) score += 1;
      const sharedBeneficiaries = s.target_beneficiaries.filter((tb) =>
        current.target_beneficiaries.some((c) =>
          c.toLowerCase().includes(tb.toLowerCase().split(" ")[0])
        )
      ).length;
      score += sharedBeneficiaries * 2;
      if (s.verification_status !== "unverified") score += 1;
      return { scheme: s, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.scheme);
}

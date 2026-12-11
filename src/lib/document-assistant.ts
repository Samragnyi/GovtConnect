import type { Scheme } from "@/lib/types";

export type DocumentCategoryType =
  | "identity"
  | "address"
  | "income"
  | "caste"
  | "disability"
  | "education"
  | "bank"
  | "photo"
  | "scheme_specific";

export interface DocumentDetailedExplanation {
  id: string;
  name: string;
  categoryType: DocumentCategoryType;
  categoryLabel: string;
  mandatory: boolean;
  whyRequired: string;
  issuingAuthority: string;
  whereToObtain: string;
  needsRenewal: string;
  alternatives: string;
  officialFormatNotes: string;
}

export interface ApplicationWalkthroughStep {
  stepNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  shortTitle: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  actionIsExternal?: boolean;
  checkpointGuidance: string;
  commonPitfall: string;
}

export interface SchemeDocumentAssistantData {
  schemeId: string;
  documents: DocumentDetailedExplanation[];
  walkthroughSteps: ApplicationWalkthroughStep[];
  trackingMechanism: {
    isSupported: boolean;
    portalName: string;
    portalUrl: string | null;
    referenceIdentifierName: string;
    instructions: string;
  };
}

// Comprehensive scheme-specific document details & 7-step application guides
const SCHEME_ASSISTANT_DATA: Record<string, SchemeDocumentAssistantData> = {
  "WB-WCD-KANYASHREE-001": {
    schemeId: "WB-WCD-KANYASHREE-001",
    trackingMechanism: {
      isSupported: true,
      portalName: "WB Kanyashree Official Portal",
      portalUrl: "https://wbkanyashree.gov.in/",
      referenceIdentifierName: "Kanyashree Applicant ID / Form Number",
      instructions:
        "Visit wbkanyashree.gov.in, select 'Track Application', choose year, and input your 14-digit Applicant ID provided on your institutional receipt.",
    },
    documents: [
      {
        id: "wb-kanya-doc-1",
        name: "Age Proof (Birth Certificate / Madhyamik Admit Card)",
        categoryType: "identity",
        categoryLabel: "Identity & Age Proof",
        mandatory: true,
        whyRequired: "Establishes student age between 13–18 for K1 scholarship or 18+ milestone for K2 one-time grant.",
        issuingAuthority: "Municipal Corporation / Municipality / Gram Panchayat / West Bengal Board of Secondary Education",
        whereToObtain: "Local Municipal Ward Office, Gram Panchayat office, or Birth & Death Registrar; Madhyamik Admit Card issued by WBBSE school.",
        needsRenewal: "No. Birth certificates and school admit cards never expire.",
        alternatives: "Aadhaar Card with full verified date of birth, or valid Indian Passport (subject to Head of Institution review).",
        officialFormatNotes: "Scanned copy attested or verified against original by the Head of Institution.",
      },
      {
        id: "wb-kanya-doc-2",
        name: "Unmarried Status Declaration Certificate",
        categoryType: "scheme_specific",
        categoryLabel: "Scheme-Specific Document",
        mandatory: true,
        whyRequired: "Conditional requirement that the applicant is unmarried to fulfill the scheme objective of preventing early child marriage.",
        issuingAuthority: "Self/Guardian Declaration counter-signed by Head of School/College or Ward Councillor/Panchayat Pradhan",
        whereToObtain: "Prescribed declaration format integrated inside official Kanyashree Form K1/K2 available at school.",
        needsRenewal: "Must be signed fresh for each academic session and for the K2 transition application.",
        alternatives: "Official declaration stamped by local municipal councillor or Panchayat pradhan.",
        officialFormatNotes: "Both the student and legal guardian must sign the declaration format.",
      },
      {
        id: "wb-kanya-doc-3",
        name: "Family Income Certificate",
        categoryType: "income",
        categoryLabel: "Income Certificate",
        mandatory: true,
        whyRequired: "Verifies family annual income does not exceed ₹1,20,000 (waived for orphans, PwD, and Juvenile Justice home inmates).",
        issuingAuthority: "Block Development Officer (BDO) / Sub-Divisional Officer (SDO) / Municipal Commissioner / Executive Officer",
        whereToObtain: "Apply on West Bengal e-District portal (edistrict.wb.gov.in) or submit an income application at your local BDO / Municipal office.",
        needsRenewal: "Yes. Income certificates are typically valid for 6 to 12 months (current financial year).",
        alternatives: "Not applicable unless qualifying for exemption (e.g. 40%+ Disability certificate, death certificate of parents for orphan status).",
        officialFormatNotes: "Must be signed by authorized executive official (Panchayat Pradhan certificate alone is not accepted without administrative counter-signature).",
      },
      {
        id: "wb-kanya-doc-4",
        name: "Single-Holder Student Bank Passbook (DBT Enabled)",
        categoryType: "bank",
        categoryLabel: "Bank Account Details",
        mandatory: true,
        whyRequired: "Direct Benefit Transfer (DBT) credit of scholarship funds directly into the girl student's account.",
        issuingAuthority: "Scheduled Commercial Bank / Regional Rural Bank (e.g. Bangiya Gramin Vikash Bank) / India Post Payments Bank",
        whereToObtain: "Open an account at any local nationalized/commercial bank branch under PMJDY or student zero-balance scheme.",
        needsRenewal: "No renewal needed, but the account must remain active with regular KYC and Aadhaar DBT seeding.",
        alternatives: "Cancelled cheque leaf showing student name, account number, and IFSC, or computer-generated statement with branch seal.",
        officialFormatNotes: "Account MUST be exclusively in the student's own name; joint accounts with parents are rejected.",
      },
      {
        id: "wb-kanya-doc-5",
        name: "Current Institution Enrollment & Class Attendance Certificate",
        categoryType: "education",
        categoryLabel: "Educational Proof",
        mandatory: true,
        whyRequired: "Confirms active regular enrollment in Class VIII–XII, college, university, or recognized ITI/vocational stream.",
        issuingAuthority: "Head of Institution (Principal / Headmaster / Registrar)",
        whereToObtain: "School or college administrative office.",
        needsRenewal: "Annual verification for K1 renewal; single verification for K2 transition.",
        alternatives: "Current session admission fee receipt or Bonafide Student Certificate issued by school head.",
        officialFormatNotes: "Must carry official institution registration code and school seal.",
      },
      {
        id: "wb-kanya-doc-6",
        name: "Recent Passport-Size Photographs",
        categoryType: "photo",
        categoryLabel: "Photographs",
        mandatory: true,
        whyRequired: "Affixed to physical form and uploaded to state portal database for identity verification.",
        issuingAuthority: "Self-provided photograph",
        whereToObtain: "Standard photographic studio or digital camera print.",
        needsRenewal: "Taken within the last 3 months.",
        alternatives: "No substitute; digital scan required for portal upload.",
        officialFormatNotes: "Colour photograph with clear face against neutral light background, size ~3.5cm x 4.5cm.",
      },
    ],
    walkthroughSteps: [
      {
        stepNumber: 1,
        title: "Check Eligibility",
        shortTitle: "1. Eligibility",
        description: "Confirm girl student age (13–18 for K1; 18+ for K2), unmarried status, Class VIII+ enrollment, and family income under ₹1.2L (or exemption).",
        actionLabel: "Check Kanyashree Eligibility",
        actionHref: "/eligibility?scheme=WB-WCD-KANYASHREE-001",
        checkpointGuidance: "Ensure student is enrolled in a recognized institution in West Bengal.",
        commonPitfall: "Submitting an application if married before age 18—marriage disqualifies K1/K2.",
      },
      {
        stepNumber: 2,
        title: "Prepare Required Documents",
        shortTitle: "2. Prepare Docs",
        description: "Assemble age proof, single-holder bank passbook, income certificate, unmarried declaration, and photos before institutional submission.",
        checkpointGuidance: "Verify that the student name spelling matches letter-for-letter between birth proof and bank passbook.",
        commonPitfall: "Submitting a parent's joint account—payments bounce unless it is a sole-holder student account.",
      },
      {
        stepNumber: 3,
        title: "Visit the Official Application Portal or School Desk",
        shortTitle: "3. Visit Portal / School",
        description: "Kanyashree forms are distributed free of cost through schools and colleges, with official portal tracking hosted at wbkanyashree.gov.in.",
        actionLabel: "Visit Official Kanyashree Portal",
        actionHref: "https://wbkanyashree.gov.in/",
        actionIsExternal: true,
        checkpointGuidance: "Collect physical Form K1 or K2 from the school Kanyashree Teacher-in-Charge.",
        commonPitfall: "Paying cyber cafes for unofficial forms—official forms are provided free by the school.",
      },
      {
        stepNumber: 4,
        title: "Complete the Application Form",
        shortTitle: "4. Fill Form",
        description: "Carefully fill student demographic details, Aadhaar number, single bank account number, IFSC code, and guardian income particulars.",
        checkpointGuidance: "Double-check bank account number and branch IFSC code.",
        commonPitfall: "Typo in 11-digit IFSC code leading to DBT remittance failure.",
      },
      {
        stepNumber: 5,
        title: "Submit the Required Information to Institution",
        shortTitle: "5. Submit to School",
        description: "Hand over the completed physical form with document photocopies to the Head of Institution for verification and online portal upload.",
        checkpointGuidance: "Obtain counter-signed acknowledgement receipt from the school.",
        commonPitfall: "Assuming physical submission is enough without confirming institutional portal upload.",
      },
      {
        stepNumber: 6,
        title: "Save the Application Reference Number",
        shortTitle: "6. Save Reference",
        description: "Note down the unique 14-digit Kanyashree Applicant ID printed on your school acknowledgement slip.",
        checkpointGuidance: "Record your Applicant ID in your GovtConnect citizen dashboard or diary.",
        commonPitfall: "Losing the acknowledgement receipt before payment verification.",
      },
      {
        stepNumber: 7,
        title: "Track Status on Official Portal",
        shortTitle: "7. Track Status",
        description: "Use your Applicant ID on wbkanyashree.gov.in to verify institutional endorsement, District Welfare Officer approval, and bank DBT release.",
        actionLabel: "Track Kanyashree Status",
        actionHref: "https://wbkanyashree.gov.in/",
        actionIsExternal: true,
        checkpointGuidance: "Check if status moves from 'Sanctioned' to 'Disbursed' with UTR number.",
        commonPitfall: "Not checking for 'Bank Account Correction Required' notices before academic cutoffs.",
      },
    ],
  },

  "WB-HED-SVMCM-002": {
    schemeId: "WB-HED-SVMCM-002",
    trackingMechanism: {
      isSupported: true,
      portalName: "SVMCM Higher Education Portal",
      portalUrl: "https://svmcm.wbhed.gov.in/",
      referenceIdentifierName: "SVMCM Application ID (e.g. WB...)",
      instructions:
        "Log in with your Applicant ID and password on svmcm.wbhed.gov.in to check real-time verification stages from Institution to Directorate level.",
    },
    documents: [
      {
        id: "wb-svmcm-doc-1",
        name: "Marksheet of Last Qualifying Examination (Both Sides)",
        categoryType: "education",
        categoryLabel: "Educational Marksheet",
        mandatory: true,
        whyRequired: "Verifies academic merit threshold (typically 60%+ in Madhyamik, HS, or Degree exam depending on course).",
        issuingAuthority: "Recognized Board (WBBSE, WBCHSE, CBSE, ICSE) or State/Central University",
        whereToObtain: "School/College examination office; digital verified copy via DigiLocker.",
        needsRenewal: "Fresh marksheet required each year for annual renewal.",
        alternatives: "DigiLocker digitally signed marksheet or provisional marksheet certified by Head of Institution.",
        officialFormatNotes: "Both front and back sides showing total marks, grading scale, and signatures must be scanned clearly in PDF format under 400KB.",
      },
      {
        id: "wb-svmcm-doc-2",
        name: "Family Income Certificate (Authorized Administrative Authority)",
        categoryType: "income",
        categoryLabel: "Income Certificate",
        mandatory: true,
        whyRequired: "Confirms family income does not exceed ₹2,50,000 per annum.",
        issuingAuthority: "BDO / SDO / Joint BDO / Municipal Commissioner / Executive Officer (Panchayat Pradhan alone is NOT valid)",
        whereToObtain: "Apply via West Bengal e-District portal (edistrict.wb.gov.in) or visit local BDO/Municipal office.",
        needsRenewal: "Must be issued within the current calendar year / financial year.",
        alternatives: "Salary certificate from employer for salaried employees; Form 16 / ITR acknowledgment where accepted.",
        officialFormatNotes: "Must be in the prescribed SVMCM format and issued by an officer not below rank of Joint BDO / Deputy Magistrate.",
      },
      {
        id: "wb-svmcm-doc-3",
        name: "Current Course Admission Receipt & Fee Slip",
        categoryType: "education",
        categoryLabel: "Educational Proof",
        mandatory: true,
        whyRequired: "Proves active enrollment in Higher Secondary, Undergraduate, Postgraduate, Diploma, or Technical course in West Bengal.",
        issuingAuthority: "College / University / Polytechnic Institute Registrar or Cash Section",
        whereToObtain: "Issued upon fee payment during college/university semester admission.",
        needsRenewal: "Fresh admission/semester receipt needed for each renewal year.",
        alternatives: "Bonafide student certificate issued by the Head of Institution showing course name and academic year.",
        officialFormatNotes: "Must clearly display student name, roll/application number, session year, and fee amount.",
      },
      {
        id: "wb-svmcm-doc-4",
        name: "Domicile Certificate / West Bengal Residence Proof",
        categoryType: "address",
        categoryLabel: "Address & Domicile Proof",
        mandatory: true,
        whyRequired: "Establishes permanent residency in West Bengal as required under state scholarship rules.",
        issuingAuthority: "Competent Authority (Aadhaar / Voter ID / Ration Card / SDO Domicile Certificate)",
        whereToObtain: "Local revenue authority, Municipal office, or BDO.",
        needsRenewal: "Permanent; no renewal required.",
        alternatives: "Aadhaar Card, Voter ID (EPIC), Passport, or Digital Ration Card in applicant's name.",
        officialFormatNotes: "Address on document must correspond to West Bengal address entered in the portal.",
      },
      {
        id: "wb-svmcm-doc-5",
        name: "Student Single Bank Account Passbook Copy (Aadhaar Seeded)",
        categoryType: "bank",
        categoryLabel: "Bank Account Details",
        mandatory: true,
        whyRequired: "Direct transfer of monthly scholarship stipend (₹1,000 to ₹5,000+/mo).",
        issuingAuthority: "Scheduled Bank / Commercial Bank",
        whereToObtain: "Bank branch where student maintains single active account.",
        needsRenewal: "No renewal needed; keep account active and DBT-enabled.",
        alternatives: "Cancelled cheque leaf or printed statement with clear branch manager seal and signature.",
        officialFormatNotes: "First page showing Account Number, Account Holder Name, IFSC code, and MICR code.",
      },
      {
        id: "wb-svmcm-doc-6",
        name: "Recent Passport-Size Photograph & Signature Scan",
        categoryType: "photo",
        categoryLabel: "Photographs & Signature",
        mandatory: true,
        whyRequired: "Identity verification on digital scholarship identity card and college forwarding register.",
        issuingAuthority: "Self-provided",
        whereToObtain: "Photo studio / Digital scan.",
        needsRenewal: "Current photograph taken within past 6 months.",
        alternatives: "None; digital upload mandatory in JPG/PNG format.",
        officialFormatNotes: "Photo size 20KB–50KB; signature scan size 10KB–20KB per portal specification.",
      },
    ],
    walkthroughSteps: [
      {
        stepNumber: 1,
        title: "Check Eligibility",
        shortTitle: "1. Eligibility",
        description: "Ensure qualifying exam marks meet threshold (usually 60%+) and family annual income is at or below ₹2,50,000.",
        actionLabel: "Check SVMCM Eligibility",
        actionHref: "/eligibility?scheme=WB-HED-SVMCM-002",
        checkpointGuidance: "Confirm that you are not claiming another government scholarship (NSP, Aikyashree) for the same degree.",
        commonPitfall: "Applying for SVMCM when already enrolled under another state/central scholarship.",
      },
      {
        stepNumber: 2,
        title: "Prepare Required Documents",
        shortTitle: "2. Prepare Docs",
        description: "Scan marksheet (both sides), BDO income certificate, admission receipt, domicile proof, and bank passbook into individual PDFs under 400KB.",
        checkpointGuidance: "Ensure document text is sharp and readable; blurry scans cause immediate rejection.",
        commonPitfall: "Uploading a Panchayat Pradhan income certificate instead of BDO/SDO authority.",
      },
      {
        stepNumber: 3,
        title: "Visit the Official Application Portal",
        shortTitle: "3. Visit Portal",
        description: "Navigate to the official West Bengal Higher Education portal at svmcm.wbhed.gov.in during the open academic cycle.",
        actionLabel: "Visit Official SVMCM Portal",
        actionHref: "https://svmcm.wbhed.gov.in/",
        actionIsExternal: true,
        checkpointGuidance: "Select 'Fresh Registration' for new applicants or 'Renewal Application' for continuing students.",
        commonPitfall: "Registering on unofficial third-party portals or lookalike sites.",
      },
      {
        stepNumber: 4,
        title: "Complete the Application Profile",
        shortTitle: "4. Fill Profile",
        description: "Register with basic details to receive your 15-character Applicant ID. Log in and fill personal, family, and educational details.",
        checkpointGuidance: "Accurately select your Directorate (DPI, DTE, DSE, or DME) based on your course stream.",
        commonPitfall: "Selecting the wrong Directorate (e.g. General Degree instead of Technical Education).",
      },
      {
        stepNumber: 5,
        title: "Submit Required Documents Online",
        shortTitle: "5. Upload & Submit",
        description: "Upload all scanned PDFs in the document upload section and click 'Submit Application'. Lock your profile to finalize.",
        checkpointGuidance: "Review uploaded files before clicking final lock.",
        commonPitfall: "Leaving profile in draft status without final submission.",
      },
      {
        stepNumber: 6,
        title: "Save Application Reference & Request Institutional Forwarding",
        shortTitle: "6. Save Reference",
        description: "Download the filled application form PDF and submit a physical copy to your College/University Scholarship Nodal Officer for verification.",
        checkpointGuidance: "Record your SVMCM Applicant ID and password safely.",
        commonPitfall: "Not submitting physical copy to college; institutional forwarding is mandatory.",
      },
      {
        stepNumber: 7,
        title: "Track Status on Official Portal",
        shortTitle: "7. Track Status",
        description: "Check online status regularly as it progresses: 'Submitted' -> 'Verified by HOI' -> 'Recommended by DI' -> 'Sanctioned' -> 'Disbursed'.",
        actionLabel: "Track SVMCM Status",
        actionHref: "https://svmcm.wbhed.gov.in/",
        actionIsExternal: true,
        checkpointGuidance: "Look out for defect resubmission notices requiring updated marksheet re-upload.",
        commonPitfall: "Ignoring portal SMS alerts regarding bank IFSC or document rejection.",
      },
    ],
  },
};

// Generic standard 7-step walkthrough tailored for any scheme
export function getStandardWalkthrough(scheme: Scheme): ApplicationWalkthroughStep[] {
  const isOnline = Boolean(scheme.official_url);
  const portalName = scheme.official_url ? scheme.official_source : "Local Administrative Office / BSK";

  return [
    {
      stepNumber: 1,
      title: "Check Eligibility",
      shortTitle: "1. Eligibility",
      description: `Verify that you meet age, income (${scheme.income_requirement_text}), state domicile (${scheme.state_coverage}), and category requirements for ${scheme.name}.`,
      actionLabel: `Check Eligibility for ${scheme.name}`,
      actionHref: `/eligibility?scheme=${encodeURIComponent(scheme.scheme_id)}`,
      checkpointGuidance: `Review target beneficiaries: ${scheme.target_beneficiaries.join(", ")}.`,
      commonPitfall: "Proceeding with application preparation without verifying specific income or age criteria.",
    },
    {
      stepNumber: 2,
      title: "Prepare Required Documents",
      shortTitle: "2. Prepare Docs",
      description: `Gather and verify all mandatory certificates required by ${scheme.department}: identity, address, income, bank details, and scheme-specific proofs.`,
      checkpointGuidance: "Ensure name and date of birth match across identity, address, and bank passbook records.",
      commonPitfall: "Submitting expired income certificates or joint bank accounts that fail DBT verification.",
    },
    {
      stepNumber: 3,
      title: isOnline
        ? "Visit the Official Application Portal"
        : "Visit Authorized Facilitation Centre / Office",
      shortTitle: isOnline ? "3. Visit Portal" : "3. Visit Office",
      description: isOnline
        ? `Open the verified government portal for ${scheme.name} (${portalName}) to access the active application form.`
        : `Visit your local Block Development Office (BDO), Municipal Corporation office, or Bangla Sahayata Kendra (BSK) to collect the official application form.`,
      actionLabel: scheme.official_url
        ? "Visit Official Application Portal"
        : "Find Nearest Service Centre",
      actionHref: scheme.official_url || "/services",
      actionIsExternal: Boolean(scheme.official_url),
      checkpointGuidance: isOnline
        ? "Verify portal URL ends with .gov.in or .nic.in before entering any details."
        : "Collect free official application forms; never pay touts or private intermediaries for blank forms.",
      commonPitfall: isOnline
        ? "Entering personal details on unverified third-party blogs or ad-supported websites."
        : "Visiting outside official public dealing hours (typically 10:30 AM to 4:00 PM on working weekdays).",
    },
    {
      stepNumber: 4,
      title: "Complete the Application Form",
      shortTitle: "4. Fill Form",
      description: `Accurately fill applicant details, family background, demographic particulars, and Aadhaar-seeded bank account details as instructed in the official circular.`,
      checkpointGuidance: "Review every field against your physical supporting certificates.",
      commonPitfall: "Spelling discrepancies between applicant name and bank account holder name.",
    },
    {
      stepNumber: 5,
      title: "Submit Required Documents & Information",
      shortTitle: "5. Submit Info",
      description: isOnline
        ? `Upload clear scanned copies of supporting documents in the official portal and click final submit.`
        : `Submit physical self-attested document copies along with the filled form at the designated government counter.`,
      checkpointGuidance: "Always confirm that final submission is locked and not left in draft status.",
      commonPitfall: "Uploading blurry or cropped scans where certificate numbers or issuing seals are cut off.",
    },
    {
      stepNumber: 6,
      title: "Save Application Reference & Acknowledgement",
      shortTitle: "6. Save Reference",
      description: `Collect and safely store your official Application ID, Acknowledgement Receipt Number, or Challan reference.`,
      checkpointGuidance: "Record the reference number in your GovtConnect citizen dashboard or phone notes.",
      commonPitfall: "Closing browser or leaving counter without taking a physical/digital acknowledgement receipt.",
    },
    {
      stepNumber: 7,
      title: "Track Status Where Officially Supported",
      shortTitle: "7. Track Status",
      description: isOnline
        ? `Use your Application Reference ID on the official portal to track field verification, approval, and DBT sanction.`
        : `Check application status at your local BDO / Municipal office or BSK desk using your acknowledgement receipt.`,
      actionLabel: scheme.official_url ? "Track on Official Portal" : undefined,
      actionHref: scheme.official_url || undefined,
      actionIsExternal: Boolean(scheme.official_url),
      checkpointGuidance: "Respond promptly if an official deficiency or document resubmission alert is sent to your mobile.",
      commonPitfall: "Failing to check status before annual fiscal cutoffs, leading to expired application cycles.",
    },
  ];
}

// Derive detailed document explanations from a scheme's required_documents list
export function getDetailedDocumentsForScheme(scheme: Scheme): DocumentDetailedExplanation[] {
  // Check if hand-curated rich metadata exists
  const curated = SCHEME_ASSISTANT_DATA[scheme.scheme_id];
  if (curated) {
    return curated.documents;
  }

  // Derive rich explanations for all documents on the scheme
  return scheme.required_documents.map((doc, idx) => {
    const lower = doc.name.toLowerCase();
    let categoryType: DocumentCategoryType = "scheme_specific";
    let categoryLabel = "Scheme-Specific Document";
    let whyRequired = `Required by ${scheme.department} to substantiate official eligibility conditions for ${scheme.name}.`;
    let whereToObtain = `Contact ${doc.issuingAuthority} or visit your nearest citizen facilitation centre.`;
    let needsRenewal = "Consult official scheme guidelines; certificates are typically valid for 1 year or permanent.";
    let alternatives = "Refer to scheme circular for officially accepted substitutes or gazetted attestations.";

    if (lower.includes("aadhaar") || lower.includes("identity") || lower.includes("epic") || lower.includes("voter") || lower.includes("pan") || lower.includes("age")) {
      categoryType = "identity";
      categoryLabel = "Identity & Age Proof";
      whyRequired = "Establishes legal identity, correct name spelling, and age eligibility.";
      whereToObtain = "Aadhaar Seva Kendra, Election Commission of India (voters.eci.gov.in), or Birth Registrar.";
      needsRenewal = "No renewal required; update biometric/address details if outdated.";
      alternatives = "Passport, Voter ID (EPIC), Driving Licence, or Birth Certificate.";
    } else if (lower.includes("residence") || lower.includes("domicile") || lower.includes("address") || lower.includes("ration")) {
      categoryType = "address";
      categoryLabel = "Address & Domicile Proof";
      whyRequired = `Proves residency within ${scheme.state_coverage} as mandated by state/district guidelines.`;
      whereToObtain = "State e-District portal, Sub-Divisional Officer (SDO), or Food & Supplies Department.";
      needsRenewal = "Valid for lifetime unless you relocate to a new address or state.";
      alternatives = "Digital Ration Card, Electricity/Utility Bill, Bank Passbook, or SDO Domicile Certificate.";
    } else if (lower.includes("income") || lower.includes("bpl") || lower.includes("secc")) {
      categoryType = "income";
      categoryLabel = "Income Certificate";
      whyRequired = `Verifies family annual income meets scheme threshold: ${scheme.income_requirement_text}.`;
      whereToObtain = "Block Development Officer (BDO), Sub-Divisional Officer (SDO), or Municipal Executive Officer.";
      needsRenewal = "Yes. Income certificates are typically valid for 6 to 12 months (current financial year).";
      alternatives = "ITR acknowledgment, Form 16 (for salaried households), or BPL / Antyodaya ration card where accepted.";
    } else if (lower.includes("caste") || lower.includes("sc") || lower.includes("st") || lower.includes("obc")) {
      categoryType = "caste";
      categoryLabel = "Caste Certificate";
      whyRequired = "Substantiates social category for benefits or quota allocations.";
      whereToObtain = "Sub-Divisional Officer (SDO) / Backward Classes Welfare Department.";
      needsRenewal = "SC and ST certificates are valid for life. OBC Non-Creamy Layer (NCL) typically requires annual financial-year renewal.";
      alternatives = "Digitally verified caste certificate from state backward classes portal.";
    } else if (lower.includes("disability") || lower.includes("udid")) {
      categoryType = "disability";
      categoryLabel = "Disability Certificate";
      whyRequired = "Certifies 40% or above benchmark disability assessed by an authorized medical board.";
      whereToObtain = "District Hospital Medical Board or Swavlamban Portal (swavlambancard.gov.in).";
      needsRenewal = "Permanent disability cards do not expire; temporary disability certificates require periodic medical re-assessment.";
      alternatives = "Digital UDID card / Swavlamban e-certificate.";
    } else if (lower.includes("mark") || lower.includes("admission") || lower.includes("education") || lower.includes("school") || lower.includes("degree")) {
      categoryType = "education";
      categoryLabel = "Educational Marksheet / Receipt";
      whyRequired = "Validates academic merit, qualifying examination percentage, or active institution enrollment.";
      whereToObtain = "School, College, University, or Examination Board; digitally authentic copy via DigiLocker.";
      needsRenewal = "Fresh marksheet / admission fee receipt required for each new academic session.";
      alternatives = "DigiLocker verified digital marksheet or Head of Institution Bonafide Certificate.";
    } else if (lower.includes("bank") || lower.includes("passbook") || lower.includes("account")) {
      categoryType = "bank";
      categoryLabel = "Bank Account Details";
      whyRequired = "Required for Direct Benefit Transfer (DBT) disbursement into beneficiary account.";
      whereToObtain = "Bank branch where account is maintained.";
      needsRenewal = "No renewal required; account must remain active with Aadhaar NPCI seeding.";
      alternatives = "Cancelled cheque leaf with printed name and IFSC, or official bank statement with branch manager seal.";
    } else if (lower.includes("photo")) {
      categoryType = "photo";
      categoryLabel = "Passport Photograph";
      whyRequired = "Affixed to application form and uploaded to portal database for identity verification.";
      whereToObtain = "Self-provided recent passport photograph.";
      needsRenewal = "Taken within the last 3 to 6 months.";
      alternatives = "Digital colour photo scan in JPG/PNG format.";
    }

    return {
      id: `derived-doc-${scheme.scheme_id}-${idx}`,
      name: doc.name,
      categoryType,
      categoryLabel,
      mandatory: doc.mandatory,
      whyRequired: doc.notes ? `${whyRequired} Note: ${doc.notes}` : whyRequired,
      issuingAuthority: doc.issuingAuthority,
      whereToObtain,
      needsRenewal,
      alternatives,
      officialFormatNotes: doc.notes || "Must be clean, legible, and self-attested where officially demanded.",
    };
  });
}

export function getSchemeAssistantData(scheme: Scheme): SchemeDocumentAssistantData {
  const curated = SCHEME_ASSISTANT_DATA[scheme.scheme_id];
  if (curated) {
    return curated;
  }

  const isOnline = Boolean(scheme.official_url);
  return {
    schemeId: scheme.scheme_id,
    documents: getDetailedDocumentsForScheme(scheme),
    walkthroughSteps: getStandardWalkthrough(scheme),
    trackingMechanism: {
      isSupported: isOnline,
      portalName: scheme.official_url ? scheme.official_source : "Local Administrative Office / BSK",
      portalUrl: scheme.official_url,
      referenceIdentifierName: "Application Acknowledgement / Form Reference Number",
      instructions: isOnline
        ? `Visit ${scheme.official_url} to check your application status using the acknowledgement number.`
        : "Inquire at your local government office or Bangla Sahayata Kendra with your counter-signed receipt.",
    },
  };
}

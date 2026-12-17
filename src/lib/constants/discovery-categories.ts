import type {
  CategorySubcategory,
  DiscoveryCategory,
  Scheme,
} from "@/lib/types";

export type SeedDiscoveryCategory = Omit<
  DiscoveryCategory,
  "id" | "created_at" | "updated_at"
>;

export const SEED_DISCOVERY_CATEGORIES: SeedDiscoveryCategory[] = [
  {
    slug: "students-education",
    legacy_slug: "scholarships",
    title: "Students and Education",
    short_title: "Students & Education",
    description:
      "School, college, university merit-cum-means scholarships, subsidized education loans, hostel maintenance, and competitive exam coaching aid.",
    intro:
      "Discover Central and State scholarships, interest-subsidized student credit, and post-matric maintenance allowances designed to help learners continue schooling and higher studies without financial interruption.",
    overview:
      "Education support schemes in India operate through both State portals (such as West Bengal's SVMCM and Student Credit Card) and the National Scholarship Portal (NSP). Depending on your current academic stage, family income ceiling, and category, support may come as an annual grant, monthly maintenance stipend, tuition reimbursement, or state-guaranteed education loan.",
    audience: "School students (Class 8–12), college/university learners, ITI/diploma & PhD aspirants",
    icon_name: "GraduationCap",
    illustration_key: "students",
    subcategories: [
      {
        slug: "school-scholarships",
        title: "School scholarships",
        description: "Incentives and stipends for students enrolled in Classes 8 to 12.",
        keywords: ["school", "class viii", "class 10", "class 11", "higher secondary", "k1"],
      },
      {
        slug: "college-scholarships",
        title: "College scholarships",
        description: "Undergraduate degree, engineering, medical, and polytechnic support.",
        keywords: ["college", "ug", "undergraduate", "polytechnic", "engineering", "medical", "post-matric"],
      },
      {
        slug: "higher-education",
        title: "Higher education",
        description: "Postgraduate, doctoral (PhD), and research maintenance fellowships.",
        keywords: ["postgraduate", "pg", "phd", "higher education", "k3", "university"],
      },
      {
        slug: "education-loans",
        title: "Education loans",
        description: "State-guaranteed subsidized credit for tuition, equipment, and fees.",
        keywords: ["loan", "credit", "credit card", "guarantor", "interest"],
      },
      {
        slug: "hostel-assistance",
        title: "Hostel assistance",
        description: "Residential allowance, hosteller maintenance slabs, and accommodation aid.",
        keywords: ["hostel", "hosteller", "maintenance allowance", "boarding"],
      },
      {
        slug: "competitive-examinations",
        title: "Competitive examinations",
        description: "Coaching and exam preparation financing for national and state tests.",
        keywords: ["competitive", "coaching", "exam", "aspirants"],
      },
    ],
    available_benefits: [
      "Annual school & college cash stipends based on qualifying examination marks",
      "Compulsory tuition fee reimbursement and monthly maintenance allowances via NSP",
      "State-guaranteed education loans up to ₹10,00,000 for Indian or overseas study",
      "Conditional grants supporting uninterrupted education for adolescent schoolgirls",
    ],
    eligibility_conditions: [
      "Active full-time enrollment in a recognized school, college, university, ITI, or coaching institute",
      "Family annual income within the specific scheme cap (commonly ₹1,20,000 to ₹2,50,000 for scholarships; higher/flexible for loans)",
      "State domicile requirements (e.g., 10-year WB residency for Student Credit Card) and minimum qualifying marks where applicable",
      "One-Time Registration (OTR) and DBT-seeded bank account in the student's name",
    ],
    financial_assistance_summary:
      "Ranges from ₹1,000/month–₹5,000+/month scholarship stipends and ₹25,000 one-time grants up to ₹10,00,000 subsidized education loans.",
    essential_documents: [
      "Previous qualifying examination marksheets",
      "Institutional admission receipt / bonafide enrollment certificate",
      "Family income certificate from BDO / SDO / Municipal authority",
      "Single-holder DBT bank passbook & residence/domicile proof",
    ],
    faqs: [
      {
        question: "Can I apply for two government scholarships at the same time?",
        answer:
          "Most State and Central scholarships (such as SVMCM and NSP Post-Matric schemes) prohibit receiving two major scholarships simultaneously for the same academic course. However, subsidized education loans may have separate rules—always check the scheme circular.",
      },
      {
        question: "Are minority or SC/ST students directed to different portals?",
        answer:
          "Often yes. For example, in West Bengal, minority students typically apply via WBMDFC / Aikyashree portals while Central Post-Matric SC/ST/OBC schemes route through scholarships.gov.in (NSP) or state portals like Oasis.",
      },
      {
        question: "Do I need Aadhaar to browse eligibility on GovtConnect?",
        answer:
          "No. You can explore every scholarship and check eligibility criteria without entering Aadhaar or sensitive IDs. Official government portals handle identity verification separately when you apply.",
      },
    ],
    related_slugs: ["women-girls", "youth-employment", "skill-development", "economically-weaker-sections"],
    match_rules: {
      schemeCategories: ["scholarships"],
      keywords: ["student", "scholarship", "education", "kanyashree", "coaching"],
    },
    sort_order: 1,
    is_active: true,
  },
  {
    slug: "women-girls",
    legacy_slug: "women-child",
    title: "Women and Girls",
    short_title: "Women & Girls",
    description:
      "Monthly financial empowerment grants, girl child education incentives, marriage support, entrepreneurship credit, and maternal welfare.",
    intro:
      "Explore public benefits focused on women's financial autonomy, girls' continued schooling, maternity care, and women-led household or enterprise initiatives.",
    overview:
      "Welfare initiatives for women and girls span life stages—from adolescent schooling scholarships (Kanyashree) and adult marriage assistance (Rupashree) to monthly household DBT transfers (Annapurna Bhandar) and family health smart cards issued in the eldest woman head's name.",
    audience: "Adolescent girls, female students, adult women heads of household, mothers, women entrepreneurs",
    icon_name: "HeartHandshake",
    illustration_key: "women",
    subcategories: [
      {
        slug: "financial-assistance",
        title: "Financial assistance",
        description: "Monthly basic income DBT and one-time marriage or household grants.",
        keywords: ["monthly dbt", "annapurna bhandar", "lakshmir bhandar", "rupashree", "grant", "financial"],
      },
      {
        slug: "girl-child-welfare",
        title: "Girl child welfare",
        description: "Conditional transfers encouraging secondary education and delaying early marriage.",
        keywords: ["girl", "adolescent", "kanyashree", "unmarried", "k1", "k2"],
      },
      {
        slug: "maternity-support",
        title: "Maternity support",
        description: "Cashless institutional healthcare, maternity cover, and maternal nutrition pathways.",
        keywords: ["maternity", "pregnant", "mother", "health", "hospitalization"],
      },
      {
        slug: "women-entrepreneurship",
        title: "Women entrepreneurship",
        description: "Micro-enterprise loans, SHG revolving grants, and ward-level livelihood support.",
        keywords: ["entrepreneur", "mudra", "micro", "shg", "self-help", "business"],
      },
      {
        slug: "education",
        title: "Education",
        description: "Scholarships and student loans accessible to female learners.",
        keywords: ["scholarship", "student", "education", "college", "school"],
      },
      {
        slug: "safety-and-protection",
        title: "Safety and protection",
        description: "One-stop crisis assistance, legal aid, and institutional protection cells.",
        keywords: ["safety", "protection", "shelter", "helpline", "women cell"],
      },
    ],
    available_benefits: [
      "Monthly Direct Benefit Transfer (DBT) support for adult women residents",
      "Annual school scholarships and ₹25,000 milestone grants for girls completing age 18",
      "One-time ₹25,000 marriage assistance for economically eligible families",
      "Collateral-free micro-enterprise loans and self-help group livelihood support",
    ],
    eligibility_conditions: [
      "Age brackets differ strictly by scheme (e.g., 13–19 for Kanyashree, 18+ for Rupashree, 25–60 for Annapurna Bhandar)",
      "Active single-holder bank account in the applicant's own name for Direct Benefit Transfer",
      "State residency and exclusion checks (permanent government/PSU employees are commonly excluded from cash grants)",
      "Family income threshold where specified (e.g., ₹1,20,000–₹1,50,000/year)",
    ],
    financial_assistance_summary:
      "Includes monthly DBT household transfers, ₹1,000/year to ₹25,000 one-time milestone grants, and micro-enterprise loans up to ₹10,00,000.",
    essential_documents: [
      "Age proof & state residence verification",
      "Single-holder bank passbook linked for DBT",
      "Swasthya Sathi card or family ration card (where applicable)",
      "Caste certificate (if claiming enhanced SC/ST slab rates) or income declaration",
    ],
    faqs: [
      {
        question: "Why do women's schemes have strict age cutoffs?",
        answer:
          "Each scheme targets a specific milestone—adolescent schooling (13–19), marriage grant (18+ prior to ceremony), or adult household support (25–60). Checking exact age limits prevents wasted applications.",
      },
      {
        question: "Is a joint bank account accepted for DBT women's schemes?",
        answer:
          "Usually no. Most DBT schemes like Kanyashree, Rupashree, and Annapurna Bhandar require a single-holder bank account strictly in the beneficiary woman's own name.",
      },
    ],
    related_slugs: ["children-families", "students-education", "entrepreneurs-msme", "social-welfare"],
    match_rules: {
      schemeCategories: ["women-child"],
      keywords: ["women", "female", "girl", "annapurna", "lakshmir", "kanyashree", "rupashree", "eldest female"],
    },
    sort_order: 2,
    is_active: true,
  },
  {
    slug: "men",
    legacy_slug: null,
    title: "Men",
    short_title: "Men",
    description:
      "Employment training, agricultural income transfers, student scholarships, micro-enterprise credit, housing, and senior citizen pensions open to men.",
    intro:
      "Explore Central and State schemes accessible to male students, farmers, workers, entrepreneurs, and senior citizens across India.",
    overview:
      "While many programs are universal across genders, male citizens frequently qualify under farmer income support (PM-KISAN, Krishak Bandhu), youth skill certification (PMKVY 4.0), micro-enterprise loans (PMMY MUDRA), higher education scholarships (SVMCM, NSP), housing subsidies, and old-age social security pensions.",
    audience: "Male students, farmers, job seekers, self-employed workers, and senior citizens",
    icon_name: "Users",
    illustration_key: "men",
    subcategories: [
      {
        slug: "employment-livelihood",
        title: "Employment & livelihood",
        description: "Skill training, wage employment, and urban livelihood support.",
        keywords: ["skill", "employment", "pmkvy", "livelihood", "training"],
      },
      {
        slug: "farmer-agricultural-support",
        title: "Farmer & agricultural support",
        description: "Annual direct crop-cycle income support and farmer life assurance.",
        keywords: ["farmer", "kisan", "krishak", "agriculture", "land"],
      },
      {
        slug: "education-scholarships",
        title: "Scholarships & student loans",
        description: "Merit scholarships and education credit for male learners.",
        keywords: ["student", "scholarship", "credit card", "post-matric"],
      },
      {
        slug: "micro-enterprise-credit",
        title: "Micro-enterprise & MSME loans",
        description: "Institutional Shishu, Kishore, and Tarun credit up to ₹10 lakh.",
        keywords: ["mudra", "loan", "enterprise", "business", "self-employed"],
      },
      {
        slug: "pensions-healthcare",
        title: "Healthcare & senior pensions",
        description: "Cashless family hospitalization cover and old-age pension aid.",
        keywords: ["pension", "health", "ayushman", "swasthya", "ignoaps"],
      },
    ],
    available_benefits: [
      "Direct agricultural income transfers (₹6,000/year Central + State schemes)",
      "Free NSQF-aligned skill training and certification under PMKVY 4.0",
      "Repayable micro-business credit up to ₹10,00,000 via MUDRA banks",
      "Merit-cum-means scholarships, student credit cards, and old-age pensions (60+)",
    ],
    eligibility_conditions: [
      "Schemes in this module allow male applicants (excluding female-only conditional grants)",
      "Specific rules depend on occupation (student, recorded farmer, small entrepreneur) or age (60+ for pensions)",
      "Income limits, BPL status, or non-taxpayer exclusions apply per individual scheme circular",
    ],
    financial_assistance_summary:
      "Covers ₹6,000–₹10,000/year farmer support, ₹1,000–₹5,000/month student stipends, ₹5,00,000 health assurance, and ₹10,00,000 credit limits.",
    essential_documents: [
      "Government photo ID & state residence proof",
      "Land records (RoR/Parcha) for farmer schemes or Udyam/project plan for MSME loans",
      "Income certificate / BPL card / academic marksheets as relevant",
      "DBT-enabled personal bank passbook",
    ],
    faqs: [
      {
        question: "Why does this page exclude schemes like Annapurna Bhandar or Kanyashree?",
        answer:
          "Those schemes have strict statutory eligibility restricted to female applicants. GovtConnect filters them out here so male citizens only see schemes they can actually qualify for.",
      },
      {
        question: "Can men apply as co-borrowers or primary applicants for Swasthya Sathi?",
        answer:
          "Yes, male family members are covered as beneficiaries under family health cards like Swasthya Sathi and AB-PMJAY, even when smart cards are issued in the eldest woman member's name.",
      },
    ],
    related_slugs: ["youth-employment", "farmers-agriculture", "entrepreneurs-msme", "skill-development"],
    match_rules: {
      excludeFemaleOnly: true,
      keywords: ["farmer", "skill", "mudra", "scholarship", "pension", "health", "housing"],
    },
    sort_order: 3,
    is_active: true,
  },
  {
    slug: "senior-citizens",
    legacy_slug: null,
    title: "Senior Citizens",
    short_title: "Senior Citizens",
    description:
      "Old-age monthly pensions, senior citizen health assurance (including 70+ Vaya Vandana coverage), and assistive disability support.",
    intro:
      "Find social security pensions, cashless hospitalization programs for older adults, and assistive care services for citizens aged 60 and above.",
    overview:
      "Support for senior citizens combines Central NSAP pensions (IGNOAPS), State social welfare top-ups, universal senior health protection for citizens aged 70+ under Ayushman Bharat Vaya Vandana, and mobility/assistive device programs through district medical boards.",
    audience: "Citizens aged 60 years and above, BPL elders, and senior citizens aged 70+",
    icon_name: "UserCheck",
    illustration_key: "seniors",
    subcategories: [
      {
        slug: "old-age-pensions",
        title: "Old-age monthly pensions",
        description: "Central NSAP and state social security pensions for seniors 60+.",
        keywords: ["pension", "ignoaps", "old age", "bpl"],
      },
      {
        slug: "senior-healthcare",
        title: "Senior healthcare cover",
        description: "Inpatient hospitalization assurance including 70+ Vaya Vandana expansion.",
        keywords: ["health", "70+", "vaya vandana", "swasthya", "hospitalization"],
      },
      {
        slug: "assistive-disability-aid",
        title: "Assistive & mobility aids",
        description: "Free hearing aids, walking aids, and UDID medical assessment.",
        keywords: ["assistive", "udid", "disability", "adip"],
      },
    ],
    available_benefits: [
      "Monthly Central + State old-age pension transfers (higher slab at age 80+)",
      "Up to ₹5,00,000/year cashless hospitalization cover (including 70+ Vaya Vandana expansion)",
      "Assistive aids and appliances where benchmark age-related disability applies",
    ],
    eligibility_conditions: [
      "Age 60+ for IGNOAPS pension (enhanced central rate at 80+); age 70+ for AB-PMJAY Vaya Vandana expansion",
      "BPL household status required for NSAP old-age pensions",
      "Active individual or joint bank/post-office account and annual life verification where mandated",
    ],
    financial_assistance_summary:
      "Monthly pension slabs (₹200–₹500 Central base + State top-ups) and up to ₹5,00,000/year cashless medical cover.",
    essential_documents: [
      "Age proof (Voter ID, Birth Certificate, or District Medical Age Certificate)",
      "BPL card or household income certificate (for NSAP pensions)",
      "Bank or Post Office passbook copy",
      "Ration card / residence proof for health card e-KYC",
    ],
    faqs: [
      {
        question: "Do citizens aged 70+ need BPL status for Ayushman Bharat Vaya Vandana?",
        answer:
          "Under the Vaya Vandana expansion guidelines, senior citizens aged 70+ have dedicated eligibility pathways regardless of income, subject to state integration and empaneled hospital availability.",
      },
      {
        question: "Where do senior citizens submit offline pension forms?",
        answer:
          "Applications are generally submitted via your Gram Panchayat, Municipality, Block Development Office (BDO), or District Social Welfare Office.",
      },
    ],
    related_slugs: ["healthcare-medical", "social-welfare", "persons-with-disabilities"],
    match_rules: {
      schemeCategories: ["senior-citizens"],
      minAgeFloor: 60,
      keywords: ["senior", "old age", "70+", "pension", "ignoaps", "vaya vandana"],
    },
    sort_order: 4,
    is_active: true,
  },
  {
    slug: "farmers-agriculture",
    legacy_slug: "farmers",
    title: "Farmers and Agriculture",
    short_title: "Farmers & Agriculture",
    description:
      "Crop-cycle income transfers, farmer family life assurance, agricultural credit, crop risk cover, and rural livelihood programs.",
    intro:
      "Browse Central and State farmer assistance schemes offering direct seasonal payouts, death/disability security, and institutional credit for cultivation.",
    overview:
      "Farmer welfare schemes in India pair Central income transfers like PM-KISAN (₹6,000/year across three installments) with state programs such as West Bengal's Krishak Bandhu (Natun), which covers both recorded landholders and registered Bargadars (sharecroppers) with Kharif/Rabi payouts and ₹2,00,000 family life assurance.",
    audience: "Small, marginal, landholding farmers, recorded patta holders & Bargadars (sharecroppers)",
    icon_name: "Sprout",
    illustration_key: "farmers",
    subcategories: [
      {
        slug: "income-assistance",
        title: "Income assistance",
        description: "Seasonal Kharif/Rabi and four-monthly DBT cash transfers.",
        keywords: ["installment", "kharif", "rabi", "krishak", "pm-kisan", "income support"],
      },
      {
        slug: "crop-insurance",
        title: "Crop insurance",
        description: "Yield-loss protection, natural calamity cover, and life assurance.",
        keywords: ["insurance", "death benefit", "crop", "assurance", "calamity"],
      },
      {
        slug: "agriculture-equipment",
        title: "Agriculture equipment",
        description: "Subsidized farm implements, allied machinery loans, and input support.",
        keywords: ["equipment", "machinery", "loan", "input", "mudra"],
      },
      {
        slug: "irrigation",
        title: "Irrigation",
        description: "Micro-irrigation, watershed, and water conservation subsidies.",
        keywords: ["irrigation", "water", "pump", "watershed"],
      },
      {
        slug: "agricultural-training",
        title: "Agricultural training",
        description: "Agri-skill workshops, Krishi Vigyan Kendra guidance, and rural skilling.",
        keywords: ["training", "skill", "krishi", "extension"],
      },
    ],
    available_benefits: [
      "₹6,000/year in three equal installments under Central PM-KISAN",
      "₹4,000–₹10,000/year proportionate crop-cycle support under West Bengal Krishak Bandhu",
      "₹2,00,000 one-time death benefit security for eligible farmers aged 18–60",
      "Allied agricultural micro-credit access via commercial and Gramin banks",
    ],
    eligibility_conditions: [
      "Cultivable agricultural land recorded in state land records (RoR / Parcha / Khatauni) or valid Bargadar/Patta status",
      "Mandatory e-KYC and NPCI/DBT-seeded bank account",
      "PM-KISAN excludes institutional landholders, income tax payers, and higher-grade employees",
    ],
    financial_assistance_summary:
      "Direct seasonal grants from ₹4,000 to ₹10,000/year (State) and ₹6,000/year (Central), plus ₹2,00,000 family life cover.",
    essential_documents: [
      "Updated Land Record (RoR / Parcha / Khatauni) or Bargadar document",
      "Voter ID (EPIC) & NPCI-seeded Bank Passbook",
      "e-KYC verification via CSC / PM-KISAN portal / Block Agriculture Office",
    ],
    faqs: [
      {
        question: "Are sharecroppers (Bargadars) eligible for farmer income schemes?",
        answer:
          "Under West Bengal's Krishak Bandhu (Natun), recorded Bargadars with valid official documents can apply, whereas Central PM-KISAN requires recorded land ownership.",
      },
      {
        question: "Can a farmer receive both PM-KISAN and Krishak Bandhu?",
        answer:
          "Yes, they are separate Central and State programs with independent eligibility checks and separate registration portals.",
      },
    ],
    related_slugs: ["rural-development", "economically-weaker-sections", "entrepreneurs-msme"],
    match_rules: {
      schemeCategories: ["farmers"],
      keywords: ["farmer", "agricult", "kisan", "krishak", "crop", "bargadar"],
    },
    sort_order: 5,
    is_active: true,
  },
  {
    slug: "youth-employment",
    legacy_slug: "employment-skills",
    title: "Youth and Employment",
    short_title: "Youth & Employment",
    description:
      "Vocational skill certification, job placement linkages, youth self-employment loans, and competitive coaching support.",
    intro:
      "Connect with government-backed skill development programs, placement-linked training batches, and collateral-free starter loans for young job seekers.",
    overview:
      "Employment schemes help young adults transition from schooling into formal trades or self-employment. Key offerings include free NSQF-certified training under PMKVY 4.0, micro-enterprise credit under PMMY MUDRA (Shishu, Kishore, Tarun), and municipal self-help livelihood programs.",
    audience: "Unemployed youth, first-time job seekers, ITI/school dropouts, and young graduates",
    icon_name: "Briefcase",
    illustration_key: "youth",
    subcategories: [
      {
        slug: "skill-certification",
        title: "Free skill certification",
        description: "NSQF short-term training and Recognition of Prior Learning (RPL).",
        keywords: ["pmkvy", "skill", "certification", "training"],
      },
      {
        slug: "self-employment-loans",
        title: "Self-employment & MSME loans",
        description: "Business startup and expansion credit without third-party collateral.",
        keywords: ["mudra", "loan", "credit", "enterprise", "self-employed"],
      },
      {
        slug: "urban-livelihood",
        title: "Urban & municipal livelihood",
        description: "Ward-level SHG livelihood and local employment assistance.",
        keywords: ["municipal", "urban", "livelihood", "shg", "kolkata"],
      },
    ],
    available_benefits: [
      "Zero-fee technical and vocational training with nationally recognized certification",
      "Institutional business loans up to ₹10,00,000+ under Shishu, Kishore, and Tarun slabs",
      "Education & competitive exam coaching credit up to ₹10,00,000 in West Bengal",
    ],
    eligibility_conditions: [
      "Typically aged 15–45 for PMKVY skilling and 18+ for institutional enterprise credit",
      "Clear distinction between free training programs (no direct cash salary) and repayable business loans",
      "Basic educational prerequisite or business project plan depending on scheme track",
    ],
    financial_assistance_summary:
      "Free training & assessment fee coverage under PMKVY; credit facilities up to ₹10,00,000+ under MUDRA and Student Credit Card.",
    essential_documents: [
      "Identity, age, and address proof",
      "Educational marksheet or existing skill proof",
      "Simple project report / Udyam registration (for MUDRA business loans)",
    ],
    faqs: [
      {
        question: "Does PMKVY pay a monthly unemployment salary?",
        answer:
          "No. PMKVY covers free skill training, assessment, and certification costs. Travel or boarding assistance applies only in select special/residential batches—always verify before enrolling.",
      },
      {
        question: "Is MUDRA a free government grant?",
        answer:
          "No. Pradhan Mantri MUDRA Yojana provides repayable bank loans for income-generating non-farm enterprises, not free cash grants.",
      },
    ],
    related_slugs: ["skill-development", "entrepreneurs-msme", "students-education"],
    match_rules: {
      schemeCategories: ["employment-skills"],
      keywords: ["employment", "job", "youth", "yuva sathi", "allowance", "bharsha", "pmkvy", "mudra", "livelihood"],
    },
    sort_order: 6,
    is_active: true,
  },
  {
    slug: "healthcare-medical",
    legacy_slug: "healthcare",
    title: "Healthcare and Medical Assistance",
    short_title: "Healthcare & Medical",
    description:
      "Cashless secondary and tertiary hospitalization cover, family health assurance smart cards, and medical board assistance.",
    intro:
      "Explore public health insurance schemes covering inpatient surgery, diagnostics, pre-existing conditions, and senior citizen medical protection.",
    overview:
      "Public healthcare programs safeguard households against catastrophic hospitalization expenses. Citizens may qualify through Central Ayushman Bharat (PM-JAY) via SECC/Vaya Vandana 70+ criteria, or state health assurance cards such as West Bengal's Swasthya Sathi across empaneled public and private hospitals.",
    audience: "Families, economically vulnerable households, seniors 70+, and patients needing inpatient care",
    icon_name: "Stethoscope",
    illustration_key: "healthcare",
    subcategories: [
      {
        slug: "cashless-hospitalization",
        title: "Cashless hospitalization",
        description: "Paperless secondary and tertiary surgical and medical packages.",
        keywords: ["cashless", "hospitalization", "surgery", "empaneled"],
      },
      {
        slug: "state-health-cards",
        title: "State family health assurance",
        description: "Annual ₹5 lakh floater coverage for resident families (Swasthya Sathi).",
        keywords: ["swasthya sathi", "smart card", "floater", "west bengal"],
      },
      {
        slug: "senior-medical-cover",
        title: "Senior citizen medical cover",
        description: "Ayushman Vaya Vandana health assurance for citizens aged 70+.",
        keywords: ["70+", "vaya vandana", "pm-jay", "ayushman"],
      },
    ],
    available_benefits: [
      "Up to ₹5,00,000 per family per year cashless secondary & tertiary hospital cover",
      "Day-one pre-existing condition coverage per scheme package norms",
      "Assistive aids and specialist medical board certification under UDID/ADIP",
    ],
    eligibility_conditions: [
      "State residency (Swasthya Sathi) or SECC-2011 / Ration Card / 70+ criteria (AB-PMJAY)",
      "Not simultaneously claiming equivalent employer/government medical reimbursement where excluded",
      "Hospital empanelment status and package pre-authorization verified at Ayushman Mitra / Swasthya Sathi desk",
    ],
    financial_assistance_summary:
      "Up to ₹5,00,000 annual cashless family health protection per eligible household.",
    essential_documents: [
      "Family Ration Card / State Residence Proof",
      "Identity & age verification for biometric card issuance / e-KYC",
      "Form-B enrollment (for Swasthya Sathi camps / Duare Sarkar)",
    ],
    faqs: [
      {
        question: "Can I verify whether a private hospital accepts Swasthya Sathi or PM-JAY?",
        answer:
          "Yes—always confirm active hospital empanelment on the official Swasthya Sathi or NHA PM-JAY portal before planned admissions.",
      },
      {
        question: "Does health assurance pay cash directly to my bank account?",
        answer:
          "No. Coverage works cashlessly at empaneled hospitals by settling authorized treatment bills directly with the hospital.",
      },
    ],
    related_slugs: ["senior-citizens", "children-families", "persons-with-disabilities"],
    match_rules: {
      schemeCategories: ["healthcare"],
      keywords: ["health", "hospital", "medical", "swasthya", "ayushman", "pmjay"],
    },
    sort_order: 7,
    is_active: true,
  },
  {
    slug: "persons-with-disabilities",
    legacy_slug: "disability",
    title: "Persons with Disabilities",
    short_title: "Persons with Disabilities",
    description:
      "Unique Disability ID (UDID) certification, free assistive devices under ADIP, disability pensions, and relaxed scholarship ceilings.",
    intro:
      "Access pan-India UDID registration, free mobility and sensory aids, monthly disability pensions, and inclusive education scholarships.",
    overview:
      "Disability assistance ensures equal access to education, mobility, and monthly financial support. Key initiatives include the Central UDID & ADIP assistive devices program, dedicated National Scholarship Portal PwD sub-schemes, state Manabik pensions, and relaxed income/age rules inside state student schemes.",
    audience: "Persons with benchmark disabilities (40%+), PwD students, and caregivers",
    icon_name: "Accessibility",
    illustration_key: "disability",
    subcategories: [
      {
        slug: "udid-certification",
        title: "UDID certification",
        description: "Single national digital disability card via District Medical Boards.",
        keywords: ["udid", "certificate", "medical board"],
      },
      {
        slug: "assistive-devices",
        title: "Assistive devices & aids",
        description: "Tricycles, wheelchairs, hearing aids, and Braille/learning kits under ADIP.",
        keywords: ["adip", "assistive", "devices", "aids"],
      },
      {
        slug: "disability-pensions-scholarships",
        title: "Pensions & PwD scholarships",
        description: "Monthly state disability pensions and NSP PwD student maintenance.",
        keywords: ["pension", "manabik", "scholarship", "40%"],
      },
    ],
    available_benefits: [
      "Free assistive aids and appliances under Central ADIP guidelines",
      "Pan-India valid Unique Disability ID (UDID) card simplifying benefit verification",
      "Dedicated NSP Post-Matric scholarships and relaxed income limits (e.g., Kanyashree waiver)",
      "Monthly state pension pathways (such as Manabik Pension in West Bengal)",
    ],
    eligibility_conditions: [
      "Benchmark disability of 40% or above certified by a District Medical Board / UDID authority",
      "Family income criteria apply to ADIP free-aid slabs and state disability pensions",
    ],
    financial_assistance_summary:
      "Free assistive equipment subsidies, monthly state disability pensions (e.g., ₹1,000/month WB reference), and full tuition/maintenance scholarships.",
    essential_documents: [
      "Identity, address proof & passport photographs",
      "Existing Disability Certificate or Medical Board evaluation slot",
      "Family income certificate (for ADIP & state pension)",
    ],
    faqs: [
      {
        question: "Why should I apply for a UDID card first?",
        answer:
          "The Unique Disability ID replaces paper disability certificates with a verifiable national digital record accepted by scholarship portals, railways, banks, and state pension offices.",
      },
      {
        question: "What minimum disability percentage is normally required?",
        answer:
          "Most pension, ADIP assistive-aid, and PwD reservation schemes require a benchmark disability of 40% or more.",
      },
    ],
    related_slugs: ["senior-citizens", "healthcare-medical", "students-education", "social-welfare"],
    match_rules: {
      schemeCategories: ["disability"],
      keywords: ["disability", "pwd", "udid", "adip", "manabik", "40%"],
    },
    sort_order: 8,
    is_active: true,
  },
  {
    slug: "children-families",
    legacy_slug: null,
    title: "Children and Families",
    short_title: "Children & Families",
    description:
      "Family health floater cards, affordable pucca house grants, adolescent schooling transfers, and household financial protection.",
    intro:
      "Explore schemes supporting entire households—covering family healthcare, permanent housing, children's schooling continuity, and household food/income security.",
    overview:
      "Family-oriented government programs assess household-wide eligibility rather than single individuals. Highlights include ₹5,00,000 family health floater protection (Swasthya Sathi & AB-PMJAY), pucca home construction subsidies (PMAY), and school-to-college retention scholarships.",
    audience: "Parents, school-going children, low-income families, and multi-generational households",
    icon_name: "Users",
    illustration_key: "children",
    subcategories: [
      {
        slug: "family-health-cover",
        title: "Family healthcare cover",
        description: "Household-wide cashless hospital protection cards.",
        keywords: ["family", "health", "floater", "swasthya", "pmjay"],
      },
      {
        slug: "child-education-aid",
        title: "Child & adolescent education",
        description: "School retention grants and merit-cum-means student support.",
        keywords: ["school", "kanyashree", "svmcm", "student", "child"],
      },
      {
        slug: "family-housing-security",
        title: "Family housing & welfare",
        description: "Subsidized housing grants for families without a pucca house.",
        keywords: ["house", "pmay", "awas", "ration", "family"],
      },
    ],
    available_benefits: [
      "₹5,00,000/year family floater hospitalization insurance covering listed household members",
      "₹1,20,000–₹2,50,000 permanent house construction/upgradation subsidies",
      "School & adolescent conditional cash grants reducing household dropout pressure",
    ],
    eligibility_conditions: [
      "Valid household Ration Card / family membership record",
      "No prior pucca house ownership anywhere in India for PMAY family housing",
      "Income or SECC household criteria depending on the chosen program",
    ],
    financial_assistance_summary:
      "Family health assurance up to ₹5,00,000/year, housing grants up to ₹2,50,000, and annual student stipends.",
    essential_documents: [
      "Family Ration Card / household member list",
      "Residence & income certificate",
      "Birth certificates / school enrollment proofs for children",
    ],
    faqs: [
      {
        question: "Does every child need a separate health card under Swasthya Sathi?",
        answer:
          "No. Family floater cards cover all enrolled family members listed on the smart card record.",
      },
      {
        question: "Can a family apply for PMAY if one member already owns a pucca home?",
        answer:
          "No. PMAY guidelines require that no member of the applicant family owns a pucca house anywhere in India.",
      },
    ],
    related_slugs: ["women-girls", "housing-infrastructure", "healthcare-medical", "students-education"],
    match_rules: {
      maxAgeCeiling: 18,
      keywords: ["family", "families", "child", "children", "schoolgirls", "household", "ration"],
    },
    sort_order: 9,
    is_active: true,
  },
  {
    slug: "housing-infrastructure",
    legacy_slug: "housing-finance",
    title: "Housing and Infrastructure",
    short_title: "Housing & Infrastructure",
    description:
      "Rural and urban affordable housing construction grants, home interest subsidies, and municipal ward infrastructure/livelihood pilots.",
    intro:
      "Discover Central and State housing support schemes for building or upgrading permanent homes alongside urban municipal development programs.",
    overview:
      "Affordable housing support operates through Pradhan Mantri Awas Yojana (Urban via Municipalities/ULBs and Gramin via Gram Panchayats), complemented by local municipal and District Urban Development Agency (DUDA) neighborhood livelihood pilots.",
    audience: "Houseless families, kutcha-house residents, EWS/LIG urban & rural households",
    icon_name: "Home",
    illustration_key: "housing",
    subcategories: [
      {
        slug: "urban-housing",
        title: "Urban housing (PMAY-U)",
        description: "Beneficiary-led construction and urban affordable housing subsidies.",
        keywords: ["urban", "ulb", "blc", "municipal", "pmay"],
      },
      {
        slug: "rural-housing",
        title: "Rural housing (PMAY-G)",
        description: "Gram Panchayat / Awaas+ pucca house assistance in rural blocks.",
        keywords: ["rural", "gramin", "gram panchayat", "awaas"],
      },
      {
        slug: "ward-civic-programs",
        title: "Municipal & ward initiatives",
        description: "Local municipal ward development and DUDA livelihood pilots.",
        keywords: ["ward", "duda", "municipal", "kolkata"],
      },
    ],
    available_benefits: [
      "Direct housing construction grants/subsidies ranging from ₹1,20,000 to ₹2,50,000",
      "Urban municipal & DUDA self-help livelihood grants (subject to local sanction)",
    ],
    eligibility_conditions: [
      "Family must not own an existing pucca (permanent) house anywhere in India",
      "Inclusion in Gram Panchayat Awaas+ survey list (rural) or Municipal/ULB EWS-LIG survey (urban)",
      "Valid land document/patta required for Beneficiary-Led Construction (BLC)",
    ],
    financial_assistance_summary:
      "Housing grants/subsidies typically range between ₹1,20,000 (plain rural) and ₹2,50,000 (urban/hilly regions).",
    essential_documents: [
      "Self-declaration of no pucca house & family income proof",
      "Land ownership document / Patta (for BLC)",
      "Ration card & DBT bank passbook",
    ],
    faqs: [
      {
        question: "Where do I check if my family is on the PMAY survey list?",
        answer:
          "Rural residents can verify inclusion at their Gram Panchayat or AwaasSoft/PMAY-G portal; urban residents should check with their Municipality or Urban Local Body (ULB).",
      },
    ],
    related_slugs: ["rural-development", "economically-weaker-sections", "children-families"],
    match_rules: {
      schemeCategories: ["housing-finance"],
      keywords: ["housing", "awas", "pucca", "ulb", "duda", "municipal"],
    },
    sort_order: 10,
    is_active: true,
  },
  {
    slug: "entrepreneurs-msme",
    legacy_slug: null,
    title: "Entrepreneurs and Small Businesses",
    short_title: "Entrepreneurs & MSMEs",
    description:
      "Micro-enterprise loans under MUDRA, self-help group micro-grants, Udyam formalization, and vocational business training.",
    intro:
      "Access government-facilitated institutional credit, micro-enterprise working capital, and local livelihood grants for small traders, artisans, and startups.",
    overview:
      "Small business owners, shopkeepers, tailors, food vendors, and self-help groups can access collateral-free credit through Pradhan Mantri MUDRA Yojana (via commercial, RRB, and small finance banks on JanSamarth), supported by PMKVY technical certification and local urban livelihood initiatives.",
    audience: "Micro-entrepreneurs, street/shop vendors, artisans, SHGs, and small service businesses",
    icon_name: "Store",
    illustration_key: "entrepreneurs",
    subcategories: [
      {
        slug: "micro-loans",
        title: "Micro-enterprise loans",
        description: "Shishu, Kishore, and Tarun business credit up to ₹10 lakh+.",
        keywords: ["mudra", "loan", "credit", "bank", "jansamarth"],
      },
      {
        slug: "shg-ward-grants",
        title: "SHG & local livelihood grants",
        description: "Municipal and district self-help group micro-enterprise support.",
        keywords: ["shg", "self-help", "micro-grant", "duda", "livelihood"],
      },
      {
        slug: "trade-skilling",
        title: "Trade & entrepreneurship skilling",
        description: "Certified vocational skills to launch independent services.",
        keywords: ["skill", "training", "pmkvy", "vocational"],
      },
    ],
    available_benefits: [
      "Collateral-free institutional business loans up to ₹10,00,000+ (Shishu/Kishore/Tarun)",
      "Free vocational certification for independent trades & service businesses",
      "Municipal ward-level self-help micro-enterprise support where active",
    ],
    eligibility_conditions: [
      "Non-farm income-generating small business, manufacturing, trading, or service enterprise",
      "Satisfactory bank KYC and non-defaulter credit history (for MUDRA loans)",
      "Important: MUDRA loans are repayable bank credit, not interest-free grants",
    ],
    financial_assistance_summary:
      "Institutional business credit up to ₹10,00,000+ via participating banks and JanSamarth portal.",
    essential_documents: [
      "Identity, address & Udyam Registration / business proof",
      "Simple project report or machinery/inventory quotation",
      "6-month bank account statement",
    ],
    faqs: [
      {
        question: "Do I need collateral or third-party security for a MUDRA loan?",
        answer:
          "Micro-enterprise loans under MUDRA are generally structured as collateral-free credit under CGTMSE guarantee guidelines, though the bank evaluates business viability and KYC.",
      },
    ],
    related_slugs: ["youth-employment", "skill-development", "women-girls"],
    match_rules: {
      keywords: ["mudra", "enterprise", "business", "self-employed", "shg", "micro-grant", "udyam"],
    },
    sort_order: 11,
    is_active: true,
  },
  {
    slug: "economically-weaker-sections",
    legacy_slug: null,
    title: "Economically Weaker Sections",
    short_title: "Economically Weaker Sections",
    description:
      "Income-targeted scholarships, BPL/AAY pensions, free healthcare protection, marriage grants, and subsidized housing for low-income families.",
    intro:
      "Find schemes built specifically for BPL, AAY, EWS, and low-income households with clear annual income ceilings and fee waivers.",
    overview:
      "Income-targeted welfare ensures families below specific annual thresholds (such as ₹1,20,000, ₹1,50,000, ₹2,50,000, or BPL/SECC status) receive direct scholarships, pensions, inpatient medical assurance, and permanent home grants.",
    audience: "EWS, BPL, AAY, and low-income families earning under ₹2.5L–₹8L/year",
    icon_name: "Wallet",
    illustration_key: "ews",
    subcategories: [
      {
        slug: "bpl-pensions",
        title: "BPL & AAY pensions",
        description: "Old-age and disability security for verified BPL households.",
        keywords: ["bpl", "pension", "ignoaps", "old age"],
      },
      {
        slug: "income-capped-scholarships",
        title: "Income-capped scholarships",
        description: "Merit-cum-means and post-matric scholarships for families under ₹2.5L.",
        keywords: ["2,50,000", "1,20,000", "scholarship", "svmcm", "post-matric"],
      },
      {
        slug: "ews-housing-health",
        title: "EWS housing & healthcare",
        description: "Affordable pucca house subsidies and SECC health assurance.",
        keywords: ["housing", "pmay", "secc", "health", "ews"],
      },
    ],
    available_benefits: [
      "Merit-cum-means & post-matric scholarships for households earning ≤ ₹2,50,000/year",
      "₹1,20,000–₹2,50,000 EWS/LIG housing construction subsidies",
      "₹25,000 marriage assistance (family income ≤ ₹1,50,000) & BPL pensions",
      "₹5,00,000/year SECC-linked cashless hospitalization coverage",
    ],
    eligibility_conditions: [
      "Valid Income Certificate issued by BDO, SDO, Tahsildar, or Municipal authority",
      "BPL card or SECC-2011 database inclusion where specifically mandated",
    ],
    financial_assistance_summary:
      "Spans ₹1,000–₹5,000/month stipends, ₹25,000 milestone grants, ₹2,50,000 housing aid, and ₹5,00,000 family health cover.",
    essential_documents: [
      "Official Family Income Certificate (issued within valid period)",
      "BPL Card / Ration Card (AAY / PHH / RKSY as applicable)",
      "Bank passbook & residence verification",
    ],
    faqs: [
      {
        question: "Who issues an acceptable Family Income Certificate?",
        answer:
          "Depending on your state and scheme, certificates are typically issued by the Block Development Officer (BDO), Sub-Divisional Officer (SDO), Tahsildar, or Municipal Commissioner—check each scheme's rules.",
      },
    ],
    related_slugs: ["social-welfare", "housing-infrastructure", "students-education", "children-families"],
    match_rules: {
      requireIncomeCap: true,
      keywords: ["bpl", "ews", "economically weaker", "secc", "low-income"],
    },
    sort_order: 12,
    is_active: true,
  },
  {
    slug: "skill-development",
    legacy_slug: null,
    title: "Skill Development",
    short_title: "Skill Development",
    description:
      "NSQF-aligned technical training, youth vocational certification, polytechnic/diploma credit, and urban self-help skilling.",
    intro:
      "Discover government-funded skill training batches, technical diploma financing, and urban livelihood upskilling across India.",
    overview:
      "Skill programs equip citizens with industry-recognized credentials without tuition barriers. Major channels include PMKVY 4.0 Skill India training centres, polytechnic/ITI funding through the WB Student Credit Card, and municipal livelihood training.",
    audience: "School/college youth, ITI/polytechnic learners, informal workers seeking certification",
    icon_name: "Wrench",
    illustration_key: "skills",
    subcategories: [
      {
        slug: "nsqf-short-term",
        title: "Short-term trade training",
        description: "Free PMKVY courses across healthcare, IT, retail, and construction trades.",
        keywords: ["pmkvy", "skill india", "training", "batch"],
      },
      {
        slug: "vocational-polytechnic",
        title: "Vocational & polytechnic education",
        description: "Scholarships and student credit for ITI, diploma, and technical tracks.",
        keywords: ["vocational", "polytechnic", "iti", "diploma", "credit card"],
      },
      {
        slug: "municipal-livelihood-skills",
        title: "Municipal & SHG upskilling",
        description: "Urban ward-level self-help livelihood and micro-trade support.",
        keywords: ["municipal", "duda", "shg", "livelihood"],
      },
    ],
    available_benefits: [
      "100% training and assessment fee coverage at certified Skill India centres",
      "Subsidized education credit for polytechnic, ITI, and recognized skill courses",
      "Monthly scholarships for technical/polytechnic students (SVMCM)",
    ],
    eligibility_conditions: [
      "Minimum age typically 15+ (PMKVY 15–45)",
      "Enrollment at an accredited Skill India / NSDC / recognized technical institution",
    ],
    financial_assistance_summary:
      "Free course fees & certification under PMKVY; ₹1,500+/month technical stipends or up to ₹10,00,000 course credit.",
    essential_documents: [
      "Identity & age proof",
      "Last school/board educational marksheet",
      "Bank passbook for verified stipend/loan accounts",
    ],
    faqs: [
      {
        question: "How do I find an accredited Skill India training centre near me?",
        answer:
          "Search on the official Skill India Digital Hub or visit your District Employment Exchange / Bangla Sahayata Kendra (BSK) listed in our Government Services directory.",
      },
    ],
    related_slugs: ["youth-employment", "entrepreneurs-msme", "students-education"],
    match_rules: {
      keywords: ["skill", "training", "vocational", "pmkvy", "iti", "polytechnic", "livelihood"],
    },
    sort_order: 13,
    is_active: true,
  },
  {
    slug: "social-welfare",
    legacy_slug: null,
    title: "Social Welfare",
    short_title: "Social Welfare",
    description:
      "Direct household social security pensions, women's autonomy grants, marriage assistance, and disability inclusion programs.",
    intro:
      "Explore foundational social security schemes designed to protect vulnerable citizens, elderly individuals, women, and persons with disabilities.",
    overview:
      "Social welfare programs provide predictable financial cushions against age, disability, and household vulnerability—spanning State DBT initiatives (Annapurna Bhandar, Rupashree, Kanyashree), Central NSAP old-age pensions (IGNOAPS), and UDID disability entitlements.",
    audience: "Elderly citizens, women, persons with disabilities, and socio-economically vulnerable households",
    icon_name: "ShieldCheck",
    illustration_key: "welfare",
    subcategories: [
      {
        slug: "monthly-social-security",
        title: "Monthly social security & pensions",
        description: "Ongoing DBT pensions for seniors, PwDs, and adult women.",
        keywords: ["pension", "annapurna", "lakshmir", "ignoaps", "monthly dbt"],
      },
      {
        slug: "family-milestone-grants",
        title: "Education & marriage grants",
        description: "One-time milestone grants for adult marriage and girls' schooling.",
        keywords: ["rupashree", "kanyashree", "marriage", "one-time"],
      },
      {
        slug: "disability-inclusion",
        title: "Disability inclusion & aids",
        description: "UDID cards and assistive devices via social welfare boards.",
        keywords: ["udid", "disability", "assistive"],
      },
    ],
    available_benefits: [
      "Ongoing monthly DBT transfers for women (Annapurna Bhandar) & senior citizens (IGNOAPS)",
      "₹25,000 one-time grants under Kanyashree (K2) and Rupashree Prakalpa",
      "Assistive aids and state disability pension pathways via UDID",
    ],
    eligibility_conditions: [
      "Age, residency, and income rules vary by social welfare scheme",
      "Mandatory DBT-linked personal bank or post office account",
    ],
    financial_assistance_summary:
      "Monthly social security allowances plus ₹25,000 one-time milestone grants.",
    essential_documents: [
      "Identity, age & state domicile proof",
      "Income / BPL / SC-ST / Disability certificate where relevant",
      "Single-holder bank/post office passbook",
    ],
    faqs: [
      {
        question: "Where can citizens get help filling social welfare forms offline?",
        answer:
          "You can visit District Social Welfare Offices, Block Development Offices (BDOs), Duare Sarkar camps, or Bangla Sahayata Kendras (BSKs) at zero fee.",
      },
    ],
    related_slugs: ["economically-weaker-sections", "senior-citizens", "women-girls", "persons-with-disabilities"],
    match_rules: {
      schemeCategories: ["women-child", "senior-citizens", "disability"],
      keywords: ["social welfare", "pension", "dbt", "grant"],
    },
    sort_order: 14,
    is_active: true,
  },
  {
    slug: "rural-development",
    legacy_slug: null,
    title: "Rural Development",
    short_title: "Rural Development",
    description:
      "Rural housing (PMAY-Gramin), farmer crop-cycle transfers, Gram Panchayat social pensions, and village-level service facilitation.",
    intro:
      "Discover schemes administered through Gram Panchayats, Block Development Offices, and Krishi Bhawans to support rural households and farmers.",
    overview:
      "Rural development schemes strengthen village livelihoods and household security through agricultural cash transfers (PM-KISAN & Krishak Bandhu), rural pucca housing construction (PMAY-Gramin), and NSAP rural old-age pensions routed through Gram Panchayats and Block offices.",
    audience: "Rural households, village farmers, sharecroppers, and Gram Panchayat residents",
    icon_name: "Trees",
    illustration_key: "rural",
    subcategories: [
      {
        slug: "rural-farmer-transfers",
        title: "Rural farmer transfers",
        description: "Seasonal crop support delivered through Block Agriculture Offices.",
        keywords: ["farmer", "krishak", "pm-kisan", "land", "bargadar"],
      },
      {
        slug: "rural-housing-gramin",
        title: "Rural housing (PMAY-G)",
        description: "Permanent housing construction grants via Gram Panchayat / Awaas+.",
        keywords: ["gramin", "gram panchayat", "pmay", "pucca house"],
      },
      {
        slug: "panchayat-pensions",
        title: "Gram Panchayat social pensions",
        description: "Ministry of Rural Development NSAP pensions for rural elders.",
        keywords: ["rural development", "nsap", "ignoaps", "panchayat"],
      },
    ],
    available_benefits: [
      "Rural housing grants (₹1,20,000–₹1,30,000 plain/hilly PMAY-Gramin reference)",
      "Direct farmer cash transfers & ₹2,00,000 family life assurance",
      "Rural old-age pensions administered by Ministry of Rural Development (NSAP)",
    ],
    eligibility_conditions: [
      "Rural residence under Gram Panchayat / Block Development jurisdiction",
      "Awaas+ / SECC / BPL / recorded cultivable land status per respective scheme",
    ],
    financial_assistance_summary:
      "Combines ₹4,000–₹10,000/year farmer assistance, ₹1,20,000+ rural housing grants, and monthly NSAP pensions.",
    essential_documents: [
      "Gram Panchayat / BDO residence & income verification",
      "Land RoR (Parcha) or Bargadar record / Awaas+ listing",
      "Bank / Post Office passbook",
    ],
    faqs: [
      {
        question: "Who verifies rural scheme applications?",
        answer:
          "Verification typically happens at the Gram Panchayat, Block Agriculture Office (ADA), or Block Development Office (BDO) level.",
      },
    ],
    related_slugs: ["farmers-agriculture", "housing-infrastructure", "economically-weaker-sections"],
    match_rules: {
      keywords: ["rural", "gramin", "gram panchayat", "bdo", "krishak", "pm-kisan"],
    },
    sort_order: 15,
    is_active: true,
  },
];

export function matchSchemesToCategory(
  schemes: Scheme[],
  category: DiscoveryCategory,
  subcategorySlug?: string | null
): Scheme[] {
  const rules = category.match_rules || {};
  const allowedCats = new Set(rules.schemeCategories || []);
  const keywords = (rules.keywords || []).map((k) => k.toLowerCase());

  let matched = schemes.filter((s) => {
    if (rules.excludeFemaleOnly && s.gender_requirement === "Female") {
      return false;
    }
    if (rules.gender && rules.gender !== "Any") {
      if (s.gender_requirement !== "Any" && s.gender_requirement !== rules.gender) {
        return false;
      }
    }

    // Explicit category match
    if (allowedCats.has(s.category)) {
      return true;
    }
    if (s.category === category.slug || (category.legacy_slug && s.category === category.legacy_slug)) {
      return true;
    }

    // Age-rule match (e.g. Senior Citizens 60+ or Children & Families <=18)
    if (rules.minAgeFloor !== undefined) {
      if (s.min_age !== null && s.min_age >= rules.minAgeFloor) return true;
      if (
        s.target_beneficiaries.some((b) => b.toLowerCase().includes("senior") || b.includes("70+"))
      ) {
        return true;
      }
    }
    if (rules.maxAgeCeiling !== undefined) {
      if (
        s.max_age !== null &&
        s.max_age <= 25 &&
        s.min_age !== null &&
        s.min_age <= rules.maxAgeCeiling
      ) {
        return true;
      }
    }

    // Income-cap match (EWS)
    if (rules.requireIncomeCap) {
      const incLower = s.income_requirement_text.toLowerCase();
      if (
        s.income_limit_inr !== null ||
        incLower.includes("bpl") ||
        incLower.includes("secc") ||
        incLower.includes("ews")
      ) {
        return true;
      }
    }

    // Keyword match across scheme content
    if (keywords.length > 0) {
      const hay = [
        s.name,
        s.description,
        s.department,
        s.district_coverage,
        s.income_requirement_text,
        s.occupation_requirement,
        ...s.target_beneficiaries,
        ...s.benefits,
        ...s.other_eligibility,
      ]
        .join(" ")
        .toLowerCase();

      if (keywords.some((kw) => hay.includes(kw))) {
        return true;
      }
    }

    return false;
  });

  if (subcategorySlug && subcategorySlug !== "all") {
    const sub: CategorySubcategory | undefined = category.subcategories.find(
      (sc) => sc.slug === subcategorySlug
    );
    if (sub && sub.keywords.length > 0) {
      const subKws = sub.keywords.map((k) => k.toLowerCase());
      matched = matched.filter((s) => {
        const hay = [
          s.name,
          s.description,
          s.department,
          s.financial_assistance,
          s.education_requirement,
          s.occupation_requirement,
          s.income_requirement_text,
          ...s.target_beneficiaries,
          ...s.benefits,
          ...s.other_eligibility,
        ]
          .join(" ")
          .toLowerCase();
        return subKws.some((kw) => hay.includes(kw));
      });
    }
  }

  return matched;
}

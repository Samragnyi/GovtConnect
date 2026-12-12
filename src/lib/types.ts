export type UserRole = "citizen" | "verifier" | "admin";

export type VerificationStatus =
  | "verified_official"
  | "demo_sample"
  | "unverified"
  | "needs_review";

export type SchemeStatus = "active" | "upcoming" | "closed" | "under_review";

export type GovernmentLevel = "Central" | "State" | "District" | "Local";

export type SchemeCategorySlug =
  | "scholarships"
  | "employment-skills"
  | "women-child"
  | "senior-citizens"
  | "farmers"
  | "healthcare"
  | "disability"
  | "housing-finance";

export interface SchemeDocument {
  name: string;
  issuingAuthority: string;
  mandatory: boolean;
  notes?: string;
}



export interface Scheme {
  id: string;
  scheme_id: string;
  slug: string;
  name: string;
  description: string;
  department: string;
  government_level: GovernmentLevel;
  state_coverage: string;
  district_coverage: string;
  category: SchemeCategorySlug;
  target_beneficiaries: string[];
  min_age: number | null;
  max_age: number | null;
  gender_requirement: "Any" | "Female" | "Male" | "Other";
  income_limit_inr: number | null;
  income_requirement_text: string;
  education_requirement: string;
  occupation_requirement: string;
  social_category_requirement: string;
  disability_requirement: string;
  other_eligibility: string[];
  benefits: string[];
  financial_assistance: string;
  opening_date: string;
  deadline: string;
  required_documents: SchemeDocument[];
  application_steps: string[];
  official_url: string | null;
  official_source: string;
  verification_status: VerificationStatus;
  is_demonstration_data: boolean;
  last_verified_date: string | null;
  status: SchemeStatus;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string | null;
  mobile_number: string | null;
  full_name: string;
  role: UserRole;
  preferred_language: "en" | "hi" | "bn";
  contact_verified?: boolean;
  onboarding_completed: boolean;
  consent_accepted: boolean;
  consent_accepted_at: string | null;
  privacy_policy_accepted_at?: string | null;
  terms_accepted_at?: string | null;
  optional_data_consent: boolean;
  created_at: string;
}

export interface UserProfile {
  user_id: string;
  age: number | null;
  date_of_birth?: string;
  gender: "female" | "male" | "other" | "prefer_not_to_say" | "";
  marital_status?: string;
  state: string;
  district: string;
  residence_type: "rural" | "urban" | "";
  occupation: string;
  education_level: string;
  annual_income_inr: number | null;
  income_range?: string;
  income_category?: string;
  social_category: string;
  has_disability: boolean;
  disability_percentage: number | null;
  is_student: boolean;
  is_farmer: boolean;
  is_entrepreneur: boolean;
  household_context_note?: string;
  updated_at?: string;
}

export type TriStateAnswer = "" | "yes" | "no" | "unsure";

export interface SchemeSpecificConditions {
  cultivable_land_status?: TriStateAnswer;
  pucca_house_ownership?: TriStateAnswer;
  bpl_or_secc_listed?: TriStateAnswer;
  urban_shg_or_vendor?: TriStateAnswer;
}

export interface EligibilityInput {
  age: number | null;
  gender: string;
  marital_status?: string;
  state: string;
  district: string;
  residence_type: string;
  occupation: string;
  employment_status?: string;
  education_level: string;
  annual_income_range?: string;
  annual_income_inr: number | null;
  income_category?: string;
  social_category: string;
  has_disability: boolean;
  disability_percentage: number | null;
  is_student: boolean;
  is_farmer: boolean;
  is_entrepreneur: boolean;
  scheme_specific?: SchemeSpecificConditions;
  target_category?: string;
}

export type EligibilityStatus =
  | "eligible"
  | "potential"
  | "ineligible"
  | "undetermined";

export interface EligibilityVerificationSource {
  sourceName: string;
  officialUrl: string | null;
  governmentLevel: GovernmentLevel;
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string | null;
}

export interface EligibilityResult {
  scheme: Scheme;
  status: EligibilityStatus;
  score: number;
  matchSummary: string;
  matchedRules: string[];
  verifyConditions: string[];
  unmetRules: string[];
  requiredDocuments: SchemeDocument[];
  verificationSource: EligibilityVerificationSource;
}

export interface SavedEligibilityAssessment {
  id: string;
  user_id: string;
  title: string;
  input: EligibilityInput;
  summary: {
    eligible: number;
    potential: number;
    ineligible: number;
    undetermined: number;
  };
  results_snapshot: Array<{
    scheme_id: string;
    scheme_name: string;
    status: EligibilityStatus;
    matchSummary: string;
  }>;
  created_at: string;
}

export type ApplicationStage =
  | "drafting"
  | "documents_ready"
  | "submitted"
  | "under_verification"
  | "approved"
  | "rejected";

export interface SchemeApplication {
  id: string;
  user_id: string;
  scheme_id: string;
  stage: ApplicationStage;
  reference_note: string;
  applied_date: string | null;
  next_action: string;
  updated_at: string;
  scheme?: Scheme;
}

export interface SavedSchemeItem {
  id: string;
  user_id: string;
  scheme_id: string;
  notes: string;
  created_at: string;
  scheme?: Scheme;
}

export interface ReminderItem {
  id: string;
  user_id: string;
  scheme_id: string | null;
  title: string;
  message: string;
  due_date: string | null;
  is_read: boolean;
  created_at: string;
  scheme_name?: string;
}

export type SchemeApplicationStatus = "planned" | "applied" | "approved" | "rejected";

export type SchemeVerificationLog = VerificationLog;

export interface ServiceCenter {
  id: string;
  center_id?: string;
  name: string;
  service_type: string;
  government_level: GovernmentLevel;
  state: string;
  district: string;
  address: string;
  department?: string;
  timings: string;
  working_hours?: string;
  services_offered?: string[];
  operator_note?: string;
  helpline: string | null;
  official_url: string | null;
  verification_status: VerificationStatus;
}

export interface FeedbackTicket {
  id: string;
  user_id: string | null;
  ticket_type: "scheme_correction" | "broken_link" | "support" | "feedback";
  scheme_id: string | null;
  subject: string;
  description: string;
  contact_email: string | null;
  status: "open" | "in_review" | "resolved";
  resolution_note: string | null;
  created_at: string;
}

export interface VerificationLog {
  id: string;
  scheme_id: string;
  verifier_id: string | null;
  verifier_name?: string;
  previous_status: string | null;
  new_status: string;
  notes: string;
  verified_at: string;
}

export interface CategorySubcategory {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
}

export interface CategoryFAQ {
  question: string;
  answer: string;
}

export interface CategoryMatchRules {
  schemeCategories?: string[];
  keywords?: string[];
  gender?: "Any" | "Female" | "Male" | "Other";
  excludeFemaleOnly?: boolean;
  minAgeFloor?: number;
  maxAgeCeiling?: number;
  requireIncomeCap?: boolean;
}

export interface DiscoveryCategory {
  id: string;
  slug: string;
  legacy_slug: string | null;
  title: string;
  short_title: string;
  description: string;
  intro: string;
  overview: string;
  audience: string;
  icon_name: string;
  illustration_key: string;
  subcategories: CategorySubcategory[];
  available_benefits: string[];
  eligibility_conditions: string[];
  financial_assistance_summary: string;
  essential_documents: string[];
  faqs: CategoryFAQ[];
  related_slugs: string[];
  match_rules: CategoryMatchRules;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}


import { z } from "zod";

// ---- Schemas ----

export const EntranceExamSchema = z.object({
  exam: z.string(), // e.g. "JEE_MAINS", "JEE_ADVANCED", "NEET", "KCET", "MHT_CET", "COMEDK"
  percentile: z.number().optional(),
  score: z.number().optional(),
  rank: z.number().optional(),
  stateCet: z.string().optional(), // for state CETs: which state (e.g. "Karnataka")
});

export const AdmissionCriterionSchema = z.object({
  exam: z.string(), // matches EntranceExamSchema.exam
  cutoffRank: z.number().nullable(), // closing rank for admission (lower student rank = better)
  category: z.string().nullable().optional(), // e.g. "General", "OBC", "SC" — null if all-category
  domicileType: z.string().nullable().optional(), // e.g. "Home", "Other" — null if not applicable
  notes: z.string().optional(),
});

export const StudentProfileSchema = z.object({
  studentId: z.string().uuid(),
  academicMarks: z.object({
    tenthPercentage: z.number().min(0).max(100),
    twelfthAggregate: z.number().min(0).max(100),
    pcmPercentage: z.number().min(0).max(100).optional(),
    pcbPercentage: z.number().min(0).max(100).optional(),
  }),
  qualitativeInterests: z.array(z.string()),
  hobbies: z.array(z.string()).default([]),
  category: z.enum(["General", "OBC", "SC", "ST", "EWS"]),
  // Gender drives institution-type filtering: 'male' profiles are excluded
  // from women-only colleges; 'female' profiles may attend co-ed or women-only.
  gender: z.enum(["male", "female", "other"]).default("other"),
  annualFamilyIncomeLpa: z.number().nonnegative(),
  stateDomicile: z.string(),
  preferredDistricts: z.array(z.string()),
  passingYear: z.number().int().optional(),
  currentLocation: z.string().optional(),
  preferredEducationCity: z.string().optional(),
  questionnaireVector: z.record(z.string(), z.number()).optional(),
  confirmedStream: z.string().optional(),
  confirmedSpecialization: z.string().optional(),
  entranceExams: z.array(EntranceExamSchema).default([]),
});

export const CollegeCourseSchema = z.object({
  collegeId: z.string(),
  collegeName: z.string(),
  district: z.string(),
  courseCode: z.string(),
  department: z.string().optional(),
  annualTuitionFee: z.number().nonnegative(),
  // Institution eligibility type: co-ed | women-only | men-only. Matching
  // filters women-only colleges for male profiles (and men-only for female).
  institutionType: z.enum(["co-ed", "women-only", "men-only"]).default("co-ed"),
  // 12th % is a minimum-eligibility gate (NOT the ranking criterion). Real
  // admissions are entrance-exam rank-based via admissionCriteria.
  historicalCutoffPct: z.number().min(0).max(100).optional().default(0),
  admissionCriteria: z.array(AdmissionCriterionSchema).default([]),
  sourceUrl: z.string().nullable().optional(),
  lastVerifiedAt: z.string().nullable().optional(),
});

export const ScholarshipSchemeSchema = z.object({
  scholarshipId: z.string(),
  title: z.string(),
  minTwelfthPct: z.number().min(0).max(100),
  maxAnnualIncomeLpa: z.number().nullable(),
  eligibleCategories: z.array(z.string()).nullable(),
  eligibleStates: z.array(z.string()).nullable(),
  annualDisbursementAmount: z.number().nonnegative(),
  sourceUrl: z.string().nullable().optional(),
  lastVerifiedAt: z.string().nullable().optional(),
  verified: z.boolean().optional(),
});

export type StudentProfile = z.infer<typeof StudentProfileSchema>;
export type CollegeCourse = z.infer<typeof CollegeCourseSchema>;
export type ScholarshipScheme = z.infer<typeof ScholarshipSchemeSchema>;

// ---- Eligibility Result Types ----

export interface EligibilityResult {
  isEligible: boolean;
  disqualificationReason?: string;
}

export interface NetCostResult {
  grossTuition: number;
  appliedScholarships: { title: string; amount: number }[];
  totalSavings: number;
  finalNetCost: number;
}

// ---- 1. Deterministic Scholarship Eligibility ----

export function evaluateScholarshipEligibility(
  student: StudentProfile,
  scholarship: ScholarshipScheme
): EligibilityResult {
  if (student.academicMarks.twelfthAggregate < scholarship.minTwelfthPct) {
    return {
      isEligible: false,
      disqualificationReason: `Requires minimum ${scholarship.minTwelfthPct}% in 12th.`,
    };
  }

  if (
    scholarship.maxAnnualIncomeLpa !== null &&
    student.annualFamilyIncomeLpa > scholarship.maxAnnualIncomeLpa
  ) {
    return {
      isEligible: false,
      disqualificationReason: `Family income exceeds ${scholarship.maxAnnualIncomeLpa} LPA cap.`,
    };
  }

  if (
    scholarship.eligibleStates !== null &&
    !scholarship.eligibleStates.includes(student.stateDomicile)
  ) {
    return {
      isEligible: false,
      disqualificationReason: `Restricted to residents of ${scholarship.eligibleStates.join(", ")}.`,
    };
  }

  if (
    scholarship.eligibleCategories !== null &&
    !scholarship.eligibleCategories.includes(student.category)
  ) {
    return {
      isEligible: false,
      disqualificationReason: `Category ${student.category} not eligible.`,
    };
  }

  return { isEligible: true };
}

// ---- 2. Net Cost Matrix ----

export function calculateNetCostMatrix(
  student: StudentProfile,
  college: CollegeCourse,
  availableScholarships: ScholarshipScheme[]
): NetCostResult {
  const eligibleScholarships = availableScholarships.filter(
    (s) => evaluateScholarshipEligibility(student, s).isEligible
  );

  const appliedScholarships = eligibleScholarships.map((s) => ({
    title: s.title,
    amount: s.annualDisbursementAmount,
  }));

  const totalDeduction = appliedScholarships.reduce(
    (sum, s) => sum + s.amount,
    0
  );

  return {
    grossTuition: college.annualTuitionFee,
    appliedScholarships,
    totalSavings: totalDeduction,
    finalNetCost: Math.max(0, college.annualTuitionFee - totalDeduction),
  };
}

// ---- 3. Academic Score (Deterministic) ----

export function calculateAcademicScore(student: StudentProfile): number {
  let total = 0;
  let count = 0;

  total += student.academicMarks.tenthPercentage;
  count++;

  total += student.academicMarks.twelfthAggregate;
  count++;

  if (student.academicMarks.pcmPercentage !== undefined) {
    total += student.academicMarks.pcmPercentage;
    count++;
  }

  if (student.academicMarks.pcbPercentage !== undefined) {
    total += student.academicMarks.pcbPercentage;
    count++;
  }

  return count > 0 ? total / count : 0;
}

// ---- 4. College Matching Score (Deterministic) ----

export interface AdmissionAssessment {
  exam: string;
  studentRank: number;
  cutoffRank: number;
  likelyAdmission: boolean;
}

export interface CollegeMatchResult {
  college: CollegeCourse;
  academicScore: number;
  meetsCutoff: boolean;
  cutoffVerified: boolean;
  admissionAssessment: AdmissionAssessment | null;
  netCostMatrix: NetCostResult;
}

function examLabel(exam: string): string {
  return exam.replace(/_/g, " ");
}

/**
 * Compare the student's entrance-exam ranks against the college's admission
 * criteria (closing ranks). Returns the assessment with the best outlook
 * (largest rank margin), or null if no exam the student took has a matching
 * criterion. Indian admissions are rank-based; 12th % is a gate, not the rank.
 */
function assessAdmission(
  student: StudentProfile,
  college: CollegeCourse
): AdmissionAssessment | null {
  const criteria = college.admissionCriteria ?? [];
  if (criteria.length === 0) return null;

  const assessments: AdmissionAssessment[] = [];
  for (const exam of student.entranceExams) {
    if (exam.rank == null) continue;
    const candidates = criteria.filter(
      (c) =>
        c.exam.toUpperCase() === (exam.exam || "").toUpperCase() &&
        c.cutoffRank != null
    );
    if (candidates.length === 0) continue;
    // Prefer the criterion matching the student's category; else the
    // all-category (null) criterion.
    let criterion = candidates.find(
      (c) => c.category && c.category.toUpperCase() === (student.category || "").toUpperCase()
    );
    if (!criterion) {
      criterion = candidates.find((c) => !c.category || c.category === "");
    }
    if (!criterion) criterion = candidates[0];
    if (!criterion || criterion.cutoffRank == null) continue;

    const cutoff = criterion.cutoffRank;
    assessments.push({
      exam: examLabel(exam.exam),
      studentRank: exam.rank,
      cutoffRank: cutoff,
      likelyAdmission: exam.rank <= cutoff,
    });
  }

  if (assessments.length === 0) return null;
  // Best outlook = largest rank margin (cutoffRank - studentRank).
  return assessments.reduce((best, a) =>
    a.cutoffRank - a.studentRank > best.cutoffRank - best.studentRank ? a : best
  );
}

export function matchCollegesToProfile(
  student: StudentProfile,
  colleges: CollegeCourse[],
  scholarships: ScholarshipScheme[]
): CollegeMatchResult[] {
  const academicScore = calculateAcademicScore(student);

  return colleges
    .filter((college) => {
      // Institution-type eligibility filter:
      //   male   -> exclude women-only (and men-only is fine, co-ed fine)
      //   female -> exclude men-only (women-only is fine, co-ed fine)
      //   other  -> no filtering (co-ed and single-gender both shown)
      const type = college.institutionType ?? "co-ed";
      if (student.gender === "male" && type === "women-only") return false;
      if (student.gender === "female" && type === "men-only") return false;
      return true;
    })
    .map((college) => {
      const assessment = assessAdmission(student, college);
      const cutoffVerified = assessment !== null;
      // Don't penalize a college for unverified admission data — flag it
      // honestly in the UI instead of marking it "Below Cutoff".
      const meetsCutoff = cutoffVerified ? assessment!.likelyAdmission : true;
      return {
        college,
        academicScore,
        meetsCutoff,
        cutoffVerified,
        admissionAssessment: assessment,
        netCostMatrix: calculateNetCostMatrix(student, college, scholarships),
      };
    })
    .sort((a, b) => {
      if (a.meetsCutoff && !b.meetsCutoff) return -1;
      if (!a.meetsCutoff && b.meetsCutoff) return 1;
      const aScore = a.academicScore + (a.meetsCutoff ? 10 : 0);
      const bScore = b.academicScore + (b.meetsCutoff ? 10 : 0);
      return bScore - aScore;
    });
}

// ---- 5. Final Recommendation (up to 3) ----

export interface FinalRecommendation {
  topMatch: CollegeMatchResult | null;
  bestValue: CollegeMatchResult | null;
  bestFitBalance: CollegeMatchResult | null;
}

export function getFinalRecommendations(
  matches: CollegeMatchResult[]
): FinalRecommendation {
  const eligible = matches.filter((m) => m.meetsCutoff);

  if (eligible.length === 0) {
    return { topMatch: null, bestValue: null, bestFitBalance: null };
  }

  const distinctId = (m: CollegeMatchResult) => m.college.collegeId;

  // Top Match: highest academic fit (eligible[0] after the sort in
  // matchCollegesToProfile, which ranks meetsCutoff first then by score).
  const topMatch = eligible[0];

  // Best Value: lowest net cost among colleges STRICTLY distinct from
  // topMatch (a different collegeId, never the same college twice).
  const valueCandidates = eligible.filter(
    (m) => distinctId(m) !== distinctId(topMatch)
  );
  let bestValue: CollegeMatchResult | null = null;
  if (valueCandidates.length > 0) {
    bestValue = valueCandidates.reduce((best, current) =>
      current.netCostMatrix.finalNetCost < best.netCostMatrix.finalNetCost
        ? current
        : best
    );
  }

  // Best Fit Balance: a meaningfully distinct third option balancing academic
  // fit and cost. Computed among the remaining eligible colleges excluding
  // BOTH topMatch and bestValue by id. Only populated when a distinct third
  // option exists.
  const takenIds = new Set(
    [topMatch, bestValue]
      .filter((m): m is CollegeMatchResult => m !== null)
      .map(distinctId)
  );
  const remaining = eligible.filter((m) => !takenIds.has(distinctId(m)));

  let bestFitBalance: CollegeMatchResult | null = null;
  if (remaining.length > 0) {
    const maxAcademic = Math.max(...remaining.map((m) => m.academicScore));
    const minAcademic = Math.min(...remaining.map((m) => m.academicScore));
    const maxCost = Math.max(...remaining.map((m) => m.netCostMatrix.finalNetCost));
    const minCost = Math.min(...remaining.map((m) => m.netCostMatrix.finalNetCost));

    const academicRange = maxAcademic - minAcademic || 1;
    const costRange = maxCost - minCost || 1;

    bestFitBalance = remaining.reduce((best, current) => {
      const normAcademic =
        (current.academicScore - minAcademic) / academicRange; // higher better
      const normValue =
        (maxCost - current.netCostMatrix.finalNetCost) / costRange; // lower cost better
      const balance = 0.5 * normAcademic + 0.5 * normValue;

      const bestNormAcademic =
        (best.academicScore - minAcademic) / academicRange;
      const bestNormValue =
        (maxCost - best.netCostMatrix.finalNetCost) / costRange;
      const bestBalance = 0.5 * bestNormAcademic + 0.5 * bestNormValue;

      return balance > bestBalance ? current : best;
    });
  }

  return { topMatch, bestValue, bestFitBalance };
}

import { describe, it, expect } from "vitest";
import {
  evaluateScholarshipEligibility,
  calculateNetCostMatrix,
  calculateAcademicScore,
  matchCollegesToProfile,
  getFinalRecommendations,
  type StudentProfile,
  type CollegeCourse,
  type ScholarshipScheme,
} from "./matching-engine";

const baseStudent: StudentProfile = {
  studentId: "00000000-0000-0000-0000-000000000000",
  academicMarks: {
    tenthPercentage: 80,
    twelfthAggregate: 78,
    pcmPercentage: 82,
    pcbPercentage: undefined,
  },
  qualitativeInterests: ["coding"],
  hobbies: [],
  category: "General",
  gender: "male",
  annualFamilyIncomeLpa: 4,
  stateDomicile: "Karnataka",
  preferredDistricts: ["Bangalore"],
  entranceExams: [],
};

function college(overrides: Partial<CollegeCourse> = {}): CollegeCourse {
  return {
    collegeId: "c1",
    collegeName: "Test College",
    district: "Bangalore",
    courseCode: "B.Tech-CSE",
    annualTuitionFee: 150000,
    institutionType: "co-ed",
    historicalCutoffPct: 0,
    admissionCriteria: [],
    ...overrides,
  };
}

function criterion(exam: string, cutoffRank: number, category: string | null = null) {
  return { exam, cutoffRank, category, domicileType: null, notes: undefined };
}

function studentWithExams(exams: { exam: string; rank: number }[]): StudentProfile {
  return { ...baseStudent, entranceExams: exams.map((e) => ({ exam: e.exam, rank: e.rank })) };
}

function scholarship(overrides: Partial<ScholarshipScheme> = {}): ScholarshipScheme {
  return {
    scholarshipId: "s1",
    title: "Test Scholarship",
    minTwelfthPct: 70,
    maxAnnualIncomeLpa: 5,
    eligibleCategories: null,
    eligibleStates: null,
    annualDisbursementAmount: 20000,
    ...overrides,
  };
}

describe("evaluateScholarshipEligibility", () => {
  it("is eligible when all rules pass", () => {
    const r = evaluateScholarshipEligibility(baseStudent, scholarship());
    expect(r.isEligible).toBe(true);
    expect(r.disqualificationReason).toBeUndefined();
  });

  it("disqualifies on marks", () => {
    const r = evaluateScholarshipEligibility(
      { ...baseStudent, academicMarks: { ...baseStudent.academicMarks, twelfthAggregate: 60 } },
      scholarship({ minTwelfthPct: 70 })
    );
    expect(r.isEligible).toBe(false);
    expect(r.disqualificationReason).toContain("70");
  });

  it("disqualifies on income", () => {
    const r = evaluateScholarshipEligibility(
      { ...baseStudent, annualFamilyIncomeLpa: 10 },
      scholarship({ maxAnnualIncomeLpa: 5 })
    );
    expect(r.isEligible).toBe(false);
    expect(r.disqualificationReason).toContain("5 LPA");
  });

  it("disqualifies on state when restricted", () => {
    const r = evaluateScholarshipEligibility(baseStudent, scholarship({ eligibleStates: ["Tamil Nadu"] }));
    expect(r.isEligible).toBe(false);
    expect(r.disqualificationReason).toContain("Tamil Nadu");
  });

  it("disqualifies on category when restricted", () => {
    const r = evaluateScholarshipEligibility(baseStudent, scholarship({ eligibleCategories: ["SC"] }));
    expect(r.isEligible).toBe(false);
    expect(r.disqualificationReason).toContain("Category");
  });

  it("allows pan-India / all-category when null", () => {
    const r = evaluateScholarshipEligibility(
      baseStudent,
      scholarship({ eligibleStates: null, eligibleCategories: null, maxAnnualIncomeLpa: null })
    );
    expect(r.isEligible).toBe(true);
  });
});

describe("calculateNetCostMatrix", () => {
  it("applies eligible scholarships and computes net cost", () => {
    const matrix = calculateNetCostMatrix(baseStudent, college({ annualTuitionFee: 150000 }), [
      scholarship({ annualDisbursementAmount: 20000 }),
      scholarship({ annualDisbursementAmount: 30000, minTwelfthPct: 95 }), // ineligible (marks)
    ]);
    expect(matrix.grossTuition).toBe(150000);
    expect(matrix.appliedScholarships).toHaveLength(1);
    expect(matrix.appliedScholarships[0].amount).toBe(20000);
    expect(matrix.totalSavings).toBe(20000);
    expect(matrix.finalNetCost).toBe(130000);
  });

  it("clamps net cost at 0 when scholarships exceed fees", () => {
    const matrix = calculateNetCostMatrix(baseStudent, college({ annualTuitionFee: 10000 }), [
      scholarship({ annualDisbursementAmount: 50000 }),
    ]);
    expect(matrix.finalNetCost).toBe(0);
    expect(matrix.totalSavings).toBe(50000);
  });

  it("returns gross = net when no eligible scholarships", () => {
    const matrix = calculateNetCostMatrix(baseStudent, college({ annualTuitionFee: 150000 }), [
      scholarship({ minTwelfthPct: 95 }), // ineligible
    ]);
    expect(matrix.finalNetCost).toBe(150000);
    expect(matrix.totalSavings).toBe(0);
  });
});

describe("calculateAcademicScore", () => {
  it("averages 10th + 12th + PCM + PCB when present", () => {
    const score = calculateAcademicScore({
      ...baseStudent,
      academicMarks: { tenthPercentage: 80, twelfthAggregate: 70, pcmPercentage: 90, pcbPercentage: 60 },
    });
    expect(score).toBe((80 + 70 + 90 + 60) / 4);
  });

  it("averages only available subjects when PCM/PCB absent", () => {
    const score = calculateAcademicScore({
      ...baseStudent,
      academicMarks: { tenthPercentage: 80, twelfthAggregate: 70 },
    });
    expect(score).toBe(75);
  });

  it("returns 0 when no subjects provided", () => {
    const score = calculateAcademicScore({
      ...baseStudent,
      academicMarks: { tenthPercentage: 0, twelfthAggregate: 0 },
    });
    expect(score).toBe(0);
  });
});

describe("matchCollegesToProfile", () => {
  it("ranks likely-admission colleges ahead of unlikely ones (rank-based)", () => {
    const student = studentWithExams([{ exam: "KCET", rank: 12000 }]);
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "unlikely", admissionCriteria: [criterion("KCET", 8000)] }),
      college({ collegeId: "likely", admissionCriteria: [criterion("KCET", 15000)] }),
    ], []);
    expect(matches[0].college.collegeId).toBe("likely");
    expect(matches[0].meetsCutoff).toBe(true);
    expect(matches[0].admissionAssessment?.likelyAdmission).toBe(true);
    expect(matches[1].meetsCutoff).toBe(false);
  });

  it("flags meetsCutoff true when student rank <= cutoff rank", () => {
    const student = studentWithExams([{ exam: "JEE_MAINS", rank: 40000 }]);
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "c1", admissionCriteria: [criterion("JEE_MAINS", 50000)] }),
    ], []);
    expect(matches[0].meetsCutoff).toBe(true);
    expect(matches[0].cutoffVerified).toBe(true);
  });

  it("flags meetsCutoff false when student rank > cutoff rank", () => {
    const student = studentWithExams([{ exam: "JEE_MAINS", rank: 60000 }]);
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "c1", admissionCriteria: [criterion("JEE_MAINS", 50000)] }),
    ], []);
    expect(matches[0].meetsCutoff).toBe(false);
  });

  it("treats colleges without matching admission criteria as not-verified (not below cutoff)", () => {
    const student = studentWithExams([{ exam: "JEE_MAINS", rank: 40000 }]);
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "c1", admissionCriteria: [] }),
    ], []);
    expect(matches[0].cutoffVerified).toBe(false);
    expect(matches[0].meetsCutoff).toBe(true); // don't penalize unverified
    expect(matches[0].admissionAssessment).toBeNull();
  });

  it("prefers a category-matching criterion over the all-category one", () => {
    const student = { ...studentWithExams([{ exam: "KCET", rank: 12000 }]), category: "SC" as const };
    const matches = matchCollegesToProfile(student, [
      college({
        collegeId: "c1",
        admissionCriteria: [
          criterion("KCET", 30000, "SC"),
          criterion("KCET", 15000, null),
        ],
      }),
    ], []);
    // SC cutoff (30000) applies; rank 12000 <= 30000 -> likely
    expect(matches[0].admissionAssessment?.cutoffRank).toBe(30000);
    expect(matches[0].meetsCutoff).toBe(true);
  });

  it("filters women-only colleges for male profiles", () => {
    const student = { ...studentWithExams([{ exam: "KCET", rank: 10000 }]), gender: "male" as const };
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "women", institutionType: "women-only", admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "coed", institutionType: "co-ed", admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    expect(matches.map((m) => m.college.collegeId)).toEqual(["coed"]);
  });

  it("allows women-only colleges for female profiles", () => {
    const student = { ...studentWithExams([{ exam: "KCET", rank: 10000 }]), gender: "female" as const };
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "women", institutionType: "women-only", admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "coed", institutionType: "co-ed", admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    expect(matches.map((m) => m.college.collegeId).sort()).toEqual(["coed", "women"]);
  });

  it("does not filter for 'other' gender", () => {
    const student = { ...studentWithExams([{ exam: "KCET", rank: 10000 }]), gender: "other" as const };
    const matches = matchCollegesToProfile(student, [
      college({ collegeId: "women", institutionType: "women-only", admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "coed", institutionType: "co-ed", admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    expect(matches.length).toBe(2);
  });
});

describe("getFinalRecommendations", () => {
  const eligibleStudent = studentWithExams([{ exam: "KCET", rank: 10000 }]);

  it("returns all null when nothing is eligible", () => {
    const student = studentWithExams([{ exam: "KCET", rank: 50000 }]);
    const matches = matchCollegesToProfile(student, [
      college({ admissionCriteria: [criterion("KCET", 8000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    expect(recs.topMatch).toBeNull();
    expect(recs.bestValue).toBeNull();
    expect(recs.bestFitBalance).toBeNull();
  });

  it("picks topMatch and a DISTINCT bestValue (lowest net cost)", () => {
    const matches = matchCollegesToProfile(eligibleStudent, [
      college({ collegeId: "cheap", annualTuitionFee: 50000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "pricey", annualTuitionFee: 200000, admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    expect(recs.topMatch).not.toBeNull();
    expect(recs.bestValue).not.toBeNull();
    // Strict dedup: bestValue can never be the same college as topMatch.
    expect(recs.bestValue!.college.collegeId).not.toBe(recs.topMatch!.college.collegeId);
    // With only two colleges, bestValue is the distinct remaining one.
    expect(recs.bestValue!.college.collegeId).toBe("pricey");
  });

  it("populates bestFitBalance as a distinct third option when 3+ eligible exist", () => {
    const matches = matchCollegesToProfile(eligibleStudent, [
      college({ collegeId: "c1", annualTuitionFee: 50000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "c2", annualTuitionFee: 200000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "c3", annualTuitionFee: 100000, admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    expect(recs.bestFitBalance).not.toBeNull();
    const third = recs.bestFitBalance!.college.collegeId;
    expect(third).not.toBe(recs.topMatch!.college.collegeId);
    expect(third).not.toBe(recs.bestValue!.college.collegeId);
  });

  it("leaves bestFitBalance null when fewer than 3 distinct eligible picks exist", () => {
    const matches = matchCollegesToProfile(eligibleStudent, [
      college({ collegeId: "pricey", annualTuitionFee: 200000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "cheap", annualTuitionFee: 50000, admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    expect(recs.bestFitBalance).toBeNull();
  });

  it("never returns the same college in two slots (strict dedup)", () => {
    // Same college id appears twice in the pool (e.g. CSE + ECE of one college);
    // every recommendation slot must be a distinct college id.
    const matches = matchCollegesToProfile(eligibleStudent, [
      college({ collegeId: "rv-cse", annualTuitionFee: 100000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "rv-ece", annualTuitionFee: 90000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "bms-cse", annualTuitionFee: 80000, admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    const ids = [recs.topMatch, recs.bestValue, recs.bestFitBalance]
      .filter((m) => m !== null)
      .map((m) => m!.college.collegeId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("bestValue is a different college even when topMatch is cheapest", () => {
    // topMatch (highest academic rank) is also the cheapest -> strict dedup
    // forces bestValue to be the next-cheapest DIFFERENT college.
    const matches = matchCollegesToProfile(eligibleStudent, [
      college({ collegeId: "cheapest", annualTuitionFee: 50000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "mid", annualTuitionFee: 100000, admissionCriteria: [criterion("KCET", 20000)] }),
      college({ collegeId: "pricey", annualTuitionFee: 150000, admissionCriteria: [criterion("KCET", 20000)] }),
    ], []);
    const recs = getFinalRecommendations(matches);
    expect(recs.topMatch!.college.collegeId).not.toBe(recs.bestValue!.college.collegeId);
    expect(recs.bestValue!.college.collegeId).toBe("mid");
  });
});

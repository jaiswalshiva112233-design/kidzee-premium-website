/** Public admissions information confirmed by the centre for the coming session. */
export const ADMISSIONS_SESSION = "2027–28";
export const ADMISSIONS_SESSION_UPDATED_AT = "2026-12-11T00:00:00+05:30";

export const preschoolProgrammeHours = {
  playgroup: "9:30 AM–12:30 PM",
  nursery: "9:30 AM–12:30 PM",
  juniorKg: "9:30 AM–1:00 PM",
  seniorKg: "9:30 AM–1:00 PM",
} as const;

export const preschoolHoursSummary =
  "Playgroup & Nursery: 9:30 AM–12:30 PM · Junior & Senior KG: 9:30 AM–1:00 PM";

export const earlyStartOffer = {
  title: "A gentle start. More time to settle in.",
  introduction:
    "Explore our early-start offer for eligible 2027–28 preschool admissions. Visit us to meet the teachers and discuss your child’s January start.",
  benefits: [
    {
      title: "30% Off Annual Charges",
      description: "An early-bird benefit for eligible preschool admissions to the 2027–28 session.",
    },
    {
      title: "Tuition Begins in March",
      description: "January 2027 starters have January and February to settle in, including children admitted in December 2026 for a January start.",
    },
    {
      title: "Summer Camp Included",
      description: "Included for eligible preschool enrolments. Our centre will share the camp dates and timings.",
    },
  ],
  disclaimer: "Terms and conditions apply.",
  terms: [
    "For eligible 2027–28 preschool admissions, subject to programme availability and confirmation by the centre. An enquiry does not reserve a place.",
    "30% Off Annual Charges applies to annual charges only. The admissions team will explain the applicable programme details during your visit.",
    "The January settling-in benefit is for children starting in January 2027, including admissions completed in December 2026 for a January start.",
    "January–February attendance follows centre working days, holidays and the child’s individual settling-in plan. Tuition Begins in March 2027.",
    "Summer Camp Included for eligible preschool enrolments under this offer. The centre will confirm camp dates and timings.",
    "These preschool benefits do not apply to daycare. Contact the admissions team to confirm eligibility and your child’s joining arrangements.",
  ],
} as const;

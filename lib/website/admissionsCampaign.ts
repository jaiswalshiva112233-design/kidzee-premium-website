export const ADMISSIONS_CAMPAIGN_SLUG = "preschool-admissions-dwarka-sector-12";
export const ADMISSIONS_CAMPAIGN_TITLE = "Preschool & Daycare 2027–28 | Kidzee Dwarka Sector 12";
export const ADMISSIONS_CAMPAIGN_DESCRIPTION = "Explore preschool and daycare at Kidzee, Dwarka Sector 12. Book a visit and ask about 30% off annual charges for eligible 2027–28 preschool places.";
export const ADMISSIONS_CAMPAIGN_IMAGE = "/images/landing/kidzee-creative-learning.jpg";

type AdmissionsQuery = Record<string, string | string[] | undefined>;
export type AdmissionsMessageTheme = "preschool" | "play-school";
export function getAdmissionsMessageTheme(query: AdmissionsQuery): AdmissionsMessageTheme {
  const intent = Array.isArray(query.intent) ? query.intent[0] : query.intent;
  return intent?.toLowerCase() === "play-school" ? "play-school" : "preschool";
}

export function getAdmissionsCampaignMetadata(query: AdmissionsQuery) {
  const { initialProgramme, initialEnquiryType } = getAdmissionsEnquiry(query);
  if (initialProgramme === "DAYCARE" || initialEnquiryType === "DAYCARE") {
    return {
      title: "Daycare in Dwarka Sector 12 | Kidzee · 12:30 PM–7 PM",
      description: "Explore daycare at Kidzee Sector 12B, Dwarka, Monday to Saturday from 12:30 PM to 7 PM. Discuss your child’s routine and book a centre visit.",
    };
  }
  return getAdmissionsMessageTheme(query) === "play-school" ? {
    title: "Play School in Dwarka Sector 12 | Kidzee Admissions 2027–28",
    description: "Looking for a play school near home in Dwarka? Visit Kidzee Sector 12B for Playgroup, Nursery and KG, ages 2–6. Preschool admissions 2027–28 are open.",
  } : {
    title: "Preschool in Dwarka Sector 12 | Kidzee Admissions 2027–28",
    description: "Explore Kidzee preschool in Dwarka Sector 12B for ages 2–6. Meet the teachers, see our real classrooms and discuss eligible 2027–28 admission benefits.",
  };
}

export function campaignPortraitUrl(source: string) {
  if (!source.startsWith("https://cdn.sanity.io/images/")) return source;
  const url = new URL(source);
  url.searchParams.set("w", "640");
  url.searchParams.set("fit", "max");
  url.searchParams.set("auto", "format");
  url.searchParams.set("q", "80");
  return url.toString();
}

export function getAdmissionsEnquiry(query: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] ?? "" : value ?? "").toUpperCase();
  const programme = first(query.programme);
  const enquiry = first(query.enquiry);
  const programmes = new Set(["PLAYGROUP", "NURSERY", "JUNIOR_KG", "SENIOR_KG", "DAYCARE"]);
  const enquiries = new Set(["ADMISSION", "SCHOOL_VISIT", "TRIAL", "DAYCARE", "CALLBACK"]);
  return { initialProgramme: programmes.has(programme) ? programme : "", initialEnquiryType: enquiry === "FEES" ? "CALLBACK" : enquiries.has(enquiry) ? enquiry : programme === "DAYCARE" ? "DAYCARE" : "SCHOOL_VISIT" };
}

export const admissionsCampaignFaqs = [
  { question: "How do I enquire about nursery or play school admission?", answer: "Send your name and mobile number or call Kidzee Sector 12B, Dwarka. Our centre team will discuss your child's age, explain Playgroup, Nursery or KG placement and arrange a school visit. Sending an enquiry does not reserve a seat; admission and availability are confirmed by the centre." },
  { preschoolOnly: true, question: "How does the January start work?", answer: "Eligible January 2027 starters can attend in January and February as they settle in. This includes admissions completed in December 2026 for a January start. Attendance follows centre working days, holidays and each child’s settling-in plan. Tuition Begins in March 2027. Preschool offer terms apply; daycare is excluded." },
  { preschoolOnly: true, question: "What is the Early Start Advantage?", answer: "For eligible 2027–28 preschool admissions: 30% Off Annual Charges, Tuition Begins in March for January 2027 starters, and Summer Camp Included. Programme availability and eligibility are confirmed by the centre. These benefits do not apply to daycare. See the preschool offer terms on this page." },
  { preschoolOnly: true, question: "Which enrolments include summer camp?", answer: "Summer camp is included for eligible 2027–28 preschool enrolments under the early-bird offer. The centre will confirm eligibility and share the camp dates and timings when the schedule is ready." },
  { question: "Can we visit before taking admission?", answer: "Yes. Send the short enquiry form and add a preferred date if you wish. Our team will call to confirm a convenient time so you can see the classrooms and play spaces, meet the team and discuss your child's needs." },
  { question: "Which class would suit my child?", answer: "Playgroup is generally for ages 2–3, Nursery for 3–4, Junior KG for 4–5 and Senior KG for 5–6. We also consider readiness and previous preschool experience. If you are unsure, leave the optional programme field at 'Please guide me'." },
  { question: "Which days do preschool classes run?", answer: "Preschool classes run Monday to Friday. Playgroup and Nursery run from 9:30 AM to 12:30 PM. Junior KG (LKG) and Senior KG (UKG) run from 9:30 AM to 1:00 PM. Our team will discuss your child's settling-in routine." },
  { question: "What time does daycare start?", answer: "Daycare runs from 12:30 PM to 7:00 PM, Monday to Saturday. Families can discuss after-preschool, selected-day, occasional or after-school care. The centre confirms age suitability, the routine and current availability." },
  { question: "Can we discuss meals and transport?", answer: "Vegetarian preschool breakfast is included. Talk to the admissions team about daycare lunch and evening snacks. Preschool transport is available on selected routes, subject to confirmation. Daycare transport is not available." },
  { question: "Who can collect my child from daycare?", answer: "Children are handed over to adults approved by the parent. Inform the centre in advance if a different approved adult will collect your child, and discuss the pickup process during your visit." },
  { question: "How can I discuss detailed programme information?", answer: "Contact the admissions team by phone or WhatsApp, or book a school visit. We will discuss your child's needs, programme options and the details relevant to your family directly." },
] as const;


/** A pipeline stage alone is not evidence of a completed admission. */
export function hasCompletedAdmission(enquiry: {
  status: string;
  admission?: {
    status: string;
    documentsComplete: boolean;
    studentId: string | null;
  } | null;
} | null | undefined) {
  return Boolean(
    enquiry?.status === "ADMITTED" &&
    enquiry.admission?.status === "CONFIRMED" &&
    enquiry.admission.documentsComplete &&
    enquiry.admission.studentId,
  );
}

export const completedAdmissionSelect = {
  status: true,
  admission: { select: { status: true, documentsComplete: true, studentId: true } },
} as const;

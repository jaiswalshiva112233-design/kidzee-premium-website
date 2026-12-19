type Receipt = {
  canMeasure?: boolean;
  parentPhoneDigest?: string;
};

// Keep the digest out of the event detail used by analytics, Meta and
// reporting. Only the synchronous listener can read this private association.
const receipts = new WeakMap<Event, Receipt>();

export function dispatchSavedEnquiry(event: Event, receipt: Receipt) {
  receipts.set(event, {
    canMeasure: receipt.canMeasure,
    parentPhoneDigest: receipt.parentPhoneDigest,
  });
  try {
    window.dispatchEvent(event);
  } finally {
    receipts.delete(event);
  }
}

export function admissionReceipt(event: Event) {
  return receipts.get(event);
}

type Tag = (...args: unknown[]) => void;

export function sendAdmissionMeasurement(
  tag: Tag,
  payload: { send_to: string; transaction_id?: string },
  receipt: Receipt | undefined,
  marketingAllowed: boolean,
) {
  if (receipt && receipt.canMeasure !== true) return;
  const destination = payload.send_to.split("/")[0];
  const digest = receipt?.parentPhoneDigest;
  if (!marketingAllowed || !payload.transaction_id || !/^AW-\d+$/.test(destination) ||
      !digest || !/^[a-f0-9]{64}$/.test(digest)) {
    tag("event", "conversion", payload);
    return;
  }

  // Scoped to the two Google Ads events. Never set global user_data that
  // could carry over to Analytics, a later WhatsApp tap or another family.
  const user_data = { sha256_phone_number: digest };
  try {
    tag("event", "form_submit", { send_to: destination, user_data });
  } catch {
    // A blocked matching event must not prevent the existing conversion.
  }
  tag("event", "conversion", { ...payload, user_data });
}

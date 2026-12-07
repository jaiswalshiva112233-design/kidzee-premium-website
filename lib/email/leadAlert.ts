import "server-only";

import nodemailer from "nodemailer";

export type LeadAlertInput = {
  enquiryId: string;
  enquiryNumber: string;
  parentName: string;
  phone: string;
  childName?: string | null;
  childAge?: string | null;
  programme?: string | null;
  enquiryType?: string | null;
  source?: string | null;
  preferredVisitDate?: Date | string | null;
  message?: string | null;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatVisitDate(value: Date | string | null | undefined) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export async function sendLeadAlertEmail(input: LeadAlertInput) {
  const user = (process.env.GMAIL_SMTP_USER || "kidzeepreschoolsector12@gmail.com").trim();
  const pass = (process.env.GMAIL_SMTP_APP_PASSWORD || "").replace(/\s+/g, "").trim();
  const to = (process.env.LEAD_ALERT_EMAIL || user).trim();

  if (!user || !pass || !to) {
    return { sent: false as const, reason: "NOT_CONFIGURED" };
  }

  const baseUrl = (process.env.CENTREOS_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://kidzeedwarka.com").replace(/\/$/, "");
  const enquiryUrl = `${baseUrl}/admin/enquiries/${encodeURIComponent(input.enquiryId)}`;
  const visitDate = formatVisitDate(input.preferredVisitDate);

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });

  const rows: Array<[string, string]> = [
    ["Enquiry No.", input.enquiryNumber],
    ["Parent Name", input.parentName],
    ["Phone", input.phone],
    ...(input.childName ? [["Child Name", input.childName] as [string, string]] : []),
    ...(input.childAge ? [["Child Age", input.childAge] as [string, string]] : []),
    ...(input.programme ? [["Programme", input.programme.replaceAll("_", " ")] as [string, string]] : []),
    ...(input.enquiryType ? [["Enquiry Type", input.enquiryType.replaceAll("_", " ")] as [string, string]] : []),
    ...(input.source ? [["Source", input.source.replaceAll("_", " ")] as [string, string]] : []),
    ...(visitDate ? [["Preferred Visit", visitDate] as [string, string]] : []),
    ...(input.message ? [["Message", input.message] as [string, string]] : []),
  ];

  const text = [
    `New Kidzee Lead Received (${input.enquiryNumber})`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Open in CentreOS: ${enquiryUrl}`,
  ].join("\n");

  const htmlRows = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ece6f2;font-weight:700;color:#4a3560;width:140px;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ece6f2;color:#221330;">${
            label === "Phone"
              ? `<a href="tel:${escapeHtml(val)}" style="color:#5b2a86;font-weight:700;text-decoration:none;">${escapeHtml(val)}</a>`
              : escapeHtml(val)
          }</td>
        </tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2d7eb;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#5b2a86;color:#ffffff;padding:18px 20px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#f7c934;">Kidzee Sector 12, Dwarka</div>
        <h2 style="margin:6px 0 0;font-size:20px;">New Admission Lead Received</h2>
      </div>
      <div style="padding:18px 20px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${htmlRows}
        </table>
        <div style="margin-top:20px;">
          <a href="${escapeHtml(enquiryUrl)}" style="display:inline-block;background:#5b2a86;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 18px;border-radius:8px;">Open Lead in CentreOS</a>
        </div>
      </div>
    </div>
  `;

  const programmeTag = input.programme ? ` (${input.programme.replaceAll("_", " ")})` : "";
  await transporter.sendMail({
    from: `"Kidzee CentreOS" <${user}>`,
    to,
    subject: `New Lead: ${input.parentName}${programmeTag} — ${input.enquiryNumber}`,
    text,
    html,
  });

  return { sent: true as const };
}

/**
 * Company policy is kept separate from user input so it can be updated
 * without touching the prompt-building or HTTP code.
 */
export const COMPANY_POLICIES = Object.freeze([
  "Returns are accepted within seven days of delivery.",
  "Refunds take five to seven business days after approval.",
  "Damaged products are eligible for replacement after verification.",
  "Orders may be cancelled only before shipment.",
]);

export const ALLOWED_TONES = Object.freeze(["professional", "friendly", "apologetic"]);

export const TONE_GUIDANCE = Object.freeze({
  professional: "Courteous, clear and businesslike. Polite but not overly casual.",
  friendly: "Warm, approachable and conversational while staying respectful.",
  apologetic: "Sincerely apologetic and empathetic about the inconvenience, while staying factual.",
});

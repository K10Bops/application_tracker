// Common rejection signal keywords to check against subject + body
const REJECTION_KEYWORDS = [
    'rejection',
    'rejected',
    'declined',
    'not moving forward',
    'we regret',
    'unfortunately',
    'not selected',
    'unsuccessful',
    'not be moving forward',
    'have decided to move forward with other'
];

/**
 * Parse a single email and extract company data if it is a rejection.
 * Returns null if the email does not appear to be a rejection.
 */
export async function parseEmailForCompany(subject, from, body) {
    const subjectLower = subject.toLowerCase();
    const bodyLower = body.toLowerCase();

    const isRejection = REJECTION_KEYWORDS.some(
        keyword => subjectLower.includes(keyword) || bodyLower.includes(keyword)
    );

    if (!isRejection) return null;

    // Extract sender email domain
    // e.g. "Talent Team <recruiting@google.com>" → "google.com"
    const emailDomain = from.match(/@([\w.-]+)/)?.[1] || '';

    const companyName = extractCompanyName(from, emailDomain);

    // FIX: Original code was missing the opening `/` on the regex literal.
    // Corrected: /https?:\/\/[^\s]+/
    const urlMatch = body.match(/https?:\/\/[^\s"'>]+/);
    const url = urlMatch?.[0] || (emailDomain ? `https://${emailDomain}` : '');

    return {
        name: companyName,
        domain: emailDomain,
        url
    };
}

/**
 * Extract a human-readable company name from the From header and domain.
 * Priority: display name → domain root → fallback to raw from string.
 */
function extractCompanyName(from, domain) {
    // Try display name portion: "Google Recruiting <no-reply@google.com>"
    const displayNameMatch = from.match(/^"?([^"<]+)"?\s*</);
    if (displayNameMatch) {
        const raw = displayNameMatch[1].trim();

        // Strip generic suffixes like "Talent Team", "Recruiting", "HR", "Careers"
        const cleaned = raw
            .replace(/\b(talent|recruiting|recruitment|careers|hr|team|noreply|no-reply)\b/gi, '')
            .trim();

        if (cleaned.length > 1) return cleaned;
    }

    // Fall back to root domain (e.g. "google" from "google.com")
    if (domain) {
        const domainRoot = domain.split('.')[0];
        return domainRoot.charAt(0).toUpperCase() + domainRoot.slice(1);
    }

    return 'Unknown Company';
}

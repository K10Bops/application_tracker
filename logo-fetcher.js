import axios from 'axios';

/**
 * Attempt to fetch a company logo from Clearbit's Logo API.
 *
 * NOTE: Clearbit was acquired by HubSpot in 2023. The free logo API
 * (logo.clearbit.com) still works for many domains but may require
 * an API key or return 404 more frequently than before.
 * We try it first, and fall back gracefully.
 *
 * Alternative free option: https://www.logo.dev (requires free API key)
 */
export async function getCompanyLogo(companyName, domain) {
    if (!domain) return buildFallbackLogo(companyName);

    // Strip subdomains — logo APIs expect root domain e.g. "google.com"
    const rootDomain = getRootDomain(domain);

    // Try Clearbit Logo API
    try {
        const url = `https://logo.clearbit.com/${rootDomain}`;
        const response = await axios.get(url, {
            timeout: 5000,
            // Validate that we actually got an image back, not an error page
            validateStatus: status => status === 200
        });

        if (response.status === 200) {
            console.log(`🖼️  Logo found for ${companyName} via Clearbit`);
            return url;
        }
    } catch {
        console.log(`⚠️  No Clearbit logo for ${companyName} (${rootDomain})`);
    }

    // Fallback: UI Avatars — generates a clean letter-based avatar
    // This is free and reliable with no API key required.
    return buildFallbackLogo(companyName);
}

/**
 * Generate a letter-avatar URL using ui-avatars.com (free, no key needed).
 * E.g. "Google" → coloured square with "G"
 */
function buildFallbackLogo(companyName) {
    const initials = companyName
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&size=200&background=random&color=fff&bold=true`;
}

/**
 * Strip subdomains to get root domain.
 * e.g. "mail.google.com" → "google.com"
 */
function getRootDomain(domain) {
    const parts = domain.split('.');
    if (parts.length <= 2) return domain;
    return parts.slice(-2).join('.');
}

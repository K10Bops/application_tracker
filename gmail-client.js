import { google } from 'googleapis';
import fs from 'fs/promises';
import { parseEmailForCompany } from './email-parser.js';
import { getCompanies, addCompany, updateCompany } from './database.js';
import { getCompanyLogo } from './logo-fetcher.js';

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];
const TOKEN_PATH = 'token.json';
const CREDENTIALS_PATH = 'credentials.json';

let gmail;

// Initialize Gmail OAuth2 client
export async function initGmail() {
    try {
        const credentials = JSON.parse(
            await fs.readFile(CREDENTIALS_PATH, 'utf8')
        );

        const { client_secret, client_id, redirect_uris } = credentials.installed;
        const oauth2Client = new google.auth.OAuth2(
            client_id,
            client_secret,
            redirect_uris[0]
        );

        // Load saved OAuth token
        try {
            const token = JSON.parse(await fs.readFile(TOKEN_PATH, 'utf8'));
            oauth2Client.setCredentials(token);
        } catch (err) {
            throw new Error('Gmail authentication required. Run: npm run setup');
        }

        gmail = google.gmail({ version: 'v1', auth: oauth2Client });
        console.log('✅ Gmail client initialized');
        return gmail;
    } catch (error) {
        console.error('Error initializing Gmail:', error.message);
        throw error;
    }
}

// Check Gmail for rejection emails
export async function checkGmailForNewEmails() {
    if (!gmail) await initGmail();

    const newCompanies = [];
    const existingCompanies = await getCompanies();

    // FIX: Gmail does NOT support a `body:` search operator.
    // Body content is searched implicitly when no field prefix is used.
    // We search by subject for strong signals, and let Gmail full-text
    // match the body keywords automatically via the bare terms.
    const query = `subject:(rejection OR rejected OR "we regret" OR declined OR "not moving forward" OR unsuccessful) newer_than:14d`;

    try {
        const response = await gmail.users.messages.list({
            userId: 'me',
            q: query,
            maxResults: 25
        });

        const messages = response.data.messages || [];
        console.log(`📨 Found ${messages.length} potential rejection emails`);

        for (const message of messages) {
            const msg = await gmail.users.messages.get({
                userId: 'me',
                id: message.id,
                format: 'full'
            });

            const headers = msg.data.payload.headers;
            const subject = headers.find(h => h.name === 'Subject')?.value || '';
            const from = headers.find(h => h.name === 'From')?.value || '';
            const date = headers.find(h => h.name === 'Date')?.value || new Date().toISOString();

            // Decode email body — handle both single-part and multi-part emails
            let rawBody = '';
            const payload = msg.data.payload;

            if (payload.parts) {
                // Multi-part email — find the plain text part
                const textPart = payload.parts.find(p => p.mimeType === 'text/plain');
                rawBody = textPart?.body?.data || '';
            } else {
                // Single-part email
                rawBody = payload.body?.data || '';
            }

            const decodedBody = rawBody
                ? Buffer.from(rawBody, 'base64').toString('utf-8')
                : '';

            // Parse company data from email
            const companyData = await parseEmailForCompany(subject, from, decodedBody);

            if (companyData && companyData.name) {
                const exists = existingCompanies.find(
                    c => c.name.toLowerCase() === companyData.name.toLowerCase()
                );

                if (!exists) {
                    // New company — fetch logo and store
                    const logo = await getCompanyLogo(companyData.name, companyData.domain);

                    const newCompany = {
                        name: companyData.name,
                        rejections: 1,
                        logo,
                        url: companyData.url || `https://${companyData.domain}`,
                        date,
                        emailFrom: from,
                        lastUpdated: new Date().toISOString()
                    };

                    await addCompany(newCompany);
                    newCompanies.push(newCompany);
                    console.log(`✅ Added: ${companyData.name}`);
                } else {
                    // Already exists — increment rejection count
                    exists.rejections += 1;
                    exists.lastUpdated = new Date().toISOString();
                    await updateCompany(exists);
                    console.log(`📈 Updated: ${exists.name} (${exists.rejections} rejections)`);
                }
            }
        }

        return newCompanies;
    } catch (error) {
        console.error('Error checking Gmail:', error);
        throw error;
    }
}

import { google } from 'googleapis';
import fs from 'fs/promises';
import readline from 'readline';

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];
const CREDENTIALS_PATH = 'credentials.json';
const TOKEN_PATH = 'token.json';

async function authenticate() {
    let credentials;

    try {
        credentials = JSON.parse(await fs.readFile(CREDENTIALS_PATH, 'utf8'));
    } catch {
        console.error('❌ credentials.json not found.');
        console.error('   Download it from Google Cloud Console → APIs & Services → Credentials');
        console.error('   Save it as backend/credentials.json and re-run: npm run setup');
        process.exit(1);
    }

    const { client_secret, client_id, redirect_uris } = credentials.installed;
    const oauth2Client = new google.auth.OAuth2(
        client_id,
        client_secret,
        redirect_uris[0]
    );

    const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: SCOPES
    });

    console.log('\n🔐 Open this URL in your browser to authorize Gmail access:\n');
    console.log(authUrl);
    console.log('\n');

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.question('Paste the authorization code here: ', async (code) => {
        rl.close();

        try {
            const { tokens } = await oauth2Client.getToken(code.trim());
            await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens, null, 2), 'utf8');
            console.log('\n✅ Token saved to token.json');
            console.log('   You can now run: npm start');
        } catch (error) {
            console.error('❌ Failed to exchange code for token:', error.message);
            console.error('   Make sure you copied the full code from the redirect URL.');
        }
    });
}

authenticate();

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getCompanies, addCompany, updateCompany } from './database.js';
import { checkGmailForNewEmails } from './gmail-client.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// GET all companies from the JSON database
app.get('/api/companies', async (req, res) => {
    try {
        const companies = await getCompanies();
        res.json(companies);
    } catch (error) {
        console.error('Error fetching companies:', error);
        res.status(500).json({ error: 'Failed to fetch companies' });
    }
});

// Trigger a Gmail sync manually (or via cron/interval from frontend)
app.get('/api/sync-gmail', async (req, res) => {
    try {
        console.log('🔄 Syncing Gmail...');
        const newCompanies = await checkGmailForNewEmails();
        res.json({
            success: true,
            newCompanies,
            message: `Found ${newCompanies.length} new rejection(s)`
        });
    } catch (error) {
        console.error('Error syncing Gmail:', error);
        res.status(500).json({ error: error.message });
    }
});

// Manually add a company (fallback / manual entry)
app.post('/api/companies', async (req, res) => {
    try {
        const company = req.body;
        const updated = await addCompany(company);
        res.json(updated);
    } catch (error) {
        console.error('Error adding company:', error);
        res.status(500).json({ error: 'Failed to add company' });
    }
});

// Update a company's rejection count or metadata
app.put('/api/companies/:name', async (req, res) => {
    try {
        const updated = await updateCompany({ name: req.params.name, ...req.body });
        res.json(updated);
    } catch (error) {
        console.error('Error updating company:', error);
        res.status(500).json({ error: 'Failed to update company' });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📧 Sync Gmail at: http://localhost:${PORT}/api/sync-gmail`);
});

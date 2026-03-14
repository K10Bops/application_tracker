import fs from 'fs/promises';
import path from 'path';

// Single source of truth for the DB path — referenced by all functions here.
// FIX: The original gmail-client.js had its own duplicate updateCompany that
// hardcoded this path string separately. Now everything goes through this module.
const DB_PATH = path.resolve('data/companies.json');

async function ensureDbExists() {
    try {
        await fs.access(DB_PATH);
    } catch {
        await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
        await fs.writeFile(DB_PATH, JSON.stringify([], null, 2), 'utf8');
        console.log('📁 Created new companies.json database');
    }
}

export async function getCompanies() {
    await ensureDbExists();
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch {
        return [];
    }
}

export async function addCompany(company) {
    const companies = await getCompanies();
    companies.push({ ...company, createdAt: new Date().toISOString() });
    await fs.writeFile(DB_PATH, JSON.stringify(companies, null, 2), 'utf8');
    return companies;
}

export async function updateCompany(updatedCompany) {
    const companies = await getCompanies();
    const index = companies.findIndex(
        c => c.name.toLowerCase() === updatedCompany.name.toLowerCase()
    );

    if (index === -1) {
        throw new Error(`Company not found: ${updatedCompany.name}`);
    }

    companies[index] = { ...companies[index], ...updatedCompany };
    await fs.writeFile(DB_PATH, JSON.stringify(companies, null, 2), 'utf8');
    return companies;
}

export async function deleteCompany(name) {
    const companies = await getCompanies();
    const filtered = companies.filter(
        c => c.name.toLowerCase() !== name.toLowerCase()
    );
    await fs.writeFile(DB_PATH, JSON.stringify(filtered, null, 2), 'utf8');
    return filtered;
}

const API_BASE = 'http://localhost:5000/api';

let companies = [];

// ─── Load companies from backend ─────────────────────────────────────────────

async function loadCompanies() {
    try {
        const response = await fetch(`${API_BASE}/companies`);

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        companies = await response.json();
        console.log(`📊 Loaded ${companies.length} companies from backend`);

        renderTopRejections();
        updateFitScale();
        animate();

    } catch (error) {
        console.error('❌ Failed to load companies from backend:', error.message);
        console.warn('   Is the backend running? Start it with: cd backend && npm start');
    }
}

// ─── Sync Gmail for new rejections ───────────────────────────────────────────

async function syncGmail() {
    console.log('🔄 Syncing Gmail...');

    try {
        const response = await fetch(`${API_BASE}/sync-gmail`);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Sync failed');
        }

        console.log(`✅ ${result.message}`);

        if (result.newCompanies.length > 0) {
            await loadCompanies(); // Refresh UI with new data
        }

        return result;
    } catch (error) {
        console.error('❌ Gmail sync failed:', error.message);
    }
}

// ─── Render helpers (wire these to your existing bubble chart logic) ──────────

function renderTopRejections() {
    // Sort by rejection count descending
    const sorted = [...companies].sort((a, b) => b.rejections - a.rejections);

    const container = document.getElementById('top-rejections');
    if (!container) return;

    container.innerHTML = sorted
        .slice(0, 10)
        .map(c => `
            <div class="company-card">
                <img src="${c.logo}" alt="${c.name}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=random&color=fff'">
                <span class="company-name">${c.name}</span>
                <span class="rejection-count">${c.rejections}x</span>
            </div>
        `)
        .join('');
}

function updateFitScale() {
    // Plug into your existing fit scale / bubble chart logic here
    // `companies` is now populated from the API
}

function animate() {
    // Your existing animation / Three.js / D3 logic here
}

// ─── Boot ─────────────────────────────────────────────────────────────────────

// Load on page open
loadCompanies();

// Auto-sync Gmail every hour (3 600 000 ms)
// Increase or decrease interval as needed — Gmail API has a daily quota.
setInterval(syncGmail, 60 * 60 * 1000);

// Optional: expose syncGmail globally so you can wire it to a "Sync" button
window.syncGmail = syncGmail;

// CodeCreatives Setup Logic (Page 1) - Robust & Failsafe

let selectedPlatform = "linkedin";
let timerInterval = null;
let timerSeconds = 0;

// Expose globally so inline onclick="handleGenerateLeadsClick()" works 100%
window.handleGenerateLeadsClick = function() {
    const inputNiche = document.getElementById('input-niche');
    const inputLocation = document.getElementById('input-location');
    const inputMaxLeads = document.getElementById('input-max-leads');
    const tokenInput = document.getElementById('apify-token');
    const btnGenerateText = document.getElementById('btn-generate-text');

    const niche = inputNiche ? inputNiche.value.trim() : "Real Estate & Property Management";
    const location = inputLocation ? inputLocation.value.trim() : "London, United Kingdom";
    const maxLeads = inputMaxLeads ? parseInt(inputMaxLeads.value) : 25;
    const token = tokenInput ? tokenInput.value.trim() : "";

    if (!niche) {
        showToast('Please enter target client industry/role', 'error');
        if (inputNiche) inputNiche.focus();
        return;
    }

    if (btnGenerateText) {
        btnGenerateText.innerHTML = `<span class="animate-spin inline-block mr-2">⌛</span> Extracting US/UK Decision Makers...`;
    }

    startProspectingAndRedirect(token, niche, location, maxLeads);
};

async function startProspectingAndRedirect(token, niche, location, maxLeads) {
    const progressModal = document.getElementById('progress-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalSubtitle = document.getElementById('modal-subtitle');
    const modalBarFill = document.getElementById('modal-bar-fill');

    if (progressModal) progressModal.classList.remove('hidden');
    if (modalTitle) modalTitle.textContent = `Finding Verified Decision Makers in ${location}...`;
    if (modalSubtitle) modalSubtitle.textContent = `Analyzing software pain points & generating CodeCreatives pitches`;
    if (modalBarFill) modalBarFill.style.width = '35%';

    startTimer();

    try {
        if (modalBarFill) modalBarFill.style.width = '70%';

        const fetchRes = await fetch('/api/fetch-leads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                token: token || "",
                platform: selectedPlatform || "linkedin",
                niche: niche,
                location: location,
                max_leads: maxLeads
            })
        });

        const leadsData = await fetchRes.json();

        if (!leadsData.success) {
            throw new Error(leadsData.error || 'Failed to extract prospects');
        }

        if (modalBarFill) modalBarFill.style.width = '100%';
        if (modalTitle) modalTitle.textContent = `💾 Extracted ${leadsData.leads.length} US/UK Decision Makers!`;
        if (modalSubtitle) modalSubtitle.textContent = "Redirecting to Client Dashboard with Cold Pitches...";

        const targetUrl = leadsData.campaign_id ? `/leads?id=${leadsData.campaign_id}` : '/leads';

        setTimeout(() => {
            window.location.href = targetUrl;
        }, 500);

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
        if (modalTitle) modalTitle.textContent = "❌ Extraction Error";
        if (modalSubtitle) modalSubtitle.textContent = error.message;
        setTimeout(() => {
            if (progressModal) progressModal.classList.add('hidden');
            stopTimer();
            const btnGenerateText = document.getElementById('btn-generate-text');
            if (btnGenerateText) btnGenerateText.textContent = "Find Real Clients & Generate Cold Pitches →";
        }, 2500);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const tokenInput = document.getElementById('apify-token');
    const btnVerifyToken = document.getElementById('btn-verify-token');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    const btnViewExisting = document.getElementById('btn-view-existing-leads');
    const presetBtns = document.querySelectorAll('.preset-btn');
    const platformBtns = document.querySelectorAll('.platform-btn');
    const activePlatformBadge = document.getElementById('active-platform-badge');
    const inputNiche = document.getElementById('input-niche');
    const inputLocation = document.getElementById('input-location');
    const inputMaxLeads = document.getElementById('input-max-leads');
    const leadsCountLabel = document.getElementById('leads-count-label');
    const btnGenerateLeads = document.getElementById('btn-generate-leads');

    // Attach click listener to button as well
    if (btnGenerateLeads) {
        btnGenerateLeads.addEventListener('click', window.handleGenerateLeadsClick);
    }

    // Presets Click Handler
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const niche = btn.getAttribute('data-niche');
            const loc = btn.getAttribute('data-location');
            const plat = btn.getAttribute('data-platform') || 'linkedin';

            if (inputNiche) inputNiche.value = niche;
            if (inputLocation) inputLocation.value = loc;
            selectedPlatform = plat;

            platformBtns.forEach(b => {
                if (b.getAttribute('data-platform') === plat) {
                    b.className = 'platform-btn p-3.5 rounded-2xl border text-center transition flex flex-col items-center justify-center space-y-1.5 bg-gradient-to-b from-sky-600/30 to-brand-600/20 border-sky-500 text-white shadow-lg shadow-sky-500/20';
                } else {
                    b.className = 'platform-btn p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 text-center transition flex flex-col items-center justify-center space-y-1.5 hover:border-slate-700 text-slate-300';
                }
            });

            if (activePlatformBadge) activePlatformBadge.textContent = "LinkedIn Decision Makers (Selected) 💼";
            showToast(`Loaded: ${niche} (${loc})`);
        });
    });

    // Platform Selector Handler
    platformBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const platform = btn.getAttribute('data-platform');
            selectedPlatform = platform;

            platformBtns.forEach(b => {
                b.className = 'platform-btn p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 text-center transition flex flex-col items-center justify-center space-y-1.5 hover:border-slate-700 text-slate-300';
            });

            if (platform === 'linkedin') {
                btn.className = 'platform-btn p-3.5 rounded-2xl border text-center transition flex flex-col items-center justify-center space-y-1.5 bg-gradient-to-b from-sky-600/30 to-brand-600/20 border-sky-500 text-white shadow-lg shadow-sky-500/20';
                if (activePlatformBadge) activePlatformBadge.textContent = "LinkedIn Decision Makers 💼";
            } else {
                btn.className = 'platform-btn p-3.5 rounded-2xl border text-center transition flex flex-col items-center justify-center space-y-1.5 bg-brand-500/10 border-brand-500 text-white shadow-lg shadow-brand-500/15';
                if (activePlatformBadge) activePlatformBadge.textContent = `${platform.toUpperCase()} Selected`;
            }
        });
    });

    // Check saved campaigns
    checkSavedCampaigns();

    async function checkSavedCampaigns() {
        try {
            const res = await fetch('/api/campaigns');
            const data = await res.json();
            if (data.success && data.campaigns && data.campaigns.length > 0 && btnViewExisting) {
                btnViewExisting.classList.remove('hidden');
                btnViewExisting.classList.add('flex');
                btnViewExisting.innerHTML = `
                    <i data-lucide="database" class="w-3.5 h-3.5 text-emerald-400"></i>
                    <span>Saved Clients (${data.campaigns.length})</span>
                `;
                if (window.lucide) lucide.createIcons();
            }
        } catch (e) {}
    }

    // Auto verify token if already present (e.g. from .env)
    if (tokenInput && tokenInput.value.trim()) {
        verifyApifyToken(tokenInput.value.trim(), false);
    }

    if (btnVerifyToken) {
        btnVerifyToken.addEventListener('click', () => {
            verifyApifyToken(tokenInput.value.trim(), true);
        });
    }

    async function verifyApifyToken(token, showToastMsg = true) {
        if (!btnVerifyToken) return;
        btnVerifyToken.disabled = true;
        btnVerifyToken.innerHTML = `<span class="animate-spin inline-block mr-1">⌛</span> Checking...`;

        const tokenPill = document.getElementById('token-status-pill');
        const tokenHint = document.getElementById('token-hint-label');

        try {
            const res = await fetch('/api/verify-token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
            const data = await res.json();

            if (data.success) {
                if (statusDot) statusDot.className = 'w-2 h-2 rounded-full bg-emerald-400';
                if (statusText) {
                    statusText.textContent = `Apify: ${data.username} (Connected 🟢)`;
                    statusText.className = 'text-emerald-300 font-semibold';
                }
                if (tokenPill) {
                    tokenPill.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
                    tokenPill.textContent = 'Connected 🟢';
                }
                if (tokenHint) {
                    tokenHint.textContent = `User: ${data.username}`;
                }
                if (showToastMsg) showToast(`Connected as ${data.username}!`);
            } else {
                if (statusDot) statusDot.className = 'w-2 h-2 rounded-full bg-rose-500';
                if (statusText) {
                    statusText.textContent = 'Apify: Error';
                    statusText.className = 'text-rose-400 font-semibold';
                }
                if (tokenPill) {
                    tokenPill.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30';
                    tokenPill.textContent = 'Invalid Token ❌';
                }
            }
        } catch (err) {
            if (statusDot) statusDot.className = 'w-2 h-2 rounded-full bg-amber-400';
        } finally {
            btnVerifyToken.disabled = false;
            btnVerifyToken.innerHTML = `<i data-lucide="shield-check" class="w-4 h-4 text-emerald-400"></i> <span>Verify Token</span>`;
            if (window.lucide) lucide.createIcons();
        }
    }

    // Slider Label
    if (inputMaxLeads && leadsCountLabel) {
        inputMaxLeads.addEventListener('input', (e) => {
            leadsCountLabel.textContent = `${e.target.value} Prospects`;
        });
    }
});

// Timer Functions
function startTimer() {
    const modalTimer = document.getElementById('modal-timer');
    timerSeconds = 0;
    clearInterval(timerInterval);
    if (modalTimer) modalTimer.textContent = "00:00";
    timerInterval = setInterval(() => {
        timerSeconds++;
        const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
        const secs = String(timerSeconds % 60).padStart(2, '0');
        if (modalTimer) modalTimer.textContent = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

// Toast helper
function showToast(msg, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    if (!toast || !toastMsg) return;

    toastMsg.textContent = msg;

    if (type === 'error') {
        toast.className = 'fixed bottom-6 right-6 px-4 py-3 bg-rose-950 border border-rose-700 rounded-xl shadow-2xl text-xs font-semibold text-rose-200 flex items-center gap-2 transform translate-y-0 opacity-100 transition-all duration-300 z-50';
    } else {
        toast.className = 'fixed bottom-6 right-6 px-4 py-3 bg-slate-900 border border-emerald-500/40 rounded-xl shadow-2xl text-xs font-semibold text-emerald-300 flex items-center gap-2 transform translate-y-0 opacity-100 transition-all duration-300 z-50';
    }

    setTimeout(() => {
        toast.className = 'fixed bottom-6 right-6 px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl text-xs font-medium text-white flex items-center gap-2 transform translate-y-20 opacity-0 transition-all duration-300 z-50';
    }, 3500);
}

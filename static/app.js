// LeadMap AI - SaaS Client Application Logic

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tokenInput = document.getElementById('apify-token');
    const toggleKeyBtn = document.getElementById('toggle-key-visibility');
    const btnVerifyToken = document.getElementById('btn-verify-token');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');

    const inputNiche = document.getElementById('input-niche');
    const inputLocation = document.getElementById('input-location');
    const inputMaxLeads = document.getElementById('input-max-leads');
    const leadsCountLabel = document.getElementById('leads-count-label');

    const filterNoWebsite = document.getElementById('filter-no-website');
    const filterRequirePhone = document.getElementById('filter-require-phone');
    const filterMinRating = document.getElementById('filter-min-rating');

    const btnGenerateLeads = document.getElementById('btn-generate-leads');
    const btnDemoMode = document.getElementById('btn-demo-mode');

    const progressCard = document.getElementById('progress-card');
    const progressTitle = document.getElementById('progress-title');
    const progressSubtitle = document.getElementById('progress-subtitle');
    const progressTimer = document.getElementById('progress-timer');
    const progressBarFill = document.getElementById('progress-bar-fill');

    const kpiTotalLeads = document.getElementById('kpi-total-leads');
    const kpiNoWebsitePct = document.getElementById('kpi-no-website-pct');
    const kpiAvgRating = document.getElementById('kpi-avg-rating');
    const kpiPhones = document.getElementById('kpi-phones');

    const searchFilter = document.getElementById('search-filter');
    const leadsTableBody = document.getElementById('leads-table-body');
    const footerCount = document.getElementById('footer-count');

    const btnCopyPhones = document.getElementById('btn-copy-phones');
    const btnExportCsv = document.getElementById('btn-export-csv');
    const btnExportExcel = document.getElementById('btn-export-excel');

    // State Variables
    let currentLeads = [];
    let timerInterval = null;
    let timerSeconds = 0;

    // Load saved token from localStorage
    const savedToken = localStorage.getItem('leadmap_apify_token');
    if (savedToken) {
        tokenInput.value = savedToken;
        verifyApifyToken(savedToken, false);
    }

    // Toggle Token Visibility
    toggleKeyBtn.addEventListener('click', () => {
        if (tokenInput.type === 'password') {
            tokenInput.type = 'text';
            toggleKeyBtn.textContent = 'Hide';
        } else {
            tokenInput.type = 'password';
            toggleKeyBtn.textContent = 'Show';
        }
    });

    // Slider Counter Update
    inputMaxLeads.addEventListener('input', (e) => {
        leadsCountLabel.textContent = `${e.target.value} Leads`;
    });

    // Verify Token Button Click
    btnVerifyToken.addEventListener('click', () => {
        const token = tokenInput.value.trim();
        if (!token) {
            showToast('Please enter an Apify API token first', 'error');
            return;
        }
        verifyApifyToken(token, true);
    });

    async function verifyApifyToken(token, showToastMsg = true) {
        btnVerifyToken.disabled = true;
        btnVerifyToken.innerHTML = `<span class="animate-spin inline-block mr-1">⌛</span> Checking...`;

        try {
            const res = await fetch('/api/verify-token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
            const data = await res.json();

            if (data.success) {
                localStorage.setItem('leadmap_apify_token', token);
                statusDot.className = 'w-2 h-2 rounded-full bg-emerald-400';
                statusText.textContent = `Apify: ${data.username} (${data.plan})`;
                statusText.className = 'text-emerald-300 font-semibold';
                if (showToastMsg) showToast(`Connected to Apify as ${data.username}!`);
            } else {
                statusDot.className = 'w-2 h-2 rounded-full bg-rose-500';
                statusText.textContent = 'Apify: Invalid Token';
                statusText.className = 'text-rose-400 font-semibold';
                if (showToastMsg) showToast(data.error || 'Invalid token', 'error');
            }
        } catch (err) {
            statusDot.className = 'w-2 h-2 rounded-full bg-amber-400';
            statusText.textContent = 'Apify: Connection Error';
        } finally {
            btnVerifyToken.disabled = false;
            btnVerifyToken.innerHTML = `<i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Verify Token`;
            lucide.createIcons();
        }
    }

    // Generate Leads Click Handler
    btnGenerateLeads.addEventListener('click', () => {
        const token = tokenInput.value.trim();
        const niche = inputNiche.value.trim();

        if (!token) {
            showToast('Please enter your Apify API key or use Demo Mode below!', 'error');
            tokenInput.focus();
            return;
        }

        if (!niche) {
            showToast('Please specify a Business Niche (e.g. Car Repair, Dentist)', 'error');
            inputNiche.focus();
            return;
        }

        startScrapingProcess(false);
    });

    // Demo Mode Click Handler
    btnDemoMode.addEventListener('click', () => {
        if (!inputNiche.value.trim()) {
            inputNiche.value = "Car Repair & Auto Services";
        }
        if (!inputLocation.value.trim()) {
            inputLocation.value = "Birmingham, UK";
        }
        startScrapingProcess(true);
    });

    // Core Scraping Execution Function
    async function startScrapingProcess(isDemo = false) {
        const token = tokenInput.value.trim();
        const niche = inputNiche.value.trim() || "Local Business";
        const location = inputLocation.value.trim();
        const maxLeads = parseInt(inputMaxLeads.value);

        // UI State: Loading
        btnGenerateLeads.disabled = true;
        btnDemoMode.disabled = true;
        btnGenerateLeads.innerHTML = `<div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> <span>Extracting Leads...</span>`;
        
        progressCard.classList.remove('hidden');
        progressTitle.textContent = isDemo ? "Generating Demo Leads Simulation..." : "Apify Agent Initializing...";
        progressSubtitle.textContent = `Targeting: ${niche} ${location ? `in ${location}` : ''}`;
        progressBarFill.style.width = '15%';

        // Start Timer
        startTimer();

        try {
            // 1. Trigger Scraper Run
            const runRes = await fetch('/api/start-scraper', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    niche,
                    location,
                    max_leads: maxLeads,
                    is_demo: isDemo
                })
            });
            const runData = await runRes.json();

            if (!runData.success) {
                throw new Error(runData.error || 'Failed to start Apify run');
            }

            const runId = runData.run_id;
            let datasetId = runData.dataset_id;

            // 2. Poll Status if live run
            if (!isDemo) {
                progressTitle.textContent = "Google Maps Scraper Crawling Places...";
                progressBarFill.style.width = '45%';

                let isFinished = false;
                let attempts = 0;

                while (!isFinished && attempts < 40) {
                    await new Promise(r => setTimeout(r, 3000));
                    attempts++;

                    const statusRes = await fetch(`/api/check-status/${runId}?token=${encodeURIComponent(token)}`);
                    const statusData = await statusRes.json();

                    if (statusData.finished) {
                        isFinished = true;
                        datasetId = statusData.dataset_id || datasetId;
                        if (statusData.status === 'FAILED') {
                            throw new Error('Apify Actor run failed. Please check your Apify console.');
                        }
                    } else {
                        progressSubtitle.textContent = `Active Crawling: ${statusData.status} (${attempts * 3}s elapsed)`;
                        progressBarFill.style.width = `${Math.min(45 + attempts * 2, 85)}%`;
                    }
                }
            } else {
                await new Promise(r => setTimeout(r, 1200));
            }

            // 3. Fetch & Filter Dataset
            progressTitle.textContent = "Filtering Leads & Checking Websites...";
            progressSubtitle.textContent = "Removing businesses with existing websites & applying filters";
            progressBarFill.style.width = '90%';

            const fetchRes = await fetch('/api/fetch-leads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    dataset_id: datasetId,
                    is_demo: isDemo,
                    niche,
                    location,
                    max_leads: maxLeads,
                    only_no_website: filterNoWebsite.checked,
                    require_phone: filterRequirePhone.checked,
                    min_rating: filterMinRating.value
                })
            });

            const leadsData = await fetchRes.json();

            if (!leadsData.success) {
                throw new Error(leadsData.error || 'Failed to fetch leads');
            }

            // 4. Update UI with Results
            progressBarFill.style.width = '100%';
            progressTitle.textContent = "✅ Leads Ready!";
            progressSubtitle.textContent = `Found ${leadsData.leads.length} qualified prospects!`;

            currentLeads = leadsData.leads;
            renderKPIs(leadsData.stats);
            renderLeadsTable(currentLeads);

            showToast(`Successfully extracted ${currentLeads.length} leads!`);

            setTimeout(() => {
                progressCard.classList.add('hidden');
            }, 3000);

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
            progressTitle.textContent = "❌ Error in Extraction";
            progressSubtitle.textContent = error.message;
        } finally {
            stopTimer();
            btnGenerateLeads.disabled = false;
            btnDemoMode.disabled = false;
            btnGenerateLeads.innerHTML = `<i data-lucide="sparkles" class="w-4 h-4"></i> <span>Generate Leads</span>`;
            lucide.createIcons();
        }
    }

    // Render KPI Metrics Cards
    function renderKPIs(stats) {
        kpiTotalLeads.textContent = stats.qualified_leads || 0;
        kpiNoWebsitePct.textContent = `${stats.no_website_percentage || 0}%`;
        kpiAvgRating.textContent = stats.avg_rating ? stats.avg_rating.toFixed(1) : "0.0";
        kpiPhones.textContent = stats.verified_phones || 0;
    }

    // Render Leads in Interactive Table
    function renderLeadsTable(leads) {
        if (!leads || leads.length === 0) {
            leadsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-16 text-center text-slate-500">
                        <div class="flex flex-col items-center justify-center space-y-2">
                            <i data-lucide="inbox" class="w-8 h-8 text-slate-600"></i>
                            <p class="text-sm font-medium text-slate-400">No leads matched your filter criteria.</p>
                            <p class="text-xs text-slate-600">Try turning off "Only Without Website" or increasing search radius.</p>
                        </div>
                    </td>
                </tr>
            `;
            footerCount.textContent = `Showing 0 leads`;
            lucide.createIcons();
            return;
        }

        leadsTableBody.innerHTML = leads.map((lead, i) => {
            const hasPhone = lead.has_phone;
            const phoneDisplay = hasPhone ? lead.phone : '<span class="text-slate-500 italic">No Phone</span>';
            const websiteBadge = lead.has_website
                ? `<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">Has Website</span>`
                : `<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">NO WEBSITE ❌</span>`;

            return `
                <tr class="hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-4 font-mono text-slate-500 text-[11px]">${i + 1}</td>
                    <td class="py-3.5 px-4 font-semibold text-white">
                        <div class="max-w-[200px] truncate" title="${lead.name}">${lead.name}</div>
                        <span class="text-[10px] text-slate-400 font-normal">${lead.category}</span>
                    </td>
                    <td class="py-3.5 px-4">
                        <div class="flex items-center space-x-1.5 font-mono">
                            ${hasPhone ? `<a href="tel:${lead.phone}" class="text-brand-300 hover:underline">${phoneDisplay}</a>` : phoneDisplay}
                            ${hasPhone ? `<button onclick="navigator.clipboard.writeText('${lead.phone}');" class="text-slate-500 hover:text-slate-300 p-0.5 rounded" title="Copy Number"><i data-lucide="copy" class="w-3 h-3"></i></button>` : ''}
                        </div>
                    </td>
                    <td class="py-3.5 px-4">${websiteBadge}</td>
                    <td class="py-3.5 px-4">
                        <div class="flex items-center space-x-1">
                            <i data-lucide="star" class="w-3.5 h-3.5 text-amber-400 fill-amber-400"></i>
                            <span class="font-bold text-slate-200">${lead.rating}</span>
                            <span class="text-slate-500 text-[10px]">(${lead.reviews})</span>
                        </div>
                    </td>
                    <td class="py-3.5 px-4">
                        <div class="max-w-[180px] truncate text-slate-400 text-[11px]" title="${lead.address}">${lead.address}</div>
                    </td>
                    <td class="py-3.5 px-4 text-right">
                        <a href="${lead.maps_url}" target="_blank" class="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition text-[11px] border border-slate-700">
                            <span>Maps</span>
                            <i data-lucide="external-link" class="w-3 h-3"></i>
                        </a>
                    </td>
                </tr>
            `;
        }).join('');

        footerCount.textContent = `Showing ${leads.length} leads`;
        lucide.createIcons();
    }

    // Client-side search in table
    searchFilter.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (!query) {
            renderLeadsTable(currentLeads);
            return;
        }

        const filtered = currentLeads.filter(l => 
            (l.name && l.name.toLowerCase().includes(query)) ||
            (l.phone && l.phone.toLowerCase().includes(query)) ||
            (l.address && l.address.toLowerCase().includes(query)) ||
            (l.category && l.category.toLowerCase().includes(query))
        );

        renderLeadsTable(filtered);
    });

    // Copy All Phone Numbers
    btnCopyPhones.addEventListener('click', () => {
        if (!currentLeads || currentLeads.length === 0) {
            showToast('No leads to copy phones from', 'error');
            return;
        }

        const phones = currentLeads
            .filter(l => l.has_phone)
            .map(l => `${l.name}: ${l.phone}`)
            .join('\n');

        if (phones) {
            navigator.clipboard.writeText(phones);
            showToast(`Copied ${currentLeads.filter(l => l.has_phone).length} phone numbers to clipboard!`);
        } else {
            showToast('No phone numbers available in current leads', 'error');
        }
    });

    // Export CSV
    btnExportCsv.addEventListener('click', () => exportFile('csv'));
    
    // Export Excel
    btnExportExcel.addEventListener('click', () => exportFile('excel'));

    async function exportFile(format) {
        if (!currentLeads || currentLeads.length === 0) {
            showToast('Please generate leads before exporting', 'error');
            return;
        }

        try {
            const res = await fetch('/api/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    leads: currentLeads,
                    format: format
                })
            });

            if (!res.ok) throw new Error('Export failed');

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `leads_${format === 'excel' ? 'google_maps.xlsx' : 'google_maps.csv'}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            showToast(`Downloaded leads as ${format.toUpperCase()}!`);
        } catch (err) {
            showToast('Export error: ' + err.message, 'error');
        }
    }

    // Timer Helpers
    function startTimer() {
        timerSeconds = 0;
        clearInterval(timerInterval);
        progressTimer.textContent = "00:00";
        timerInterval = setInterval(() => {
            timerSeconds++;
            const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
            const secs = String(timerSeconds % 60).padStart(2, '0');
            progressTimer.textContent = `${mins}:${secs}`;
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
    }

    // Toast Notification helper
    function showToast(msg, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');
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
});


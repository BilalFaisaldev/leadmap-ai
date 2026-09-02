// CodeCreatives LinkedIn Client Acquisition & AI Pitch Logic (Page 2)

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const campaignSelect = document.getElementById('campaign-history-select');
    const pageHeading = document.getElementById('page-heading');
    const pageSubtitle = document.getElementById('page-subtitle');
    const btnDeleteCampaign = document.getElementById('btn-delete-campaign');

    const kpiTotalLeads = document.getElementById('kpi-total-leads');
    const kpiPhones = document.getElementById('kpi-phones');

    const searchFilter = document.getElementById('search-filter');
    const platformTabBtns = document.querySelectorAll('.platform-tab-btn');
    const leadsTableBody = document.getElementById('leads-table-body');
    const footerCount = document.getElementById('footer-count');

    const btnCopyPhones = document.getElementById('btn-copy-phones');
    const btnExportCsv = document.getElementById('btn-export-csv');
    const btnExportExcel = document.getElementById('btn-export-excel');
    const btnExportExcel2 = document.getElementById('btn-export-excel-2');

    // Pitch Modal Elements
    const pitchModal = document.getElementById('pitch-modal');
    const btnClosePitchModal = document.getElementById('btn-close-pitch-modal');
    const pitchModalName = document.getElementById('pitch-modal-name');
    const pitchModalCompany = document.getElementById('pitch-modal-company');
    const pitchModalPain = document.getElementById('pitch-modal-pain');
    const pitchTabs = document.querySelectorAll('.pitch-tab-btn');
    const pitchTextContent = document.getElementById('pitch-text-content');
    const pitchCharCount = document.getElementById('pitch-char-count');
    const pitchContentLabel = document.getElementById('pitch-content-label');
    const btnOpenLinkedinProfile = document.getElementById('btn-open-linkedin-profile');
    const btnCopyPitchText = document.getElementById('btn-copy-pitch-text');

    let currentLeads = [];
    let currentCampaign = null;
    let selectedPlatformFilter = 'all';
    let activeProspect = null;
    let currentPitchTab = 'note';

    // Check URL query param (e.g. /leads?id=3)
    const urlParams = new URLSearchParams(window.location.search);
    const requestedCampaignId = urlParams.get('id');

    initDashboard();

    async function initDashboard() {
        await loadCampaignsDropdown();
        if (requestedCampaignId) {
            await loadCampaign(requestedCampaignId);
        } else {
            await loadLatestCampaign();
        }
    }

    // Platform Tab Click Handlers
    platformTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter-platform');
            selectedPlatformFilter = filter;

            platformTabBtns.forEach(b => {
                b.className = 'platform-tab-btn px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-slate-400 hover:text-white border border-slate-800 transition';
            });
            btn.className = 'platform-tab-btn px-2.5 py-1.5 rounded-lg text-xs font-bold bg-brand-600 text-white border border-brand-500 transition';

            applyCurrentFilters();
        });
    });

    // Fetch and populate campaigns dropdown
    async function loadCampaignsDropdown() {
        try {
            const res = await fetch('/api/campaigns');
            const data = await res.json();

            if (data.success && data.campaigns && data.campaigns.length > 0) {
                campaignSelect.innerHTML = data.campaigns.map(c => {
                    return `
                        <option value="${c.id}">[${c.niche}] ${c.location} - ${c.qualified_leads} decision makers</option>
                    `;
                }).join('');
                campaignSelect.disabled = false;
            } else {
                campaignSelect.innerHTML = `<option value="">No Saved Searches Yet</option>`;
                campaignSelect.disabled = true;
            }
        } catch (err) {
            console.error(err);
            campaignSelect.innerHTML = `<option value="">Error loading history</option>`;
        }
    }

    // Switch campaign when dropdown changes
    campaignSelect.addEventListener('change', (e) => {
        const selectedId = e.target.value;
        if (selectedId) {
            history.pushState(null, '', `/leads?id=${selectedId}`);
            loadCampaign(selectedId);
        }
    });

    // Load Most Recent Campaign from SQLite
    async function loadLatestCampaign() {
        renderLoadingState();
        try {
            const res = await fetch('/api/latest-leads');
            const data = await res.json();

            if (data.success && data.campaign && data.leads && data.leads.length > 0) {
                currentCampaign = data.campaign;
                currentLeads = data.leads;
                campaignSelect.value = currentCampaign.id;
                renderCampaignUI(currentCampaign, currentLeads);
            } else {
                renderEmptyState("No saved leads found. Start a new client search from the setup page!");
            }
        } catch (err) {
            console.error(err);
            renderEmptyState("Error loading prospects from database.");
        }
    }

    // Load Specific Campaign from SQLite
    async function loadCampaign(campaignId) {
        renderLoadingState();
        try {
            const res = await fetch(`/api/campaign/${campaignId}`);
            const data = await res.json();

            if (data.success && data.campaign) {
                currentCampaign = data.campaign;
                currentLeads = data.leads || [];
                campaignSelect.value = currentCampaign.id;
                renderCampaignUI(currentCampaign, currentLeads);
            } else {
                renderEmptyState("Selected campaign was not found in database.");
            }
        } catch (err) {
            console.error(err);
            renderEmptyState("Error loading campaign details.");
        }
    }

    // Render Campaign Header, KPIs and Table
    function renderCampaignUI(campaign, leads) {
        pageHeading.textContent = `${campaign.niche} Decision Makers`;
        pageSubtitle.textContent = `📍 ${campaign.location} • 📅 Saved on ${campaign.created_at} • ${leads.length} Verified Prospects`;

        kpiTotalLeads.textContent = campaign.qualified_leads || leads.length;
        kpiPhones.textContent = leads.filter(l => l.phone || l.email).length;

        applyCurrentFilters();
    }

    // Apply filters
    function applyCurrentFilters() {
        let filtered = currentLeads;

        if (selectedPlatformFilter !== 'all') {
            filtered = filtered.filter(l => (l.platform || 'linkedin') === selectedPlatformFilter);
        }

        const query = searchFilter.value.toLowerCase().trim();
        if (query) {
            filtered = filtered.filter(l => 
                (l.name && l.name.toLowerCase().includes(query)) ||
                (l.phone && l.phone.toLowerCase().includes(query)) ||
                (l.email && l.email.toLowerCase().includes(query)) ||
                (l.address && l.address.toLowerCase().includes(query)) ||
                (l.company && l.company.toLowerCase().includes(query)) ||
                (l.title_role && l.title_role.toLowerCase().includes(query)) ||
                (l.pain_point && l.pain_point.toLowerCase().includes(query))
            );
        }

        renderLeadsTable(filtered);
    }

    // Render Table Rows with CodeCreatives Pain Point & Pitch Action
    function renderLeadsTable(leads) {
        if (!leads || leads.length === 0) {
            leadsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-16 text-center text-slate-500">
                        <div class="flex flex-col items-center justify-center space-y-2">
                            <i data-lucide="inbox" class="w-8 h-8 text-slate-600"></i>
                            <p class="text-sm font-medium text-slate-400">No prospects matched your search query.</p>
                        </div>
                    </td>
                </tr>
            `;
            footerCount.textContent = `Showing 0 prospects`;
            lucide.createIcons();
            return;
        }

        leadsTableBody.innerHTML = leads.map((lead, i) => {
            const hasPhone = Boolean(lead.phone);
            const hasEmail = Boolean(lead.email);

            let contactDisplay = '<span class="text-slate-500 italic text-[11px]">Direct via LinkedIn</span>';
            if (hasEmail && hasPhone) {
                contactDisplay = `
                    <div class="space-y-0.5">
                        <div class="text-brand-300 font-mono font-medium text-[11px]">${lead.email}</div>
                        <div class="text-slate-400 font-mono text-[10px]">${lead.phone}</div>
                    </div>
                `;
            } else if (hasEmail) {
                contactDisplay = `<div class="text-brand-300 font-mono font-medium text-[11px]">${lead.email}</div>`;
            } else if (hasPhone) {
                contactDisplay = `<div class="text-slate-300 font-mono font-medium text-[11px]">${lead.phone}</div>`;
            }

            const painPointText = lead.pain_point || "Needs custom modern web portal & operational workflow automation.";

            return `
                <tr class="hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-4 font-mono text-slate-500 text-[11px]">${i + 1}</td>
                    <td class="py-3.5 px-4 font-semibold text-white">
                        <div class="text-sm font-bold text-white">${lead.name}</div>
                        <span class="text-[11px] text-brand-300 font-medium block truncate max-w-[200px]">${lead.title_role || 'Founder & CEO'}</span>
                    </td>
                    <td class="py-3.5 px-4">
                        <div class="font-medium text-slate-200 text-xs">${lead.company || 'Private Enterprise'}</div>
                        <div class="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <i data-lucide="map-pin" class="w-3 h-3 text-slate-500"></i>
                            <span>${lead.address || 'United Kingdom / United States'}</span>
                        </div>
                    </td>
                    <td class="py-3.5 px-4">${contactDisplay}</td>
                    <td class="py-3.5 px-4 max-w-xs">
                        <div class="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-[11px] leading-snug">
                            <span class="font-bold text-amber-300">💡 Opportunity:</span> ${painPointText}
                        </div>
                    </td>
                    <td class="py-3.5 px-4 text-center">
                        <button type="button" onclick="openPitchModalForIndex(${i})" class="px-3 py-1.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-500/20 transition inline-flex items-center gap-1.5 whitespace-nowrap">
                            <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                            <span>Generate Pitch</span>
                        </button>
                    </td>
                    <td class="py-3.5 px-4 text-right">
                        <a href="${lead.target_url || lead.maps_url || 'https://www.linkedin.com'}" target="_blank" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 text-xs font-semibold border border-sky-500/30 transition">
                            <i data-lucide="linkedin" class="w-3 h-3"></i>
                            <span>Profile ↗</span>
                        </a>
                    </td>
                </tr>
            `;
        }).join('');

        footerCount.textContent = `Showing ${leads.length} of ${currentLeads.length} decision makers`;
        lucide.createIcons();
    }

    // --- PITCH GENERATOR LOGIC (TAILORED FOR CODECREATIVES) ---

    window.openPitchModalForIndex = function(index) {
        const lead = currentLeads[index];
        if (!lead) return;

        activeProspect = lead;
        pitchModalName.textContent = lead.name;
        pitchModalCompany.textContent = `(${lead.company})`;
        pitchModalPain.textContent = `💡 Opportunity: ${lead.pain_point || 'Custom Web Development & Software Portal'}`;
        btnOpenLinkedinProfile.href = lead.target_url || 'https://www.linkedin.com';

        renderActivePitchContent();
        pitchModal.classList.remove('hidden');
        lucide.createIcons();
    };

    // Close Modal
    btnClosePitchModal.addEventListener('click', () => {
        pitchModal.classList.add('hidden');
    });

    // Pitch Tabs Switcher
    pitchTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-pitch-tab');
            currentPitchTab = target;

            pitchTabs.forEach(t => {
                t.className = 'pitch-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition';
            });
            tab.className = 'pitch-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-600 text-white border border-brand-500 transition';

            renderActivePitchContent();
        });
    });

    function renderActivePitchContent() {
        if (!activeProspect) return;

        const firstName = activeProspect.name.split(' ')[0];
        const company = activeProspect.company || 'your team';
        const pain = activeProspect.pain_point || 'custom software and web performance bottlenecks';

        let pitchText = '';

        if (currentPitchTab === 'note') {
            // LinkedIn Connection Note (< 300 chars)
            pitchContentLabel.textContent = 'LinkedIn Connection Request Note (<300 chars)';
            pitchText = `Hi ${firstName}, came across your work at ${company}—really impressed! We build custom web apps & portals at CodeCreatives (codecreatives.com). Would love to connect and share a quick free audit on streamlining your tech workflows. Cheers!`;
            if (pitchText.length > 300) {
                pitchText = `Hi ${firstName}, saw your work at ${company}! We build custom web apps at CodeCreatives (codecreatives.com). Would love to connect and share a quick 2-min UX/tech audit for your team. Cheers!`;
            }
            pitchCharCount.textContent = `${pitchText.length} / 300 chars`;
            pitchCharCount.className = pitchText.length <= 300 ? 'font-mono text-[11px] text-emerald-400 font-bold' : 'font-mono text-[11px] text-rose-400 font-bold';

        } else if (currentPitchTab === 'dm') {
            // LinkedIn DM / InMail Pitch
            pitchContentLabel.textContent = 'LinkedIn Direct Message / InMail Pitch (High Response)';
            pitchText = `Hey ${firstName}, hope you're having a productive week!

I noticed ${company} and wanted to reach out because we specialize in building fast, modern web portals and custom software at CodeCreatives (codecreatives.com).

A lot of ${activeProspect.category || 'growing businesses'} we work with struggle with ${pain.toLowerCase()}

We recently helped similar teams build scalable React/Laravel web apps that cut manual operational hours by 40% and boost client conversions.

Would you be open to a quick 2-minute video audit of your current tech/web setup with 3 actionable improvements you can implement right away? No pitch, just value.

Best,
CodeCreatives Team
Portfolio: https://codecreatives.com`;
            pitchCharCount.textContent = `${pitchText.length} chars (Optimal for InMail)`;
            pitchCharCount.className = 'font-mono text-[11px] text-brand-300';

        } else if (currentPitchTab === 'email') {
            // Cold Email Template
            pitchContentLabel.textContent = 'Cold Email Template (Ready to Send)';
            pitchText = `Subject: Quick idea for ${company}'s web platform / software

Hi ${firstName},

I was reviewing ${company} and noticed an opportunity to enhance your digital workflows and user experience.

At CodeCreatives (https://codecreatives.com), we build custom web applications, SaaS MVPs, and client portals (React, Node, Laravel, Next.js) for high-growth US & UK businesses.

We typically help teams solve:
👉 ${pain}
👉 Modernizing slow websites into high-converting digital platforms
👉 Building custom internal dashboards & automated client portals

I put together a few specific thoughts on how ${company} could streamline its digital setup. Would you be open to a quick 5-minute chat or a short video walk-through this week?

Best regards,
CodeCreatives Team
Web: https://codecreatives.com
Email: admin@codecreatives.com
WhatsApp: +92 331 2840615`;
            pitchCharCount.textContent = `${pitchText.length} chars (Complete Email)`;
            pitchCharCount.className = 'font-mono text-[11px] text-brand-300';
        }

        pitchTextContent.value = pitchText;
    }

    // Copy Pitch Text Handler
    btnCopyPitchText.addEventListener('click', () => {
        if (!pitchTextContent.value) return;
        navigator.clipboard.writeText(pitchTextContent.value);
        showToast('Pitch copied to clipboard! Paste directly into LinkedIn.');
    });

    // Loading State
    function renderLoadingState() {
        leadsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="py-20 text-center text-slate-400">
                    <div class="flex flex-col items-center justify-center space-y-3">
                        <div class="w-8 h-8 border-3 border-brand-400 border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-xs font-medium">Loading verified LinkedIn decision makers from database...</p>
                    </div>
                </td>
            </tr>
        `;
    }

    // Empty State
    function renderEmptyState(message) {
        leadsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="py-20 text-center text-slate-500">
                    <div class="flex flex-col items-center justify-center space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
                            <i data-lucide="briefcase" class="w-6 h-6"></i>
                        </div>
                        <p class="text-sm font-semibold text-slate-300">${message}</p>
                        <a href="/" class="mt-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-1.5">
                            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                            <span>Search US & UK Decision Makers</span>
                        </a>
                    </div>
                </td>
            </tr>
        `;
        footerCount.textContent = `0 prospects`;
        lucide.createIcons();
    }

    // Live Search
    searchFilter.addEventListener('input', applyCurrentFilters);

    // Delete Campaign Handler
    btnDeleteCampaign.addEventListener('click', async () => {
        if (!currentCampaign) return;
        if (!confirm(`Are you sure you want to delete this campaign: "${currentCampaign.niche} (${currentCampaign.location})"?`)) {
            return;
        }

        try {
            const res = await fetch(`/api/delete-campaign/${currentCampaign.id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                showToast('Campaign deleted!');
                await loadCampaignsDropdown();
                await loadLatestCampaign();
            } else {
                showToast(data.error || 'Failed to delete', 'error');
            }
        } catch (err) {
            showToast('Error deleting campaign', 'error');
        }
    });

    // Copy All Contacts
    btnCopyPhones.addEventListener('click', () => {
        if (!currentLeads || currentLeads.length === 0) {
            showToast('No prospects available to copy', 'error');
            return;
        }

        const contacts = currentLeads
            .map(l => `${l.name} (${l.title_role} at ${l.company}): ${l.email || ''} | ${l.target_url || ''}`)
            .join('\n');

        if (contacts) {
            navigator.clipboard.writeText(contacts);
            showToast(`Copied all prospect details & LinkedIn links!`);
        }
    });

    // Export Excel & CSV Handlers
    if (btnExportCsv) btnExportCsv.addEventListener('click', () => exportFile('csv'));
    if (btnExportExcel) btnExportExcel.addEventListener('click', () => exportFile('excel'));
    if (btnExportExcel2) btnExportExcel2.addEventListener('click', () => exportFile('excel'));

    async function exportFile(format) {
        if (!currentLeads || currentLeads.length === 0) {
            showToast('No prospects to export', 'error');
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
            a.download = `codecreatives_linkedin_leads.${format === 'excel' ? 'xlsx' : 'csv'}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            showToast(`Downloaded LinkedIn leads as ${format.toUpperCase()}!`);
        } catch (err) {
            showToast('Export error: ' + err.message, 'error');
        }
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

document.addEventListener('DOMContentLoaded', initDashboard);

// Event Listeners
document.getElementById('refreshBtn').addEventListener('click', () => {
    loadCandidates();
    loadStats();
    loadLogs();
});
document.getElementById('selectAll').addEventListener('change', toggleSelectAll);
document.getElementById('whitelistBtn').addEventListener('click', addToWhitelist);
document.getElementById('deleteBtn').addEventListener('click', deleteSelected);
document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
document.getElementById('resetHistoryBtn').addEventListener('click', resetProcessedHistory);
document.getElementById('exportReportBtn').addEventListener('click', exportReport);
document.getElementById('filterRisk').addEventListener('change', () => { loadCandidates(); });

// Global Variables
let currentCandidates = [];
let sortCol = 'date';
let sortAsc = false;

function sortTable(col) {
    if (sortCol === col) {
        sortAsc = !sortAsc;
    } else {
        sortCol = col;
        sortAsc = true;
    }
    renderTable();
}

// Helper to convert digits to Persian
function toPersianDigits(n) {
    if (n === undefined || n === null) return '۰';
    const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return n.toString().replace(/\d/g, x => farsiDigits[x]);
}

// --- Initialization ---
async function initDashboard() {
    // Setup Tabs
    function switchTab(tabId) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        
        document.getElementById(tabId).classList.add('active');
        document.querySelector(`.tab-btn[data-tab="${tabId}"]`).classList.add('active');
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.getAttribute('data-tab'));
        });
    });

    await Promise.all([
        loadCandidates(),
        loadStats(),
        loadSettings(),
        loadLogs(),
        loadReports()
    ]);
    
    // Auto-refresh stats every 5 seconds
    setInterval(() => {
        loadStats();
        loadReports();
    }, 5000);

    // Handle image load errors globally (since inline onerror is blocked by CSP)
    document.addEventListener('error', function(e) {
        if (e.target.tagName === 'IMG' && e.target.classList.contains('avatar')) {
            e.target.src = 'icons/icon48.png';
            e.target.onerror = null; // Prevent infinite loop
        }
    }, true);
}

// --- Stats & Charts ---
async function loadStats() {
    const result = await chrome.storage.local.get(['stats', 'settings', 'detectorState', 'history']);
    const stats = result.stats || {};
    const settings = result.settings || {};
    const state = result.detectorState || 'IDLE';
    const history = result.history || [];

    // Update Text Stats
    document.getElementById('totalFollowers').innerText = toPersianDigits(stats.totalFollowers?.toLocaleString() || '0');
    document.getElementById('avgLikes').innerText = toPersianDigits(stats.avgLikes?.toFixed(1) || '0');
    
    // Active Followers %
    const total = stats.totalFollowers || 0;
    const engaged = stats.engagedCount || 0;
    const activePercent = total > 0 ? ((engaged / total) * 100).toFixed(1) : 0;
    document.getElementById('activeFollowers').innerText = `${toPersianDigits(activePercent)}%`;
    
    document.getElementById('totalRemoved').innerText = toPersianDigits(stats.unfollowed?.toLocaleString() || '0');

    // Update Prediction & Status
    document.getElementById('systemStatus').innerText = state;
    document.getElementById('limitPerHour').innerText = toPersianDigits(settings.maxHourlyUnfollows || 15);
    document.getElementById('limitPerDay').innerText = toPersianDigits(settings.maxDailyUnfollows || 100);

    // Time Remaining Calculation
    if (state === 'RUNNING' && stats.processingSpeed > 0) {
        const remaining = (stats.totalFollowers || 0) - (stats.analyzed || 0);
        if (remaining > 0) {
            const minutesLeft = Math.ceil(remaining / stats.processingSpeed);
            const hours = Math.floor(minutesLeft / 60);
            const mins = minutesLeft % 60;
            document.getElementById('timeRemaining').innerText = `${toPersianDigits(hours)}ساعت ${toPersianDigits(mins)}دقیقه`;
        } else {
            document.getElementById('timeRemaining').innerText = 'پایان یافته';
        }
    } else {
        document.getElementById('timeRemaining').innerText = '--:--';
    }

    // Render Chart
    renderChart(history);
}

function renderChart(history) {
    // history format: [{date: '2023-10-01', count: 1000}, ...]
    if (!history || history.length < 2) return;

    const svg = document.getElementById('chartSvg');
    svg.innerHTML = ''; // Clear existing
    
    const width = 800;
    const height = 250;
    const padding = 40;

    // Normalize Data
    const counts = history.map(h => h.count);
    const minVal = Math.min(...counts);
    const maxVal = Math.max(...counts);
    const range = maxVal - minVal || 1;

    // Create Path
    let pathD = `M ${padding} ${height - padding}`; // Start
    
    const xStep = (width - 2 * padding) / (history.length - 1);
    
    const points = history.map((point, index) => {
        const x = padding + (index * xStep);
        const y = height - padding - ((point.count - minVal) / range) * (height - 2 * padding);
        return {x, y, label: point.date, val: toPersianDigits(point.count)};
    });

    // Draw Line
    let d = `M ${points[0].x} ${points[0].y}`;
    points.forEach(p => d += ` L ${p.x} ${p.y}`);
    
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#3498db");
    path.setAttribute("stroke-width", "3");
    svg.appendChild(path);

    // Draw Points
    points.forEach(p => {
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", p.x);
        circle.setAttribute("cy", p.y);
        circle.setAttribute("r", "4");
        circle.setAttribute("fill", "#2c3e50");
        svg.appendChild(circle);
        
        // Tooltip text (simplified as label)
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", p.x);
        text.setAttribute("y", p.y - 10);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-size", "10");
        text.textContent = p.val;
        svg.appendChild(text);
    });
}

// --- Settings ---
async function loadSettings() {
    const result = await chrome.storage.local.get(['settings']);
    const settings = result.settings || {};
    
    if (settings.activityLevel) document.getElementById('activityLevel').value = settings.activityLevel;
    if (settings.minDelay) document.getElementById('baseDelay').value = settings.minDelay;
    if (settings.mode) document.getElementById('mode').value = settings.mode;
    if (settings.actionType) document.getElementById('actionType').value = settings.actionType;
    if (settings.minPosts) document.getElementById('minPosts').value = settings.minPosts;
    if (settings.maxFollowingRatio) document.getElementById('maxFollowingRatio').value = settings.maxFollowingRatio;
}

async function saveSettings() {
    const activityLevel = document.getElementById('activityLevel').value;
    const baseDelay = parseInt(document.getElementById('baseDelay').value);
    const mode = document.getElementById('mode').value;
    const actionType = document.getElementById('actionType').value;
    const minPosts = parseInt(document.getElementById('minPosts').value);
    const maxFollowingRatio = parseInt(document.getElementById('maxFollowingRatio').value);
    
    const result = await chrome.storage.local.get(['settings']);
    const currentSettings = result.settings || {};

    const newSettings = {
        ...currentSettings,
        activityLevel,
        mode,
        actionType,
        minDelay: baseDelay,
        maxDelay: baseDelay * 3, // Auto-adjust max delay
        minPosts,
        maxFollowingRatio
    };

    await chrome.storage.local.set({ settings: newSettings });
    alert('✅ تنظیمات با موفقیت ذخیره شد. برای اعمال تغییرات صفحه اینستاگرام را رفرش کنید.');
}

async function resetProcessedHistory() {
    if (!confirm('آیا مطمئن هستید؟ این کار باعث می‌شود تمام فالوورهایی که قبلاً بررسی شده‌اند دوباره بررسی شوند و نشانگر جستجو (Cursor) به ابتدا بازگردد.\n\n(لیست سفید و کاندیداهای حذف پاک نمی‌شوند)')) return;

    await chrome.storage.local.set({ 
        processedUsers: [],
        nextCursor: null, // Reset cursor to trigger V1 API on next run
        detectorState: 'IDLE' // Stop current run
    });
    
    // Notify content script to update state if running
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if(tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, {action: 'STOP'});
        }
    });

    alert('✅ حافظه و نشانگر پاک شد. برای شروع با متد جدید (V1 API) صفحه اینستاگرام را رفرش کنید.');
}

async function loadLogs() {
    const result = await chrome.storage.local.get(['logs']);
    const logs = result.logs || [];
    const container = document.getElementById('logsContainer');
    
    container.innerHTML = logs.map(l => `<div>[${l.timestamp}] ${l.message}</div>`).reverse().join('');
}

// --- Candidates Management (Existing Logic) ---
async function loadCandidates() {
    const result = await chrome.storage.local.get(['fakeCandidates']);
    currentCandidates = result.fakeCandidates || [];
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('tableBody');
    const emptyState = document.getElementById('emptyState');
    const filterRisk = document.getElementById('filterRisk').value;
    
    tbody.innerHTML = '';

    let filtered = currentCandidates.filter(item => {
        if (filterRisk === 'ALL') return true;
        if (filterRisk === 'HIGH') return item.analysis.score >= 80;
        if (filterRisk === 'MEDIUM') return item.analysis.score < 80 && item.analysis.score >= 50;
        return true;
    });

    // Sorting
    filtered.sort((a, b) => {
        let valA, valB;
        if (sortCol === 'username') {
            valA = a.user.username;
            valB = b.user.username;
            return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else if (sortCol === 'score') {
            valA = a.analysis.score;
            valB = b.analysis.score;
        } else if (sortCol === 'date') {
            valA = a.detectedAt || 0;
            valB = b.detectedAt || 0;
        }
        return sortAsc ? valA - valB : valB - valA;
    });

    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    emptyState.style.display = 'none';

    filtered.forEach(item => {
        const user = item.user;
        const analysis = item.analysis;
        const tr = document.createElement('tr');
        
        const scoreClass = analysis.score >= 80 ? 'score-high' : 'score-med';
        const date = new Date(item.detectedAt).toLocaleString('fa-IR');

        tr.innerHTML = `
            <td><input type="checkbox" class="user-checkbox" value="${user.pk}" data-username="${user.username}"></td>
            <td>
                <div class="user-info">
                    <img src="${user.profile_pic_url}" class="avatar">
                    <div>
                        <a href="https://instagram.com/${user.username}" target="_blank" style="text-decoration: none; color: #2c3e50; font-weight: bold;">${user.username}</a>
                        <div style="font-size: 12px; color: #999;">${user.full_name || ''}</div>
                    </div>
                </div>
            </td>
            <td><span class="score-badge ${scoreClass}">${toPersianDigits(analysis.score)}</span></td>
            <td class="reasons">${analysis.reasons.join('، ')}</td>
            <td style="font-size: 12px; color: #888;">${date}</td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleSelectAll(e) {
    const checkboxes = document.querySelectorAll('.user-checkbox');
    checkboxes.forEach(cb => cb.checked = e.target.checked);
}

function getSelectedUsers() {
    const checkboxes = document.querySelectorAll('.user-checkbox:checked');
    return Array.from(checkboxes).map(cb => ({
        pk: cb.value,
        username: cb.getAttribute('data-username')
    }));
}

async function addToWhitelist() {
    const selected = getSelectedUsers();
    if (selected.length === 0) return alert('لطفاً حداقل یک کاربر را انتخاب کنید.');

    const result = await chrome.storage.local.get(['settings', 'fakeCandidates']);
    let whitelist = result.settings?.whitelist || [];
    let candidates = result.fakeCandidates || [];

    selected.forEach(u => {
        if (!whitelist.includes(u.username)) whitelist.push(u.username);
    });

    candidates = candidates.filter(c => !selected.find(s => s.pk === c.user.pk));

    await chrome.storage.local.set({
        settings: { ...result.settings, whitelist },
        fakeCandidates: candidates
    });

    showMessage(`✅ ${toPersianDigits(selected.length)} کاربر به لیست سفید اضافه شدند.`, 'success');
    loadCandidates();
}

async function deleteSelected() {
    const selected = getSelectedUsers();
    if (selected.length === 0) return alert('لطفاً حداقل یک کاربر را انتخاب کنید.');

    if (!confirm(`آیا مطمئن هستید که می‌خواهید ${toPersianDigits(selected.length)} کاربر را آنفالو کنید؟ این عملیات برگشت‌ناپذیر است.`)) return;

    try {
        const tabs = await chrome.tabs.query({url: "https://www.instagram.com/*"});
        if (tabs.length === 0) {
            alert('❌ لطفاً یک تب اینستاگرام باز کنید تا عملیات انجام شود.');
            return;
        }

        const activeTab = tabs[0];
        chrome.tabs.sendMessage(activeTab.id, {
            action: 'UNFOLLOW_BATCH',
            users: selected.map(s => s.pk)
        }, (response) => {
            if (chrome.runtime.lastError) {
                showMessage('❌ خطا در ارتباط با اینستاگرام. صفحه را رفرش کنید.', 'error');
            } else {
                showMessage('🚀 عملیات حذف شروع شد. می‌توانید پیشرفت را در لاگ‌ها ببینید.', 'success');
            }
        });
    } catch (e) {
        console.error(e);
        showMessage('❌ خطای سیستمی.', 'error');
    }
}

function showMessage(msg, type) {
    const el = document.getElementById('statusMessage');
    el.innerText = msg;
    el.style.display = 'block';
    el.style.background = type === 'success' ? '#d4edda' : '#f8d7da';
    el.style.color = type === 'success' ? '#155724' : '#721c24';
    setTimeout(() => el.style.display = 'none', 5000);

    // Store log
    const timestamp = new Date().toLocaleTimeString('fa-IR');
    const message = msg;
    chrome.storage.local.get(['logs'], (result) => {
        if (chrome.runtime.lastError) return;
        const logs = result.logs || [];
        // Limit stored logs to prevent memory issues but keep enough history
        logs.push({ message, type, timestamp });
        if (logs.length > 200) logs.shift(); // Increased from 50 to 200 for better visibility
        chrome.storage.local.set({ logs });
    });
}

// --- Reports & Exports ---
async function loadReports() {
    const result = await chrome.storage.local.get(['stats', 'detectorState', 'history', 'fakeCandidates']);
    const stats = result.stats || {};
    const state = result.detectorState || 'IDLE';
    const startTime = stats.startTime ? new Date(stats.startTime) : null;
    
    // Duration
    if (startTime && state === 'RUNNING') {
        const diff = new Date() - startTime;
        const mins = Math.floor(diff / 60000);
        document.getElementById('reportDuration').innerText = `${toPersianDigits(mins)} دقیقه`;
        document.getElementById('reportStartTime').innerText = startTime.toLocaleTimeString('fa-IR');
    } else {
        document.getElementById('reportDuration').innerText = '0 دقیقه';
        document.getElementById('reportStartTime').innerText = '--:--';
    }

    // Speed
    const speed = stats.processingSpeed ? stats.processingSpeed.toFixed(1) : 0;
    document.getElementById('reportSpeed').innerText = `${toPersianDigits(speed)}/دقیقه`;

    // Health Score (Inverse of Fake Ratio)
    const total = stats.analyzed || 0; // Use analyzed count for accuracy
    const fake = stats.fakeDetected || 0; // Use correct property name
    let health = 100;
    if (total > 0) {
        health = Math.max(0, 100 - Math.round((fake / total) * 100));
    }
    document.getElementById('healthScore').innerText = toPersianDigits(health);

    // Summary Table
    document.getElementById('repAnalyzed').innerText = toPersianDigits(stats.analyzed || 0);
    document.getElementById('repFake').innerText = toPersianDigits(stats.fakeDetected || 0);
    document.getElementById('repAction').innerText = toPersianDigits(stats.unfollowed || 0);
    
    const errors = stats.errors || 0; // Use correct property name
    const errRate = stats.analyzed > 0 ? ((errors / stats.analyzed) * 100).toFixed(1) : 0;
    document.getElementById('repErrors').innerText = `${toPersianDigits(errRate)}%`;
}

async function exportReport() {
    const result = await chrome.storage.local.get(['fakeCandidates', 'stats', 'history']);
    const candidates = result.fakeCandidates || [];
    const stats = result.stats || {};
    
    let csvContent = "\uFEFF"; // BOM for UTF-8 Excel support
    csvContent += "نام کاربری,نام کامل,امتیاز,دلایل,وضعیت,تاریخ شناسایی\n";

    candidates.forEach(item => {
        const user = item.user;
        const analysis = item.analysis;
        const reasons = analysis.reasons.join('; ');
        const date = new Date(item.detectedAt).toLocaleString('fa-IR');
        
        csvContent += `${user.username},${user.full_name || ''},${analysis.score},"${reasons}",شناسایی شده,${date}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `insta_report_${new Date().toLocaleDateString('fa-IR')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
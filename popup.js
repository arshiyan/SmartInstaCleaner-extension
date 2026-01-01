document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const startBtn = document.getElementById('startBtn');
    const dryRunBtn = document.getElementById('dryRunBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const stopBtn = document.getElementById('stopBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const statusIndicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('statusText');
    const logsContainer = document.getElementById('logsContainer');

    // Stats Elements
    const statTotal = document.getElementById('statTotal');
    const statAnalyzed = document.getElementById('statAnalyzed');
    const statFake = document.getElementById('statFake');
    const statRemoved = document.getElementById('statRemoved');
    const statHuman = document.getElementById('statHuman');

    // State
    let isRunning = false;
    let isPaused = false;

    const logSearchInput = document.getElementById('logSearchInput');
    const logFilterType = document.getElementById('logFilterType');

    // Helper to convert digits to Persian
    function toPersianDigits(n) {
        if (n === undefined || n === null) return '۰';
        const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        return n.toString().replace(/\d/g, x => farsiDigits[x]);
    }

    function filterLogs() {
        const query = logSearchInput.value.toLowerCase();
        const typeFilter = logFilterType.value;
        const logs = logsContainer.getElementsByClassName('log-entry');

        for (let log of logs) {
            const text = log.textContent.toLowerCase();
            const type = log.classList.contains('info') ? 'info' :
                         log.classList.contains('success') ? 'success' :
                         log.classList.contains('warning') ? 'warning' :
                         log.classList.contains('error') ? 'error' : 'other';
            
            const matchesQuery = text.includes(query);
            const matchesType = typeFilter === 'all' || type === typeFilter;

            if (matchesQuery && matchesType) {
                log.style.display = 'block';
            } else {
                log.style.display = 'none';
            }
        }
    }

    logSearchInput.addEventListener('input', filterLogs);
    logFilterType.addEventListener('change', filterLogs);

    // Load initial state
    chrome.storage.local.get(['detectorState', 'stats', 'logs'], (result) => {
        if (result.detectorState) {
            updateUIState(result.detectorState);
        }
        if (result.stats) {
            updateStats(result.stats);
        }
        if (result.logs) {
            result.logs.forEach(log => addLog(log.message, log.type, log.timestamp));
        }
    });

    // Event Listeners
    startBtn.addEventListener('click', () => {
        sendCommand('START');
    });

    dryRunBtn.addEventListener('click', () => {
        sendCommand('START_DRY');
    });

    pauseBtn.addEventListener('click', () => {
        sendCommand('PAUSE');
    });

    stopBtn.addEventListener('click', () => {
        sendCommand('STOP');
    });

    settingsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });

    document.getElementById('dashboardBtn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'dashboard.html' });
    });

    document.getElementById('exportWhitelistBtn').addEventListener('click', () => {
        chrome.storage.local.get(['whitelist'], (result) => {
            if (result.whitelist && result.whitelist.length > 0) {
                const content = result.whitelist.join('\n');
                downloadFile(content, `whitelist-backup-${getTimestamp()}.txt`, 'text/plain;charset=utf-8');
                addLog('پشتیبان‌گیری از وایت‌لیست انجام شد.', 'success');
            } else {
                addLog('وایت‌لیست خالی است.', 'warning');
            }
        });
    });

    document.getElementById('downloadLogsBtn').addEventListener('click', () => {
        chrome.storage.local.get(['logs'], (result) => {
            if (result.logs && result.logs.length > 0) {
                const logText = result.logs.map(l => `[${l.time}] [${l.type}] ${l.msg}`).join('\n');
                downloadFile(logText, `insta-logs-${getTimestamp()}.txt`, 'text/plain;charset=utf-8');
            } else {
                addLog('لاگی برای دانلود وجود ندارد.', 'warning');
            }
        });
    });

    document.getElementById('downloadReportBtn').addEventListener('click', () => {
        chrome.storage.local.get(['report'], (result) => {
            if (result.report && result.report.length > 0) {
                const bom = '\uFEFF'; // BOM for Excel UTF-8 support
                const header = 'Username,ID,Time,Result,Action,Reasons,Score\n';
                const rows = result.report.map(r => 
                    `${r.username},${r.id},${r.time},${r.result},${r.action},"${r.reasons}",${r.score}`
                ).join('\n');
                
                downloadFile(bom + header + rows, `insta-report-${getTimestamp()}.csv`, 'text/csv;charset=utf-8');
            } else {
                addLog('گزارشی برای دانلود وجود ندارد.', 'warning');
            }
        });
    });

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type: type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function getTimestamp() {
        return new Date().toLocaleDateString('fa-IR').replace(/\//g, '-');
    }

    // Message Listener
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === 'STATE_UPDATE') {
            updateUIState(message.state);
        } else if (message.type === 'STATS_UPDATE') {
            updateStats(message.stats);
        } else if (message.type === 'LOG') {
            addLog(message.message, message.level);
        }
    });

    function sendCommand(command) {
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
            if (tabs[0]) {
                // Check if the tab is an Instagram page
                if (tabs[0].url.includes('instagram.com')) {
                    chrome.tabs.sendMessage(tabs[0].id, {action: command}, (response) => {
                        if (chrome.runtime.lastError) {
                            addLog('خطا در ارسال دستور: ' + chrome.runtime.lastError.message, 'error');
                            addLog('لطفاً صفحه را رفرش کنید.', 'warning');
                        } else {
                             addLog(`دستور ${command} ارسال شد.`, 'info');
                        }
                    });
                } else {
                    addLog('لطفاً به سایت اینستاگرام بروید.', 'error');
                }
            } else {
                addLog('تب فعال پیدا نشد.', 'error');
            }
        });
    }

    function updateUIState(state) {
        // state: 'IDLE', 'RUNNING', 'PAUSED'
        statusIndicator.className = 'status-indicator';
        startBtn.disabled = false;
        dryRunBtn.disabled = false;
        pauseBtn.disabled = true;
        stopBtn.disabled = true;

        if (state === 'RUNNING') {
            statusIndicator.classList.add('status-running');
            statusText.textContent = 'در حال اجرا';
            startBtn.disabled = true;
            dryRunBtn.disabled = true;
            pauseBtn.disabled = false;
            stopBtn.disabled = false;
            pauseBtn.textContent = 'توقف موقت';
        } else if (state === 'PAUSED') {
            statusIndicator.classList.add('status-paused');
            statusText.textContent = 'متوقف شده (موقت)';
            startBtn.disabled = true;
            dryRunBtn.disabled = true;
            pauseBtn.disabled = false;
            stopBtn.disabled = false;
            pauseBtn.textContent = 'ادامه';
        } else {
            statusIndicator.classList.add('status-stopped');
            statusText.textContent = 'آماده';
        }
    }

    function updateStats(stats) {
        if (!stats) return;
        statTotal.textContent = toPersianDigits(stats.totalFollowers || 0);
        statAnalyzed.textContent = toPersianDigits(stats.analyzed || 0);
        statFake.textContent = toPersianDigits(stats.fakesFound || stats.fakeDetected || 0);
        statRemoved.textContent = toPersianDigits(stats.unfollowed || 0);
        statHuman.textContent = toPersianDigits(stats.humanActions || 0);
    }

    function addLog(message, type = 'info', timestamp = null) {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        const timeStr = timestamp ? timestamp : new Date().toLocaleTimeString('fa-IR');
        entry.textContent = `[${timeStr}] ${message}`;
        
        // Apply current filter
        const query = logSearchInput.value.toLowerCase();
        const typeFilter = logFilterType.value;
        const text = entry.textContent.toLowerCase();
        const matchesQuery = text.includes(query);
        const matchesType = typeFilter === 'all' || type === typeFilter;
        
        if (!matchesQuery || !matchesType) {
            entry.style.display = 'none';
        }

        logsContainer.appendChild(entry);
        logsContainer.scrollTop = logsContainer.scrollHeight;
    }
});

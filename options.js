// Default settings
const defaultSettings = {
    minDelay: 15000,
    maxDelay: 45000,
    maxDailyUnfollows: 100,
    maxHourlyUnfollows: 15,
    checkEngagement: true,
    minPosts: 3,
    maxFollowingRatio: 50,
    whitelist: []
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('optionsForm').addEventListener('submit', saveOptions);

function restoreOptions() {
    chrome.storage.local.get(['settings', 'engagedUsers', 'engagedUsernames'], (result) => {
        const settings = { ...defaultSettings, ...(result.settings || {}) };
        
        document.getElementById('minDelay').value = settings.minDelay;
        document.getElementById('maxDelay').value = settings.maxDelay;
        document.getElementById('maxDailyUnfollows').value = settings.maxDailyUnfollows;
        document.getElementById('maxHourlyUnfollows').value = settings.maxHourlyUnfollows;
        document.getElementById('checkEngagement').checked = settings.checkEngagement;
        document.getElementById('minPosts').value = settings.minPosts;
        document.getElementById('maxFollowingRatio').value = settings.maxFollowingRatio;
        document.getElementById('whitelist').value = settings.whitelist.join(', ');
        document.getElementById('mode').value = settings.mode || 'SCAN';
        document.getElementById('actionType').value = settings.actionType || 'REMOVE_FOLLOWER';

        // Show engaged users
        // Prefer usernames if available, otherwise fallback to IDs (though IDs are useless for user)
        const engagedUsernames = result.engagedUsernames || [];
        const engagedIDs = result.engagedUsers || [];
        
        if (engagedUsernames.length > 0) {
            document.getElementById('engagedUsersDisplay').value = engagedUsernames.join(', ');
        } else if (engagedIDs.length > 0) {
             document.getElementById('engagedUsersDisplay').value = `(IDs only): ${engagedIDs.join(', ')}`;
        } else {
             document.getElementById('engagedUsersDisplay').value = '';
        }
    });
}

// Add event listener for "Add to Whitelist" button
document.getElementById('addToWhitelistBtn').addEventListener('click', () => {
    const engagedUsersText = document.getElementById('engagedUsersDisplay').value;
    if (!engagedUsersText) return;

    const currentWhitelist = document.getElementById('whitelist').value;
    const newWhitelist = currentWhitelist 
        ? currentWhitelist + ', ' + engagedUsersText 
        : engagedUsersText;
    
    // Remove duplicates
    const uniqueUsers = [...new Set(newWhitelist.split(',').map(s => s.trim()).filter(s => s))];
    document.getElementById('whitelist').value = uniqueUsers.join(', ');
    
    // Visual feedback
    const btn = document.getElementById('addToWhitelistBtn');
    const originalText = btn.innerText;
    btn.innerText = 'اضافه شد!';
    btn.style.backgroundColor = '#2ecc71';
    setTimeout(() => {
        btn.innerText = originalText;
        btn.style.backgroundColor = '#27ae60';
    }, 2000);
});

function saveOptions(e) {
    e.preventDefault();
    
    const whitelist = document.getElementById('whitelist').value
        .split(',')
        .map(s => s.trim())
        .filter(s => s);
    
    const mode = document.getElementById('mode').value;
    const actionType = document.getElementById('actionType').value;

    const settings = {
        minDelay: parseInt(document.getElementById('minDelay').value),
        maxDelay: parseInt(document.getElementById('maxDelay').value),
        maxDailyUnfollows: parseInt(document.getElementById('maxDailyUnfollows').value),
        maxHourlyUnfollows: parseInt(document.getElementById('maxHourlyUnfollows').value),
        checkEngagement: document.getElementById('checkEngagement').checked,
        minPosts: parseInt(document.getElementById('minPosts').value),
        maxFollowingRatio: parseFloat(document.getElementById('maxFollowingRatio').value),
        whitelist: whitelist,
        mode: mode,
        actionType: actionType
    };

    chrome.storage.local.set({ settings }, () => {
        const status = document.getElementById('status');
        status.style.display = 'block';
        setTimeout(() => {
            status.style.display = 'none';
        }, 2000);
    });
}

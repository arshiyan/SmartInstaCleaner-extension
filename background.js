chrome.runtime.onInstalled.addListener(() => {
    console.log('Instagram Fake Follower Remover Installed');
    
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

    chrome.storage.local.get(['settings'], (result) => {
        if (!result.settings) {
            chrome.storage.local.set({ settings: defaultSettings });
        }
    });
});

// Optional: Keep service worker active if needed for long operations, 
// though content script does the heavy lifting.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'LOG') {
        // Could save logs centrally here if needed
    }
});

// content.js - Smart Insta Cleaner & Human Simulator (Unified)
// نسخه ۲.۰.۰ - ادغام قابلیت‌های تشخیص هوشمند و شبیه‌سازی رفتار انسانی
// بازنویسی شده با معماری یکپارچه برای حداکثر کارایی و امنیت

(function() {
    class SmartInstaBot {
        constructor() {
            this.config = {
                // 🛡️ تنظیمات ایمنی و محدودیت‌ها (Safety & Limits)
                safetyMode: true,
                maxDailyUnfollows: 60,
                maxHourlyUnfollows: 12,
                
                // ⏱️ تنظیمات زمان‌بندی عمومی (General Timing)
                minDelay: 15000,
                maxDelay: 45000,
                
                // ☕ تنظیمات استراحت و رفتار انسانی (Breaks & Human Behavior)
                breakInterval: { min: 4, max: 8 }, // تعداد عملیات قبل از استراحت
                breakDuration: { min: 2, max: 5 }, // دقیقه استراحت
                humanActionsProbability: 0.3, // احتمال انجام رفتار انسانی بین هر بررسی
                
                // 🎭 تنظیمات شبیه‌سازی دقیق (Detailed Simulation - from InstaHumanAuto)
                simulation: {
                    scrollDuration: { min: 10000, max: 30000 },
                    likesCount: { min: 1, max: 3 },
                    postViewTime: { min: 5000, max: 15000 }
                },

                // 🔍 تنظیمات تشخیص فیک (Fake Detection Logic)
                strictMode: true, // حالت سختگیرانه
                dryRun: false, // حالت آزمایشی (فقط شناسایی)
                thresholds: {
                    fakeScore: 65, // کاهش آستانه برای حساسیت بیشتر در حالت سختگیرانه
                    maxFollowingRatio: 40,
                    minPosts: 1,
                    suspiciousPatterns: [
                        /\d{4,}$/,
                        /^user\d+$/i,
                        /^insta\d+$/i,
                        /^[0-9]+[a-z]+[0-9]+$/i,
                        /^[a-z]+[0-9]{4,}$/i
                    ]
                },
                
                // ⚙️ تنظیمات فنی (Technical)
                fetchPostsCount: 30,
                checkEngagement: true,
                maxReportLogs: 2000 // حداکثر تعداد لاگ‌های گزارش
            };
            
            this.state = {
                isRunning: false,
                isPaused: false,
                mode: 'HYBRID', // HYBRID (Cleaner + Human), HUMAN_ONLY, CLEANER_ONLY
                nextCursor: null, // نشانگر صفحه‌بندی
                stats: {
                    analyzed: 0,
                    fakesFound: 0,
                    unfollowed: 0,
                    hourlyUnfollowed: 0,
                    humanActions: 0, // آمار کارهای انسانی
                    errors: 0,
                    startTime: null,
                    lastHourlyReset: null
                },
                history: {
                    processedIds: new Set(),
                    whitelist: new Set()
                },
                logs: [], // لاگ‌های نمایشی
                report: [] // گزارش جامع برای خروجی
            };

            this.initListeners();
            this.loadState();
        }

        // ----------------------------------------------------------------
        // 💾 مدیریت وضعیت (State Management)
        // ----------------------------------------------------------------

        async loadState() {
            const stored = await chrome.storage.local.get(['whitelist', 'stats', 'processedIds', 'botStatus', 'logs', 'report', 'nextCursor']);
            if (stored.whitelist) {
                this.state.history.whitelist = new Set(stored.whitelist);
            }
            if (stored.stats) {
                // ریست کردن آمار روزانه
                const lastRun = stored.stats.startTime ? new Date(stored.stats.startTime) : new Date();
                const today = new Date();
                if (lastRun.getDate() !== today.getDate()) {
                    stored.stats.unfollowed = 0;
                    stored.stats.humanActions = 0;
                    stored.stats.startTime = new Date().toISOString();
                }

                // ریست کردن آمار ساعتی اگر یک ساعت گذشته باشد
                const lastHourly = stored.stats.lastHourlyReset ? new Date(stored.stats.lastHourlyReset) : new Date();
                if (Date.now() - lastHourly.getTime() > 3600000) { // 1 ساعت
                     stored.stats.hourlyUnfollowed = 0;
                     stored.stats.lastHourlyReset = new Date().toISOString();
                }

                this.state.stats = { ...this.state.stats, ...stored.stats };
            }
            if (stored.processedIds) {
                this.state.history.processedIds = new Set(stored.processedIds);
            }
            if (stored.logs) {
                this.state.logs = stored.logs;
            }
            if (stored.report) {
                this.state.report = stored.report;
            }
            if (stored.nextCursor) {
                this.state.nextCursor = stored.nextCursor;
            }
            
            this.updateUI();

            // شروع خودکار اگر قبلاً در حال اجرا بوده (Resume on Reload)
            if (stored.botStatus === 'RUNNING') {
                this.log('🔄 بازیابی وضعیت قبلی: شروع خودکار...', 'info');
                setTimeout(() => this.start(), 2000);
            }
        }

        async saveState() {
            await chrome.storage.local.set({
                whitelist: Array.from(this.state.history.whitelist),
                stats: this.state.stats,
                processedIds: Array.from(this.state.history.processedIds),
                botStatus: this.state.isRunning ? 'RUNNING' : (this.state.isPaused ? 'PAUSED' : 'IDLE'),
                logs: this.state.logs.slice(-1000), // ذخیره ۱۰۰۰ لاگ آخر
                report: this.state.report.slice(-this.config.maxReportLogs), // ذخیره گزارش‌های اخیر
                nextCursor: this.state.nextCursor
            });
            this.updateUI();
        }

        updateUI() {
            chrome.runtime.sendMessage({
                type: 'STATS_UPDATE',
                stats: this.state.stats
            }).catch(() => {});
            
            chrome.runtime.sendMessage({
                type: 'STATE_UPDATE',
                state: this.state.isRunning ? 'RUNNING' : (this.state.isPaused ? 'PAUSED' : 'IDLE')
            }).catch(() => {});
        }

        initListeners() {
            chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
                if (request.action === 'START') this.start();
                if (request.action === 'START_DRY') { // شروع حالت آزمایشی
                    this.config.dryRun = true;
                    this.start();
                }
                if (request.action === 'STOP') this.stop();
                if (request.action === 'PAUSE') this.pause();
                if (request.action === 'GET_STATUS') this.updateUI();
                sendResponse({received: true});
            });
        }

        // ----------------------------------------------------------------
        // 🎮 کنترل اصلی (Main Control)
        // ----------------------------------------------------------------

        async start() {
            if (this.state.isRunning) return;
            this.state.isRunning = true;
            this.state.isPaused = false;
            if (!this.state.stats.startTime) this.state.stats.startTime = new Date().toISOString();
            if (!this.state.stats.lastHourlyReset) this.state.stats.lastHourlyReset = new Date().toISOString();
            
            this.updateUI();
            const modeText = this.config.dryRun ? 'حالت آزمایشی (بدون حذف)' : 'حالت عملیاتی (حذف خودکار)';
            this.log(`🚀 ربات هوشمند شروع به کار کرد. (${modeText})`, 'highlight');
            
            const userId = await this.getUserId();
            if (!userId) {
                this.log('❌ خطا: شناسه کاربری یافت نشد. لطفا صفحه را رفرش کنید.', 'error');
                this.stop();
                return;
            }

            // ابتدا وایت‌لیست را بررسی/بروزرسانی می‌کنیم
            await this.buildWhitelist();

            // چرخه اصلی
            while (this.state.isRunning) {
                if (this.state.isPaused) {
                    await this.sleep(1000);
                    continue;
                }

                // مدیریت محدودیت ساعتی
                if (Date.now() - new Date(this.state.stats.lastHourlyReset).getTime() > 3600000) {
                    this.state.stats.hourlyUnfollowed = 0;
                    this.state.stats.lastHourlyReset = new Date().toISOString();
                    this.log('⏰ آمار ساعتی ریست شد.', 'info');
                }

                if (this.state.stats.unfollowed >= this.config.maxDailyUnfollows) {
                    this.log('🛑 سقف روزانه تکمیل شد.', 'success');
                    this.stop();
                    break;
                }

                if (this.state.stats.hourlyUnfollowed >= this.config.maxHourlyUnfollows) {
                    this.log('⏳ سقف ساعتی تکمیل شد. استراحت تا ساعت بعد...', 'warning');
                    const waitTime = 3600000 - (Date.now() - new Date(this.state.stats.lastHourlyReset).getTime()) + 60000; // زمان باقی‌مانده + ۱ دقیقه
                    this.log(`💤 خواب زمستانی برای ${Math.ceil(waitTime / 60000)} دقیقه...`, 'highlight');
                    await this.sleep(waitTime);
                    
                    // بعد از بیداری، آمار را ریست کن
                    this.state.stats.hourlyUnfollowed = 0;
                    this.state.stats.lastHourlyReset = new Date().toISOString();
                }

                // دریافت فالوورها
                this.log(`📥 دریافت لیست فالورها (صفحه: ${this.state.nextCursor ? 'بعدی' : 'اول'})...`, 'info');
                let result = await this.fetchFollowers(userId, this.state.nextCursor);
                let followers = result.users;
                
                if (!followers || followers.length === 0) {
                    if (!result.nextCursor) {
                        this.log('✅ لیست فالوورها تمام شد. کار ربات به پایان رسید.', 'success');
                        this.state.nextCursor = null;
                        this.stop();
                        break;
                    }
                    this.log('⚠️ این صفحه خالی بود، رفتن به صفحه بعد...', 'warning');
                    this.state.nextCursor = result.nextCursor;
                    await this.saveState();
                    await this.sleep(5000);
                    continue;
                }

                // ذخیره وضعیت صفحه‌بندی
                this.state.nextCursor = result.nextCursor;
                await this.saveState();

                let batchCount = 0;
                const nextBreak = this.random(this.config.breakInterval.min, this.config.breakInterval.max);

                for (let user of followers) {
                    if (!this.state.isRunning) break;
                    if (this.state.isPaused) {
                        while (this.state.isPaused && this.state.isRunning) await this.sleep(1000);
                    }
                    
                    const targetId = String(user.pk || user.id);

                    // بررسی تکراری
                    if (this.state.history.processedIds.has(targetId)) continue;
                    this.state.history.processedIds.add(targetId);
                    await this.saveState();

                    // بررسی وایت‌لیست
                    if (this.state.history.whitelist.has(targetId)) {
                        this.log(`✅ ${user.username} در وایت‌لیست است.`, 'gray');
                        continue;
                    }

                    // 🧠 رفتار انسانی قبل از آنالیز
                    if (Math.random() < this.config.humanActionsProbability) {
                        this.log('🤖 اجرای سناریوی رفتار انسانی...', 'info');
                        await this.performHumanTask(); // ترکیب شده از InstaHumanAuto
                        this.state.stats.humanActions++;
                    }

                    // آنالیز کاربر
                    this.log(`🔍 بررسی: ${user.username}...`, 'info');
                    const analysis = await this.analyzeUser(user);

                    if (analysis.isFake) {
                        this.log(`🚨 تشخیص فیک (${analysis.score}%): ${user.username} | دلایل: ${analysis.reasons.join('، ')}`, 'warning');
                        
                        if (this.config.dryRun) {
                            this.log(`📝 [آزمایشی] کاربر ${user.username} به لیست حذف اضافه شد (عملیات حذف انجام نشد).`, 'info');
                            this.addToReport(user, 'Fake', 'Dry Run (Pending)', analysis.reasons);
                            this.state.stats.fakesFound++;
                            await this.saveState();
                            await this.sleep(500);
                            continue;
                        }

                        const result = await this.removeFollower(targetId);
                        
                        if (result === 'STOP') {
                            this.addToReport(user, 'Fake', 'Error (Limit)', analysis.reasons);
                            break;
                        }
                        
                        if (result) {
                            this.state.stats.unfollowed++;
                            this.state.stats.hourlyUnfollowed++;
                            this.log(`✅ ${user.username} با موفقیت حذف شد.`, 'success');
                            this.addToReport(user, 'Fake', 'Removed', analysis.reasons);
                            batchCount++;
                            await this.saveState();
                        } else {
                            this.log(`❌ خطا در حذف ${user.username}`, 'error');
                            this.addToReport(user, 'Fake', 'Error (Failed)', analysis.reasons);
                        }
                        
                        await this.naturalDelay();
                    } else {
                        this.log(`👤 واقعی است (امتیاز: ${analysis.score}).`, 'gray');
                        this.addToReport(user, 'Real', 'Kept', analysis.reasons);
                        await this.sleep(this.random(2000, 4000));
                    }

                    // مدیریت استراحت
                    if (batchCount >= nextBreak) {
                        await this.takeABreak();
                        batchCount = 0;
                    }
                }
                
                await this.sleep(5000);
            }
        }

        stop() {
            this.state.isRunning = false;
            this.state.isPaused = false;
            this.saveState();
            this.updateUI();
            this.log('🏁 ربات متوقف شد.', 'error');
        }

        pause() {
            this.state.isPaused = !this.state.isPaused;
            this.saveState();
            this.updateUI();
            this.log(this.state.isPaused ? '⏸️ ربات متوقف موقت شد.' : '▶️ ادامه کار ربات.', 'info');
        }

        // ----------------------------------------------------------------
        // 🎭 شبیه‌سازی رفتار انسانی (Human Simulation - from InstaHumanAuto)
        // ----------------------------------------------------------------

        async performHumanTask() {
            const task = Math.random();
            if (task < 0.6) {
                await this.taskScrollAndLike(); // 60% احتمال اسکرول و لایک
            } else if (task < 0.9) {
                await this.taskOpenRandomPost(); // 30% احتمال باز کردن یک پست
            } else {
                this.log('🌍 گشت‌زنی کوتاه در صفحه...', 'info'); // 10% استراحت فعال
                await this.simulateScroll();
            }
        }

        async taskScrollAndLike() {
            const duration = this.random(5000, 15000); // کوتاه‌تر از نسخه کامل برای جلوگیری از اختلال در کلینر
            const startTime = Date.now();
            this.log(`📜 اسکرول فید برای ${Math.floor(duration/1000)} ثانیه...`);

            while (Date.now() - startTime < duration) {
                const scrollAmount = this.random(200, 600);
                window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
                await this.sleep(2000, 4000);

                // لایک تصادفی
                if (Math.random() < 0.3) {
                    const likeButtons = Array.from(document.querySelectorAll('svg[aria-label="Like"], svg[aria-label="پسندیدن"]'));
                    const visibleLikeBtn = likeButtons.find(btn => {
                        const rect = btn.getBoundingClientRect();
                        return rect.top > 0 && rect.top < window.innerHeight;
                    });

                    if (visibleLikeBtn) {
                        const btnParent = visibleLikeBtn.closest('button') || visibleLikeBtn.closest('div[role="button"]');
                        if (btnParent) {
                            this.log('❤️ لایک کردن (رفتار انسانی)...');
                            btnParent.click();
                            await this.sleep(1000, 2000);
                        }
                    }
                }
            }
            // بازگشت به بالا برای ادامه کار
            // window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        async taskOpenRandomPost() {
            const posts = Array.from(document.querySelectorAll('a[href^="/p/"]'));
            if (posts.length > 0) {
                const randomPost = posts[Math.floor(Math.random() * posts.length)];
                randomPost.scrollIntoView({ behavior: 'smooth', block: 'center' });
                await this.sleep(1000, 2000);
                
                this.log('👀 مشاهده یک پست...');
                randomPost.click();
                
                await this.sleep(this.config.simulation.postViewTime.min, this.config.simulation.postViewTime.max);
                
                const closeBtn = document.querySelector('svg[aria-label="Close"], svg[aria-label="بستن"]')?.closest('div[role="button"]');
                if (closeBtn) closeBtn.click();
                else window.history.back();
                
                await this.sleep(2000);
            }
        }

        async takeABreak() {
            const breakTime = this.random(this.config.breakDuration.min, this.config.breakDuration.max);
            this.log(`☕ استراحت طولانی (${breakTime} دقیقه)...`, 'highlight');
            
            // در طول استراحت هم ممکن است گاهی آنلاین شویم (بسیار طبیعی)
            const breakMs = breakTime * 60 * 1000;
            const checkInterval = 60000; // هر دقیقه چک کن
            let elapsed = 0;

            while (elapsed < breakMs) {
                if (!this.state.isRunning) return;
                await this.sleep(checkInterval);
                elapsed += checkInterval;
                
                if (Math.random() < 0.1) { // 10% شانس اسکرول کوچک در حین استراحت
                     window.scrollBy({ top: 100, behavior: 'smooth' });
                }
            }
        }

        addToReport(user, result, action, reasons) {
            const entry = {
                username: user.username,
                id: user.pk || user.id,
                time: new Date().toLocaleString('fa-IR'),
                result: result, // 'Fake' or 'Real'
                action: action, // 'Unfollowed' or 'Kept' or 'Error'
                reasons: reasons.join(', '),
                score: user.score || 0
            };
            this.state.report.push(entry);
            // محدود کردن سایز گزارش در حافظه
            if (this.state.report.length > this.config.maxReportLogs) {
                this.state.report.shift();
            }
        }

        // ----------------------------------------------------------------
        // 🕵️‍♂️ منطق تشخیص و آنالیز (Detection Logic)
        // ----------------------------------------------------------------

        async analyzeUser(user) {
            this.state.stats.analyzed++;
            let score = 0;
            let reasons = [];
            
            const userId = String(user.pk || user.id);

            // چک وایت‌لیست (محض اطمینان دوباره)
            if (this.state.history.whitelist.has(userId)) {
                return { isFake: false, score: 0, reasons: ['در وایت‌لیست'] };
            }

            // قانون روح (Ghost) - بررسی عدم حضور در وایت‌لیست (تعامل اخیر)
            // در حالت سختگیرانه، اگر کسی در وایت‌لیست نباشد، یعنی تعامل اخیر نداشته است.
            if (this.config.checkEngagement && this.state.history.whitelist.size > 0) {
                 if (this.config.strictMode) {
                     score += 40; // جریمه سنگین برای عدم تعامل در حالت سختگیرانه
                     reasons.push('👻 روح (عدم تعامل در ۳۰ پست آخر)');
                 } else {
                     score += 25;
                     reasons.push('👻 روح (عدم تعامل)');
                 }
            }

            // قانون عکس پروفایل
            const noProfilePic = !user.profile_pic_url || user.profile_pic_url.includes('default') || user.profile_pic_url.includes('null');
            if (noProfilePic) {
                const penalty = this.config.strictMode ? 50 : 35;
                score += penalty;
                reasons.push('📷 بدون عکس پروفایل');
            }

            // قانون نام کاربری
            for (let pattern of this.config.thresholds.suspiciousPatterns) {
                if (pattern.test(user.username)) {
                    const penalty = this.config.strictMode ? 40 : 30;
                    score += penalty;
                    reasons.push('🔢 نام کاربری عددی/مشکوک');
                    break;
                }
            }

            // آنالیز عمیق پروفایل (اگر مشکوک بود یا در حالت سختگیرانه همیشه چک کن)
            // در حالت سختگیرانه، اگر امتیاز بالای ۱۰ باشد هم چک می‌کنیم (حساسیت بالا)
            const checkThreshold = this.config.strictMode ? 10 : 20;
            
            if (score > checkThreshold) {
                try {
                    await this.sleep(2000);
                    const profileData = await this.fetchUserProfile(user.username);
                    
                    if (!profileData) {
                        this.log(`⚠️ عدم دسترسی به اطلاعات پروفایل ${user.username} (رد کردن)`, 'warning');
                        // در حالت سختگیرانه هم ریسک نمی‌کنیم، مگر اینکه مطمئن باشیم
                        return { isFake: false, score: 0, reasons: ['خطا در دریافت اطلاعات'] };
                    }

                    const uData = profileData.data?.user;

                    if (uData) {
                        const following = uData.edge_follow?.count || 0;
                        const followers = uData.edge_followed_by?.count || 0;
                        const posts = uData.edge_owner_to_timeline_media?.count || 0;

                        // بررسی تاریخ آخرین پست (برای تشخیص دقیق‌تر روح)
                        if (posts > 0 && uData.edge_owner_to_timeline_media?.edges?.length > 0) {
                            const lastPostTime = uData.edge_owner_to_timeline_media.edges[0].node.taken_at_timestamp;
                            const sixMonthsAgo = (Date.now() / 1000) - (180 * 24 * 60 * 60);
                            
                            if (lastPostTime < sixMonthsAgo) {
                                score += this.config.strictMode ? 40 : 25;
                                reasons.push('� عدم فعالیت طولانی (۶ ماه+)');
                            }
                        } else if (posts === 0) {
                            score += this.config.strictMode ? 40 : 20;
                            reasons.push('📭 بدون پست');
                        }

                        if (followers > 0 && (following / followers > this.config.thresholds.maxFollowingRatio)) {
                            score += 30;
                            reasons.push('� نسبت فالووینگ نامتعارف');
                        } else if (following > 200 && followers < 10) {
                            score += 55;
                            reasons.push('🤖 رفتار ربات‌گونه');
                        }
                    }
                } catch (e) {
                    if (e.message === 'TOO_MANY_REQUESTS') {
                        this.log('⛔ محدودیت API در دریافت پروفایل (429). توقف موقت.', 'error');
                        this.stop();
                        return { isFake: false, score: 0, reasons: ['محدودیت API'] };
                    }
                    // در سایر خطاها، کاربر را رد می‌کنیم تا اشتباهی حذف نشود
                    return { isFake: false, score: 0, reasons: ['خطای ناشناخته'] };
                }
            }

            const isFake = score >= this.config.thresholds.fakeScore;
            if (isFake) this.state.stats.fakesFound++;
            
            user.score = score; // ذخیره امتیاز برای گزارش
            return { isFake, score, reasons };
        }

        async removeFollower(userId) {
            try {
                // روش ۱: API v1 (Remove Follower)
                const response = await fetch(`https://www.instagram.com/api/v1/friendships/remove_follower/${userId}/`, {
                    method: 'POST',
                    headers: this.getHeaders(),
                    body: new URLSearchParams({
                        container_module: 'self_profile',
                        user_id: userId
                    })
                });

                if (response.status === 404) {
                    // روش ۲: Web API (Fallback)
                     const responseV2 = await fetch(`https://www.instagram.com/web/friendships/${userId}/remove_follower/`, {
                        method: 'POST',
                        headers: this.getHeaders()
                    });
                    
                    if (responseV2.status === 429) throw new Error('TOO_MANY_REQUESTS');
                    if (responseV2.status === 403) throw new Error('FORBIDDEN');
                    return responseV2.ok;
                }

                if (response.status === 429) throw new Error('TOO_MANY_REQUESTS');
                if (response.status === 403) throw new Error('FORBIDDEN');

                return response.ok;
            } catch (e) {
                if (e.message === 'TOO_MANY_REQUESTS') {
                    this.log('⛔ محدودیت اینستاگرام (429). توقف اضطراری!', 'error');
                    this.stop();
                    return 'STOP';
                }
                this.log(`⚠️ خطا در حذف فالوور: ${e.message}`, 'error');
                return false;
            }
        }

        // ----------------------------------------------------------------
        // 🌐 توابع شبکه (Network Helpers)
        // ----------------------------------------------------------------

        getHeaders() {
            return {
                'X-IG-App-ID': '936619743392459',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': this.getCookie('csrftoken'),
                'X-Instagram-Ajax': '1'
            };
        }

        getCookie(name) {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop().split(';').shift();
            return null;
        }

        async getUserId() {
            try {
                let match = document.body.innerHTML.match(/"user_id":"(\d+)"/);
                if (match) return match[1];
                match = document.body.innerHTML.match(/"profilePage_(\d+)"/);
                if (match) return match[1];
                const meta = document.querySelector('meta[property="instapp:owner_user_id"]');
                return meta ? meta.content : null;
            } catch (e) { return null; }
        }

        async fetchFollowers(userId, cursor = null) {
            try {
                // روش ۱: GraphQL
                let variables = {
                    id: userId,
                    include_reel: true,
                    fetch_mutual: true,
                    first: 50
                };
                if (cursor) variables.after = cursor;

                const res = await fetch(`https://www.instagram.com/graphql/query/?query_hash=c76146de99bb02f6415203be841dd25a&variables=${encodeURIComponent(JSON.stringify(variables))}`, { headers: this.getHeaders() });
                
                const data = await res.json();
                const edges = data.data?.user?.edge_followed_by?.edges;
                const pageInfo = data.data?.user?.edge_followed_by?.page_info;
                
                if (edges) {
                    return {
                        users: edges.map(e => e.node),
                        nextCursor: pageInfo?.has_next_page ? pageInfo.end_cursor : null
                    };
                }

                // روش ۲: API v1 (Fallback)
                this.log('⚠️ روش اول دریافت فالوور شکست خورد. تلاش با روش دوم...', 'warning');
                let url = `https://www.instagram.com/api/v1/friendships/${userId}/followers/?count=50`;
                if (cursor) url += `&max_id=${cursor}`;

                const resV1 = await fetch(url, { headers: this.getHeaders() });
                const dataV1 = await resV1.json();
                return {
                    users: dataV1.users || [],
                    nextCursor: dataV1.next_max_id || null
                };

            } catch (e) { 
                this.log(`❌ خطا در دریافت لیست فالوورها: ${e.message}`, 'error');
                return { users: [], nextCursor: null }; 
            }
        }

        async fetchUserProfile(username) {
             const res = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${username}`, { headers: this.getHeaders() });
             if (res.status === 429) throw new Error('TOO_MANY_REQUESTS');
             if (!res.ok) return null;
             return await res.json();
        }

        async buildWhitelist() {
            if (!this.config.checkEngagement) return;
            if (this.state.history.whitelist.size > 0) {
                this.log(`✅ وایت‌لیست موجود است (${this.state.history.whitelist.size} کاربر).`, 'success');
                // آپدیت سریع برای اضافه کردن لایک‌های جدید
            }

            this.log(`📊 بروزرسانی وایت‌لیست از ${this.config.fetchPostsCount} پست آخر...`, 'highlight');
            try {
                const userId = await this.getUserId();
                const response = await fetch(`https://www.instagram.com/api/v1/feed/user/${userId}/?count=${this.config.fetchPostsCount}`, { headers: this.getHeaders() });
                const data = await response.json();
                const posts = data.items || [];

                for (let post of posts) {
                    try {
                        const likersRes = await fetch(`https://www.instagram.com/api/v1/media/${post.pk}/likers/`, { headers: this.getHeaders() });
                        const likersData = await likersRes.json();
                        (likersData.users || []).forEach(u => this.state.history.whitelist.add(String(u.pk || u.id)));
                    } catch (err) {}
                    await this.sleep(200);
                }
                this.log(`✅ وایت‌لیست بروز شد: ${this.state.history.whitelist.size} کاربر.`, 'success');
                await this.saveState();
            } catch (e) {
                this.log('⚠️ خطا در ساخت وایت‌لیست (ادامه با لیست موجود)', 'warning');
            }
        }

        // ----------------------------------------------------------------
        // 🛠️ ابزارهای پایه (Utilities)
        // ----------------------------------------------------------------

        random(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        }

        sleep(min, max) {
            const ms = max ? this.random(min, max) : min;
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        simulateScroll() {
            const scrollAmount = this.random(-100, 200);
            window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        }

        async naturalDelay() {
            let delay = this.random(this.config.minDelay, this.config.maxDelay);
            if (Math.random() < 0.1) delay += 5000;
            await this.sleep(delay);
        }

        log(msg, type = 'info') {
            const time = new Date().toLocaleTimeString('fa-IR');
            const logEntry = `[${time}] ${msg}`;
            
            console.log(`%c${logEntry}`, this.getLogStyle(type));
            
            this.state.logs.push({ time, msg, type });
            if (this.state.logs.length > 1000) this.state.logs.shift();

            // بررسی اعتبار افزونه قبل از ارسال پیام
            if (typeof chrome !== 'undefined' && chrome.runtime && !!chrome.runtime.id) {
                chrome.runtime.sendMessage({
                    type: 'LOG',
                    message: msg,
                    level: type,
                    timestamp: time
                }).catch(() => {
                    // اگر ارسال پیام خطا داد (مثلاً کانتکست بسته شده)، نادیده بگیر
                });
            }
        }

        getLogStyle(type) {
            const styles = {
                info: 'color: #3498db',
                success: 'color: #2ecc71; font-weight: bold',
                warning: 'color: #f39c12',
                error: 'color: #e74c3c; font-weight: bold',
                highlight: 'color: #9b59b6; font-weight: bold',
                gray: 'color: gray'
            };
            return styles[type] || styles.info;
        }
    }

    // شروع
    window.smartBot = new SmartInstaBot();
})();

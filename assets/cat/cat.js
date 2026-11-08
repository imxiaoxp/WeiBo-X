/**
 * WeiBo-X 头部猫咪互动背景（默认卡片背景彩蛋）
 *
 * 后台"卡片背景图片链接"留空时，由 components/header.php 渲染 .cat-bg 层并加载本脚本：
 * 待机时随机暂停在某个片段首帧作静态画面，点击猫咪热区播放对应片段；
 * 1.5 秒内连点三下触发特殊彩蛋，全部片段看完后播放谢幕片段。
 *
 * 视频资源由容器 data-base 属性提供基准路径（主题 themeUrl/assets/cat/），
 * 进入可视区域后才挂载 src 开始加载，此前仅有 poster 占位图。
 */
(function () {
    'use strict';

    var container = document.querySelector('.site__header .cat-bg');
    if (!container) return;

    // 用户偏好减少动态效果时不加载视频，保持 poster 静态画面
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function clipSrc(id) {
        for (var i = 0; i < CLIPS.length; i++) {
            if (CLIPS[i].id === id) return CLIPS[i].src;
        }
        return SPECIALS[id] || '';
    }

    // 普通片段：weight 为随机权重，group 用于避免连续同一组；src 为抖音视频外链
    var CLIPS = [
        { id: 'a1', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0d00fg10000dbo7ejvog65lflupickg&ratio=default', weight: 10, group: 1 },
        { id: 'a2', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0d00fg10000dbo7fmvog65h8oak25dg&ratio=default', weight: 10, group: 1 },
        { id: 'b1', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0200fg10000dbo7fs7og65mkmce83g0&ratio=default', weight: 15, group: 2 },
        { id: 'b2', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0d00fg10000dbo7g6fog65iblhdr900&ratio=default', weight: 15, group: 2 },
        { id: 'c1', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0200fg10000dbo7gcfog65k57nsdbu0&ratio=default', weight: 15, group: 1 },
        { id: 'd1', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0300fg10000dbo7ggvog65ntmmgfj50&ratio=default', weight: 15, group: 2 },
        { id: 'd2', src: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0d00fg10000dbo7grfog65tvcu09k70&ratio=default', weight: 15, group: 2 }
    ];

    // 特殊片段：连点彩蛋 / 全部看完
    var SPECIALS = {
        e1: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0200fg10000dbo7h7vog65iibdlfmrg&ratio=default',
        e4: 'https://aweme.snssdk.com/aweme/v1/play/?video_id=v0300fg10000dbo7henog65qf78mfbog&ratio=default'
    };

    var SEEN_KEY = 'weibox_cat_seen';
    var PLAYBACK_RATE = 1;

    var videos = {};
    var broken = {};
    var loaded = false;

    var playingId = null;     // 正在播放的片段
    var idleId = 'b1';        // 待机片段：暂停在首帧作为静态画面
    var lastPlayedId = null;  // 上一次播放的片段，下次待机时排除
    var lastGroup = null;     // 上一次播放片段的分组
    var streak = 0;           // 连续播放同组的次数
    var busy = false;         // 播放中
    var pendingId = null;     // 等待首帧就绪后即将播放的片段
    var clickTimes = [];
    var clickTimer = null;

    Array.prototype.forEach.call(container.querySelectorAll('video[data-clip]'), function (video) {
        var id = video.dataset.clip;
        videos[id] = video;

        // 抖音 CDN 有 Referer 防盗链校验：跨域请求不带 Referer（等效于 <meta name="referrer" content="same-origin"> 对跨域请求的效果，且更彻底）
        if ('referrerPolicy' in video) {
            video.referrerPolicy = 'no-referrer';
        }

        video.addEventListener('ended', function () {
            if (playingId === id) finish();
        });
        video.addEventListener('error', function () {
            // MEDIA_ERR_ABORTED（浏览器中止并发预加载）不代表资源损坏，playClip 时会重新加载
            if (video.error && video.error.code === 1) return;
            markBroken(id);
        });
        video.addEventListener('loadedmetadata', function () {
            if (!video.duration || !isFinite(video.duration)) markBroken(id);
        });
    });

    function markBroken(id) {
        if (broken[id]) return;
        broken[id] = true;
        if (pendingId === id || playingId === id) {
            pendingId = null;
            finish();
        } else if (!playingId && idleId === id) {
            nextIdle();
        }
    }

    function render() {
        var activeId = playingId || idleId;
        Object.keys(videos).forEach(function (id) {
            videos[id].classList.toggle('active', id === activeId);
        });
    }

    // 播放片段：确保首帧就绪后再切换，避免出现黑帧
    function playClip(id) {
        var video = videos[id];
        if (!video || broken[id]) {
            finish();
            return;
        }
        pendingId = id;

        // 预加载被浏览器中止的片段：重新触发加载，确保 loadeddata 事件能到来
        if (video.error) {
            video.src = clipSrc(id);
            video.load();
        }

        function start() {
            if (pendingId !== id) return;
            pendingId = null;
            playingId = id;
            video.playbackRate = PLAYBACK_RATE;
            if (video.currentTime !== 0) {
                try {
                    video.currentTime = 0;
                } catch (err) {
                    /* 元数据未就绪时忽略 */
                }
            }
            render();
            var promise = video.play();
            if (promise && promise.catch) {
                promise.catch(function () {
                    // 播放被拒绝时回到待机，避免卡在播放态
                    if (playingId === id) {
                        playingId = null;
                        busy = false;
                        nextIdle();
                    }
                });
            }
        }

        if (video.readyState >= 2) start();
        else video.addEventListener('loadeddata', start, { once: true });
    }

    function finish() {
        playingId = null;
        busy = false;
        nextIdle();
    }

    // 待机：随机挑一个片段，暂停在首帧
    function nextIdle() {
        var clip = pickNextIdle();
        idleId = clip.id;
        var video = videos[idleId];

        function reveal() {
            if (video) {
                try {
                    video.currentTime = 0;
                } catch (err) {
                    /* 忽略 */
                }
            }
            if (!playingId) render();
        }

        if (!video) {
            render();
            return;
        }
        if (video.readyState >= 2) {
            reveal();
        } else {
            video.addEventListener('loadeddata', reveal, { once: true });
        }
    }

    function pickNextIdle() {
        var excludeGroup = streak >= 2 ? (lastGroup === 1 ? 2 : 1) : null;

        var pool = CLIPS.filter(function (clip) {
            if (clip.id === lastPlayedId || broken[clip.id]) return false;
            return excludeGroup === null || clip.group === excludeGroup;
        });
        if (!pool.length) {
            pool = CLIPS.filter(function (clip) {
                return !broken[clip.id];
            });
        }
        if (!pool.length) return CLIPS[0];

        var total = pool.reduce(function (sum, clip) {
            return sum + clip.weight;
        }, 0);
        var roll = Math.random() * total;
        for (var i = 0; i < pool.length; i++) {
            roll -= pool[i].weight;
            if (roll <= 0) return pool[i];
        }
        return pool[pool.length - 1];
    }

    function seenSet() {
        try {
            return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
        } catch (err) {
            return new Set();
        }
    }

    function markSeen(id) {
        var seen = seenSet();
        seen.add(id);
        try {
            localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seen)));
        } catch (err) {
            /* 忽略隐私模式写入失败 */
        }
    }

    function allSeen() {
        var seen = seenSet();
        return CLIPS.every(function (clip) {
            return seen.has(clip.id);
        });
    }

    // 点击小猫
    function onCatClick() {
        if (busy) return;

        var now = Date.now();
        clickTimes.push(now);
        while (clickTimes.length > 3) clickTimes.shift();

        // 1.5 秒内连点三下
        if (clickTimes.length === 3 && now - clickTimes[0] < 1500) {
            if (clickTimer) {
                clearTimeout(clickTimer);
                clickTimer = null;
            }
            clickTimes = [];
            busy = true;
            playClip('e1');
            return;
        }

        if (clickTimer) clearTimeout(clickTimer);
        clickTimer = setTimeout(function () {
            clickTimer = null;
            if (busy) return;
            clickTimes = [];

            // 七个片段都看过，播放 e4
            if (allSeen()) {
                busy = true;
                try {
                    localStorage.removeItem(SEEN_KEY);
                } catch (err) {
                    /* 忽略 */
                }
                playClip('e4');
                return;
            }

            busy = true;
            var clip = CLIPS.filter(function (item) {
                return item.id === idleId;
            })[0] || CLIPS[0];

            if (clip.group === lastGroup) {
                streak += 1;
            } else {
                streak = 1;
                lastGroup = clip.group;
            }
            lastPlayedId = clip.id;
            markSeen(clip.id);
            playClip(clip.id);
        }, 500);
    }

    // 进入可视区域后再挂载视频源，此前完全不加载、不播放
    function activate() {
        if (loaded) return;
        loaded = true;

        CLIPS.forEach(function (clip) {
            var video = videos[clip.id];
            if (!video) return;
            video.preload = 'auto';
            video.src = clip.src;
        });

        Object.keys(SPECIALS).forEach(function (id) {
            var video = videos[id];
            if (!video) return;
            video.preload = 'auto';
            video.src = SPECIALS[id];
        });

        nextIdle();
        requestAnimationFrame(function () {
            var video = videos[idleId];
            if (video) {
                try {
                    video.currentTime = 0;
                } catch (err) {
                    /* 忽略 */
                }
            }
        });
    }

    var hotspot = container.querySelector('.cat-hotspot');
    if (hotspot) hotspot.addEventListener('click', onCatClick);

    if (new URLSearchParams(location.search).has('debug')) {
        Array.prototype.forEach.call(container.querySelectorAll('.cat-hotspot'), function (el) {
            el.classList.add('debug-hotspot');
        });
    }

    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            activate();
            observer.disconnect();
            observer = null;
        }, { rootMargin: '0px 0px 100% 0px' });
        observer.observe(container);
    } else {
        activate();
    }
})();

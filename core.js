  // ===== Supabase 免费额度配置 =====
  // 未配置时（保持默认值）页面自动回退纯本地 localStorage 模式，照常可用。
  // 配置方法见项目内 SETUP.md：注册 supabase.com → 建项目 → 建表 → 把 URL 和 anon key 填到这里。
  const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';  // ← 填入你的 Supabase 项目 URL
  const SUPABASE_ANON_KEY = 'YOUR-ANON-PUBLIC-KEY';          // ← 填入你的 anon public key（设置 → API）
  // ==============================================================

  let supabaseClient = null;
  let cloudUser = null;      // { id, email }
  let cloudSaveTimer = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src; el.onload = resolve; el.onerror = () => reject(new Error('脚本加载失败：' + src));
      document.head.appendChild(el);
    });
  }

  function cloudEnabled() {
    return SUPABASE_URL.startsWith('https://') &&
      SUPABASE_ANON_KEY.length > 30 &&
      !SUPABASE_ANON_KEY.includes('YOUR-');
  }

  function setAuthUi() {
    const btn = document.querySelector('#auth-toggle');
    if (!btn) return;
    btn.textContent = cloudUser ? (cloudUser.email || '我').split('@')[0] : '登录';
    const logoutBtn = document.querySelector('#auth-logout');
    const loginBtn = document.querySelector('#auth-login');
    const registerBtn = document.querySelector('#auth-register');
    const title = document.querySelector('#auth-title');
    if (cloudUser) {
      if (logoutBtn) logoutBtn.style.display = 'inline-block';
      if (loginBtn) loginBtn.style.display = 'none';
      if (registerBtn) registerBtn.style.display = 'none';
      if (title) title.textContent = '已登录';
    } else {
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (loginBtn) loginBtn.style.display = 'inline-block';
      if (registerBtn) registerBtn.style.display = 'inline-block';
      if (title) title.textContent = '登录 PixCollect';
    }
  }

  function setAuthMsg(text, isError) {
    const msg = document.querySelector('#auth-msg');
    if (msg) { msg.textContent = text; msg.classList.toggle('error', !!isError); }
  }

  async function initCloud() {
    if (!cloudEnabled()) return;
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.min.js');
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {
      console.warn('Supabase 初始化失败，保持本地模式', e);
      return;
    }
    try {
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (session && session.user) {
        cloudUser = session.user;
        await loadFromCloud();
      }
      supabaseClient.auth.onAuthStateChange((event, session) => {
        if (session && session.user) {
          const changed = !cloudUser || cloudUser.id !== session.user.id;
          cloudUser = session.user;
          setAuthUi();
          if (changed) loadFromCloud();
        } else if (cloudUser) {
          cloudUser = null;
          setAuthUi();
          applyLocalState();
        }
      });
    } catch (e) {
      console.warn('Supabase 会话恢复失败，保持本地模式', e);
    }
  }

  // 从云端拉取用户数据（作品 / 待审核 / 点赞 / 收藏），覆盖本地
  async function loadFromCloud() {
    if (!supabaseClient || !cloudUser) return;
    const { data, error } = await supabaseClient
      .from('pix_state')
      .select('user_works, pending_works, liked, bookmarked')
      .eq('user_id', cloudUser.id)
      .maybeSingle();
    if (error) { console.warn('云端拉取失败', error.message); return; }
    if (data) {
      if (Array.isArray(data.user_works)) {
        allWorks = [...works].concat(data.user_works);
      }
      if (Array.isArray(data.pending_works)) pendingWorks = data.pending_works;
      if (data.liked) liked = data.liked;
      if (data.bookmarked) bookmarked = data.bookmarked;
      saveLocalState();
      render();
    }
  }

  // 把本地状态推到云端（防抖，登录后生效）
  function pushToCloud() {
    if (!supabaseClient || !cloudUser) return;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(async () => {
      const payload = {
        user_id: cloudUser.id,
        user_works: allWorks.filter(w => w.user),
        pending_works: pendingWorks,
        liked,
        bookmarked,
        updated_at: new Date().toISOString()
      };
      const { error } = await supabaseClient.from('pix_state').upsert(payload, { onConflict: 'user_id' });
      if (error) console.warn('云端同步失败', error.message);
    }, 800);
  }

  async function uploadFileToCloud(file) {
    const path = `u-${Date.now()}-${Math.random().toString(36).slice(2)}/${file.name}`;
    const { error } = await supabaseClient.storage.from('pix-media').upload(path, file, { upsert: false });
    if (error) throw error;
    const { data: pub } = supabaseClient.storage.from('pix-media').getPublicUrl(path);
    return pub.publicUrl;
  }

  const works = [
    { id: 1, kind: 'image', title: '凌晨四点的橘猫', author: 'Mori', avatar: 'M', color: '#c77456', model: 'FLUX 1.1 Pro', prompt: 'A cozy sleeping orange ginger cat curled up on a vintage woolen blanket, soft dawn warm light streaming through window, dust motes floating, cinematic depth of field, 35mm photograph, shot on Kodak Portra 400', likes: 1842, date: '今天', aspect: '4 / 5', src: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=900&auto=format&fit=crop&q=85' },
    { id: 2, kind: 'video', title: '潮汐的十二秒', author: 'SOLA', avatar: 'S', color: '#4f7b6f', model: 'Runway Gen-4', prompt: 'Aerial cinematic drone footage over turquoise ocean waves gently crashing onto dark volcanic sand at golden sunset, ultra slow motion, 4k 60fps', likes: 967, date: '今天', aspect: '4 / 3', duration: '00:12', src: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&auto=format&fit=crop&q=85' },
    { id: 3, kind: 'music', title: '雨后电台', author: 'Nina L.', avatar: 'N', color: '#d39643', model: 'Suno v4.5', prompt: '[Lo-fi Chillhop / Ambient] Warm electric piano chords, rainy street vinyl crackle, gentle acoustic guitar pluck, relaxing night vibe, 78 bpm', likes: 728, date: '今天', height: 262 },
    { id: 4, kind: 'image', title: '未命名的雨夜', author: 'Kite', avatar: 'K', color: '#616d92', model: 'Midjourney v7', prompt: 'Cyberpunk cityscape in heavy rain, neon reflections on asphalt, lone mysterious silhouette holding transparent umbrella, moody cinematic lighting, masterpiece --ar 3:4 --stylize 250 --v 7.0', likes: 1529, date: '昨天', aspect: '3 / 4', src: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=900&auto=format&fit=crop&q=85' },
    { id: 5, kind: 'novel', title: '火星灯塔的冒险日记', author: '纸上行舟', avatar: '纸', color: '#8d6d4e', model: 'Claude Opus', prompt: '写一部以火星殖民地边缘灯塔守望者为主角的科幻短篇，带有浪漫主义与孤独感。', likes: 645, date: '昨天', height: 248 },
    { id: 6, kind: 'image', title: '森林里的信号', author: 'June', avatar: 'J', color: '#5c8058', model: 'Imagen 4', prompt: 'Sunbeams penetrating dense misty ancient pine forest, glowing ethereal moss, magical realism, National Geographic nature photography, atmospheric fog', likes: 1104, date: '昨天', aspect: '4 / 5', src: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=900&auto=format&fit=crop&q=85' },
    { id: 7, kind: '3d', title: '漂浮的下午', author: 'Orbit', avatar: 'O', color: '#9e7360', model: 'Meshy 6', prompt: 'Surreal floating island with miniature modernist pavilion, clay render texture, soft ambient occlusion, stylized 3D game asset, isometric view', likes: 482, date: '2 天前', aspect: '4 / 3', src: 'https://images.unsplash.com/photo-1499002238440-d264edd596ec?w=900&auto=format&fit=crop&q=85' },
    { id: 8, kind: 'code', title: '写给终端的一封信', author: 'v0id', avatar: 'V', color: '#315f58', model: 'GPT-5', prompt: 'A generative canvas art script in WebGL that generates organic flow fields matching cursor velocity.', likes: 316, date: '2 天前', height: 220 },
    { id: 9, kind: 'image', title: '雪地里的朋友', author: 'ECHO', avatar: 'E', color: '#7c92a5', model: 'SDXL', prompt: 'A wild snow leopard sitting gracefully on a snowy mountain ridge in Himalayas, crisp winter lighting, detailed fur texture, 8k resolution', likes: 892, date: '3 天前', aspect: '4 / 3', src: 'https://images.unsplash.com/photo-1495360010541-f48722b34f7d?w=900&auto=format&fit=crop&q=85' },
    { id: 10, kind: 'music', title: '玻璃窗边的早晨', author: 'Hiro', avatar: 'H', color: '#bd6d5e', model: 'Udio 1.5', prompt: '[Indie Acoustic Folk] Fingerpicked warm wooden guitar, soft female whispering vocals, gentle morning sunlight mood, pristine recording', likes: 551, date: '3 天前', height: 232 },
    { id: 11, kind: 'video', title: '城市的低语', author: 'North', avatar: 'N', color: '#705f85', model: 'Kling 2.1', prompt: 'Tokyo night street time-lapse, bustling pedestrians, neon signs, fluid cinematic camera movement, anamorphic lens flare', likes: 1278, date: '4 天前', aspect: '3 / 4', duration: '00:08', src: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=900&auto=format&fit=crop&q=85' },
    { id: 12, kind: 'image', title: '远方来信', author: 'Aki', avatar: 'A', color: '#a56e4c', model: 'FLUX 1.1 Pro', prompt: 'Open vintage leather envelope with dried flowers and stamp on weathered rustic wooden desk, warm cozy nostalgia, detailed macrolens', likes: 739, date: '4 天前', aspect: '4 / 5', src: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=900&auto=format&fit=crop&q=85' }
  ];

  const labels = { image: '图像', video: '视频', music: '音乐', novel: '剧集', '3d': '3D', code: '代码' };
  const iconNames = { image: 'image', video: 'clapperboard', music: 'music-2', novel: 'book-open', '3d': 'box', code: 'code-2' };

  const STORAGE_KEY = 'pixcollect-v1';
  const MAX_UPLOAD_MB = 50;

  // —— 本地媒体库（IndexedDB）——
  // localStorage 只有约 5MB，图片/视频本体改存 IndexedDB，作品数据里只记 "idb:<key>"
  const mediaUrls = {}; // key -> blob: URL
  let mediaDbPromise = null;
  function mediaDb() {
    if (!mediaDbPromise) {
      mediaDbPromise = new Promise((resolve, reject) => {
        if (!window.indexedDB) { reject(new Error('浏览器不支持 IndexedDB')); return; }
        const req = indexedDB.open('pixcollect-media', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('media');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return mediaDbPromise;
  }
  async function mediaTx(mode, fn) {
    const db = await mediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('media', mode);
      const req = fn(tx.objectStore('media'));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = tx.onabort = () => reject(tx.error || new Error('IndexedDB 写入失败'));
    });
  }
  async function putMedia(blob) {
    const key = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await mediaTx('readwrite', store => store.put(blob, key));
    mediaUrls[key] = URL.createObjectURL(blob);
    return 'idb:' + key;
  }
  function deleteMedia(src) {
    if (!String(src || '').startsWith('idb:')) return;
    const key = src.slice(4);
    if (mediaUrls[key]) { URL.revokeObjectURL(mediaUrls[key]); delete mediaUrls[key]; }
    mediaTx('readwrite', store => store.delete(key)).catch(() => {});
  }
  function mediaUrl(work) {
    const src = String(work.src || '');
    return src.startsWith('idb:') ? (mediaUrls[src.slice(4)] || '') : src;
  }
  // 启动时把本地作品引用的媒体读成 blob: URL；旧版存在 localStorage 里的 data: 内容顺带迁移进 IndexedDB
  async function hydrateMedia() {
    const list = allWorks.filter(w => w.user).concat(pendingWorks);
    let migrated = false;
    for (const w of list) {
      const src = String(w.src || '');
      try {
        if (src.startsWith('idb:') && !mediaUrls[src.slice(4)]) {
          const key = src.slice(4);
          const blob = await mediaTx('readonly', store => store.get(key));
          if (blob) mediaUrls[key] = URL.createObjectURL(blob);
        } else if (src.startsWith('data:')) {
          const blob = await (await fetch(src)).blob();
          if (src.startsWith('data:video')) w.mediaType = 'video';
          w.src = await putMedia(blob);
          migrated = true;
        }
      } catch (e) { console.warn('读取本地媒体失败', e); }
    }
    if (migrated) saveLocalState();
    render();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        pendingWorks,
        userWorks: allWorks.filter(w => w.user),
        liked,
        bookmarked
      }));
      return true;
    } catch (e) {
      showToast('保存失败：浏览器存储空间不足或不可用');
      return false;
    }
  }
  function applyLocalState() {
    const saved = loadState();
    if (!saved) return;
    if (Array.isArray(saved.pendingWorks)) pendingWorks = saved.pendingWorks;
    if (saved.liked) liked = saved.liked;
    if (saved.bookmarked) bookmarked = saved.bookmarked;
    if (Array.isArray(saved.userWorks)) allWorks = [...works].concat(saved.userWorks);
    render();
    hydrateMedia();
  }
  function saveState() {
    const ok = saveLocalState();
    pushToCloud();
    return ok;
  }


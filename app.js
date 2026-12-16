  const saved = loadState();
  let allWorks = [...works];
  let pendingWorks = []; // 待审核
  let liked = {};        // 我赞过的作品 id
  let bookmarked = {};   // 我收藏的作品 id
  let currentOpenId = null;
  if (saved) {
    if (Array.isArray(saved.pendingWorks)) pendingWorks = saved.pendingWorks;
    if (saved.liked) liked = saved.liked;
    if (saved.bookmarked) bookmarked = saved.bookmarked;
    if (Array.isArray(saved.userWorks)) allWorks = allWorks.concat(saved.userWorks);
  }
  let activeView = 'discover'; // 'discover' | 'bookmarks' | 'my-works'
  let activeFilter = 'all';
  let activeSort = 'popular';
  let query = '';
  let currentUser = '我';
  let currentUploadFile = null;
  let currentUploadPreviewUrl = null;

  const feed = document.querySelector('#feed');
  const workDialog = document.querySelector('#work-dialog');
  const uploadDialog = document.querySelector('#upload-dialog');
  const reviewDialog = document.querySelector('#review-dialog');
  const fileInput = document.getElementById('file-input');
  const uploadArea = document.getElementById('upload-area');
  const reviewList = document.getElementById('review-list');
  const reviewToggle = document.getElementById('review-toggle');
  const pendingCount = document.getElementById('pending-count');

  function showToast(text) {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toast-text');
    if (!toast || !toastText) return;
    toastText.textContent = text;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function safe(value) {
    return String(value || '').replace(/[&<>'\"]/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', \"'\": '&#039;', '\"': '&quot;' }[c];
    });
  }
  function niceLikes(value) { return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value); }
  function likesOf(work) { return (Number(work.likes) || 0) + (liked[work.id] ? 1 : 0); }
  function toggleLike(id) {
    const work = allWorks.find(item => item.id === id);
    if (!work) return;
    if (liked[id]) { delete liked[id]; showToast('已取消喜欢'); }
    else { liked[id] = true; showToast('已喜欢'); }
    saveState();
    render();
    if (currentOpenId === id) syncDetailLike(work);
  }

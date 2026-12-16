  function waveform() {
    const bars = [19,32,49,68,42,76,54,29,63,81,50,35,70,44,60,32,46,23];
    return `<div class="wave" aria-hidden="true">${bars.map(height => `<span style="height:${height}%"></span>`).join('')}</div>`;
  }

  // Unsplash 示例图：信息流用 600px 缩略图，详情用 1200px
  function sizedSrc(src, width) {
    return /images\.unsplash\.com/.test(src) ? src.replace(/([?&])w=\d+/, `$1w=${width}`) : src;
  }
  function isVideoFile(work) {
    const src = String(work.src || '');
    return work.kind === 'video' && (work.mediaType === 'video' || src.startsWith('data:video') || /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src));
  }

  function mediaFor(work, detail = false) {
    const height = detail ? 430 : work.height;
    const src = sizedSrc(mediaUrl(work), detail ? 1200 : 600);
    const lazy = detail ? '' : ' loading="lazy" decoding="async"';
    if (isVideoFile(work)) {
      if (detail) return `<video class="upload-video" src="${safe(src)}" controls playsinline preload="metadata"></video>`;
      return `<video class="feed-video" src="${safe(src)}#t=0.1" muted playsinline preload="metadata" style="aspect-ratio:${work.aspect}"></video><span class="play-overlay" aria-hidden="true"><span class="play-circle"><i data-lucide="play"></i></span></span>`;
    }
    if (work.kind === 'image' || work.kind === '3d') return `<img src="${safe(src)}" alt="${safe(work.title)}" style="aspect-ratio:${work.aspect}"${lazy}>`;
    if (work.kind === 'video') return `<img src="${safe(src)}" alt="${safe(work.title)}" style="aspect-ratio:${work.aspect}"${lazy}><span class="play-overlay" aria-hidden="true"><span class="play-circle"><i data-lucide="play"></i></span></span>`;
    if (work.kind === 'music') return `<div class="music-cover" style="min-height:${height}px"><p class="cover-kicker">AI AUDIO · ${safe(work.model)}</p><span class="music-icon"><i data-lucide="music-2"></i></span>${waveform()}</div>`;
    if (work.kind === 'novel') return `<div class="story-cover" style="min-height:${height}px"><p class="cover-kicker">AI FICTION · ${safe(work.model)}</p><div><div class="story-title">${safe(work.title)}</div><p class="story-copy">第一章：清晨的第一缕光落在像素森林，一只围着红围巾的小猫走向远方。</p></div><p class="cover-kicker">VOL. 01</p></div>`;
    return `<div class="code-cover" style="min-height:${height}px"><div class="code-dots" aria-hidden="true"><span></span><span></span><span></span></div><pre><span class="code-key">function</span> makeArt(idea) {
  <span class="code-key">return</span> ai.create({
    mood: <span class="code-value">"quiet"</span>,
    idea
  });
}</pre><p class="cover-kicker">PIXCOLLECT / CODE</p></div>`;
  }

  function cardFor(work) {
    return `<article class="work-card" data-work="${work.id}" tabindex="0" role="button" aria-label="查看作品：${safe(work.title)}"><div class="media">${mediaFor(work)}<span class="type-pill"><i data-lucide="${iconNames[work.kind]}"></i>${labels[work.kind]}</span>${work.duration ? `<span class="type-pill duration">${work.duration}</span>` : ''}</div><div class="copy"><h2 class="work-title">${safe(work.title)}</h2><div class="byline"><span class="author"><span class="mini-avatar" style="background:${work.color}">${safe(work.avatar)}</span><span class="author-name">${safe(work.author)}</span></span><span class="likes" data-like="${work.id}" role="button" tabindex="0" title="点赞" aria-label="点赞"><i data-lucide="heart"${liked[work.id] ? ' style="fill:var(--coral);color:var(--coral)"' : ''}></i>${niceLikes(likesOf(work))}</span></div></div></article>`;
  }

  function visibleWorks() {
    let list = allWorks.filter(work => work.kind !== 'novel');

    // 视图过滤
    if (activeView === 'bookmarks') {
      list = list.filter(work => !!bookmarked[work.id]);
    } else if (activeView === 'my-works') {
      const userIdent = cloudUser ? (cloudUser.email || '我').split('@')[0] : currentUser;
      list = list.filter(work => work.user || work.author === userIdent || work.author === '我');
    }

    // 分类过滤
    if (activeFilter !== 'all') {
      list = list.filter(work => work.kind === activeFilter);
    }

    // 搜索过滤（支持标题、作者、模型、类型、Prompt 检索）
    if (query) {
      const lowercase = query.toLowerCase();
      list = list.filter(work => [work.title, work.author, work.model, work.prompt || '', labels[work.kind]].join(' ').toLowerCase().includes(lowercase));
    }
    return list.sort((a, b) => activeSort === 'popular' ? likesOf(b) - likesOf(a) : b.id - a.id);
  }

  function updateReviewBadge() {
    if (pendingWorks.length) {
      reviewToggle.style.display = 'inline-flex';
      pendingCount.textContent = pendingWorks.length;
    } else {
      reviewToggle.style.display = 'none';
    }
  }

  function render() {
    const list = visibleWorks();
    document.querySelector('#work-count').textContent = `${list.length} 件作品`;

    let emptyMessage = '没有找到相关作品';
    let emptyIcon = 'search-x';
    if (activeView === 'bookmarks') {
      emptyMessage = '你还没有收藏任何作品，去「发现」逛逛吧！';
      emptyIcon = 'bookmark';
    } else if (activeView === 'my-works') {
      emptyMessage = '你还没有发布过作品，点击右上角「发布」立即上传！';
      emptyIcon = 'folder-plus';
    }

    feed.innerHTML = list.length ? list.map(cardFor).join('') : `<div class="empty"><i data-lucide="${emptyIcon}"></i>${emptyMessage}</div>`;
    updateReviewBadge();
    iconify();
  }

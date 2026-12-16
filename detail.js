  function openWork(id) {
    const work = allWorks.find(item => item.id === id);
    if (!work) return;
    currentOpenId = id;
    document.querySelector('#detail-media').innerHTML = mediaFor(work, true);
    document.querySelector('#detail-kind').textContent = labels[work.kind].toUpperCase();
    document.querySelector('#detail-title').textContent = work.title;
    document.querySelector('#detail-author').innerHTML = `<span class="mini-avatar" style="width:28px;height:28px;background:${work.color}">${safe(work.avatar)}</span><span>${safe(work.author)}</span>`;
    document.querySelector('#detail-model').textContent = work.model;
    document.querySelector('#detail-date').textContent = work.date;
    syncDetailLike(work);

    // 填充 Prompt 区域
    const promptBox = document.querySelector('#detail-prompt-box');
    const promptContent = document.querySelector('#detail-prompt');
    if (work.prompt && work.prompt.trim()) {
      promptContent.textContent = work.prompt;
      promptBox.style.display = 'block';
    } else {
      promptContent.textContent = '暂未提供详细 Prompt 参数';
      promptBox.style.display = 'block';
    }

    const bookmarkBtn = document.querySelector('#detail-bookmark');
    if (bookmarkBtn) {
      bookmarkBtn.classList.toggle('primary', !!bookmarked[work.id]);
      bookmarkBtn.querySelector('span').textContent = bookmarked[work.id] ? '已收藏' : '收藏';
    }
    const deleteBtn = document.querySelector('#detail-delete');
    if (deleteBtn) deleteBtn.hidden = !work.user;
    iconify();
    workDialog.showModal();
  }

  function syncDetailLike(work) {
    const likeBtn = document.querySelector('#detail-like');
    const count = document.querySelector('#detail-likes');
    if (count) count.textContent = `${likesOf(work).toLocaleString()} 次`;
    if (likeBtn) likeBtn.setAttribute('aria-pressed', String(!!liked[work.id]));
  }

  function openReview() {
    if (!pendingWorks.length) {
      reviewList.innerHTML = '<p class="empty-text">暂无待审核作品</p>';
    } else {
      reviewList.innerHTML = pendingWorks.map(w => `
        <div class="review-item" data-pending="${w.id}">
          ${isVideoFile(w) ? `<video src="${safe(mediaUrl(w))}#t=0.1" muted playsinline preload="metadata" class="review-thumb"></video>` : `<img src="${safe(sizedSrc(mediaUrl(w), 300))}" alt="" class="review-thumb">`}
          <div class="review-info">
            <input class="review-input" value="${safe(w.title)}" placeholder="作品标题" aria-label="作品标题">
            <div style="font-size:12px; color:var(--muted);">模型：${safe(w.model || '未指定')}</div>
            <div class="review-actions">
              <button class="detail-action approve" type="button" data-review-approve><i data-lucide="check"></i>通过</button>
              <button class="detail-action reject" type="button" data-review-reject><i data-lucide="x"></i>拒绝</button>
            </div>
          </div>
        </div>`).join('');
    }
    iconify();
    reviewDialog.showModal();
  }

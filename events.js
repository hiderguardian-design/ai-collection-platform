  // —— 导航与视图切换 ——
  document.querySelectorAll('[data-view]').forEach(tab => tab.addEventListener('click', () => {
    activeView = tab.dataset.view;
    document.querySelectorAll('[data-view]').forEach(t => t.classList.toggle('active', t === tab));
    
    const eyebrow = document.querySelector('#page-eyebrow');
    const title = document.querySelector('#page-title');
    if (activeView === 'discover') {
      eyebrow.textContent = 'DISCOVER';
      title.textContent = '正在发生';
    } else if (activeView === 'bookmarks') {
      eyebrow.textContent = 'COLLECTION';
      title.textContent = '我的收藏';
    } else if (activeView === 'my-works') {
      eyebrow.textContent = 'MY PORTFOLIO';
      title.textContent = '我的发布';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }));

  document.querySelector('#brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector('[data-view="discover"]').click();
  });

  // —— 事件绑定 ——
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(item => {
      const current = item === button;
      item.classList.toggle('active', current);
      item.setAttribute('aria-selected', String(current));
    });
    render();
  }));

  document.querySelector('#sort-select').addEventListener('change', event => { activeSort = event.target.value; render(); });

  function connectSearch(input) {
    input.addEventListener('input', event => {
      query = event.target.value.trim();
      document.querySelectorAll('#search-input, #mobile-search-input').forEach(field => { if (field !== input) field.value = query; });
      render();
    });
  }
  connectSearch(document.querySelector('#search-input'));
  connectSearch(document.querySelector('#mobile-search-input'));

  feed.addEventListener('click', event => {
    const likeBtn = event.target.closest('[data-like]');
    if (likeBtn) {
      event.stopPropagation();
      toggleLike(Number(likeBtn.dataset.like));
      return;
    }
    const card = event.target.closest('[data-work]');
    if (card) openWork(Number(card.dataset.work));
  });

  feed.addEventListener('keydown', event => {
    const likeBtn = event.target.closest('[data-like]');
    if (likeBtn && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); event.stopPropagation();
      likeBtn.click();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const card = event.target.closest('[data-work]');
      if (card) { event.preventDefault(); openWork(Number(card.dataset.work)); }
    }
  });

  document.querySelector('[data-close-work]').addEventListener('click', () => workDialog.close());
  workDialog.addEventListener('click', e => { if (e.target === workDialog) workDialog.close(); });

  document.querySelector('#detail-like').addEventListener('click', () => {
    if (currentOpenId != null) toggleLike(currentOpenId);
  });

  document.querySelector('#detail-delete').addEventListener('click', () => {
    const work = allWorks.find(x => x.id === currentOpenId);
    if (!work || !work.user) return;
    if (!confirm(`确定删除「${work.title}」吗？`)) return;
    allWorks = allWorks.filter(x => x.id !== work.id);
    delete liked[work.id];
    delete bookmarked[work.id];
    deleteMedia(work.src);
    saveState();
    workDialog.close();
    render();
    showToast('作品已删除');
  });

  // 复制 Prompt 功能
  document.querySelector('#btn-copy-prompt').addEventListener('click', () => {
    const text = document.querySelector('#detail-prompt').textContent;
    if (!text || text === '暂未提供详细 Prompt 参数') return;
    navigator.clipboard.writeText(text).then(() => {
      showToast('Prompt 提示词已复制到剪贴板！');
    }).catch(() => {
      showToast('复制失败，请手动选取');
    });
  });

  // 上传弹窗
  document.querySelectorAll('[data-open-upload]').forEach(button => button.addEventListener('click', () => {
    resetUploadForm();
    uploadDialog.showModal();
  }));
  document.querySelectorAll('[data-close-upload]').forEach(btn => btn.addEventListener('click', () => uploadDialog.close()));
  document.querySelector('#btn-submit-upload').addEventListener('click', submitUploadForm);

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  });

  // 拖拽上传
  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.style.borderColor = '#e45c4d'; });
  uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = ''; });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  });

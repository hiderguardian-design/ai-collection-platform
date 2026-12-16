  // 审核入口与操作
  reviewToggle.addEventListener('click', openReview);
  document.querySelector('[data-close-review]').addEventListener('click', () => reviewDialog.close());
  reviewList.addEventListener('click', (e) => {
    const item = e.target.closest('[data-pending]');
    if (!item) return;
    const id = Number(item.dataset.pending);
    const idx = pendingWorks.findIndex(w => w.id === id);
    if (idx === -1) return;
    if (e.target.closest('[data-review-approve]')) {
      const work = pendingWorks[idx];
      const input = item.querySelector('.review-input');
      if (input && input.value.trim()) work.title = input.value.trim();
      work.date = '今天';
      pendingWorks.splice(idx, 1);
      allWorks.unshift(work);
      saveState();
      render();
      openReview();
      showToast('审核通过，作品已发布到信息流');
    } else if (e.target.closest('[data-review-reject]')) {
      const [rejected] = pendingWorks.splice(idx, 1);
      if (!cloudUser) deleteMedia(rejected.src);
      saveState();
      render();
      openReview();
      showToast('已拒绝该作品');
    }
  });

  document.querySelector('#detail-bookmark').addEventListener('click', () => {
    const work = allWorks.find(x => x.id === currentOpenId);
    if (!work) return;
    if (bookmarked[work.id]) {
      delete bookmarked[work.id];
      showToast('已取消收藏');
    } else {
      bookmarked[work.id] = true;
      showToast('已加入收藏');
    }
    saveState();
    const bookmarkBtn = document.querySelector('#detail-bookmark');
    bookmarkBtn.classList.toggle('primary', !!bookmarked[work.id]);
    bookmarkBtn.querySelector('span').textContent = bookmarked[work.id] ? '已收藏' : '收藏';
    if (activeView === 'bookmarks') render();
  });

  document.querySelector('#detail-remix').addEventListener('click', () => {
    const work = allWorks.find(x => x.id === currentOpenId);
    if (!work) return;
    workDialog.close();
    resetUploadForm();
    document.querySelector('#form-title').value = `Remix - ${work.title}`;
    document.querySelector('#form-model').value = work.model;
    document.querySelector('#form-kind').value = work.kind;
    document.querySelector('#form-prompt').value = work.prompt || '';
    uploadDialog.showModal();
  });

  document.querySelector('#random-button').addEventListener('click', () => {
    const pool = visibleWorks();
    const list = pool.length ? pool : allWorks.filter(w => w.kind !== 'novel');
    if (!list.length) { showToast('当前没有可展示的作品'); return; }
    openWork(list[Math.floor(Math.random() * list.length)].id);
  });

  // —— 登录 / 注册 / 登出 ——
  async function doAuth(mode) {
    const email = document.querySelector('#auth-email').value.trim();
    const password = document.querySelector('#auth-password').value;
    if (!cloudEnabled()) { setAuthMsg('尚未配置 Supabase，无法登录（见 SETUP.md）', true); return; }
    if (!email || !password) { setAuthMsg('请输入邮箱和密码', true); return; }
    setAuthMsg('处理中…');
    const fn = mode === 'login' ? supabaseClient.auth.signInWithPassword : supabaseClient.auth.signUp;
    const { data, error } = await fn({ email, password });
    if (error) { setAuthMsg(error.message, true); return; }
    if (mode === 'login') {
      cloudUser = data.user;
      setAuthUi();
      setAuthMsg('');
      document.querySelector('#auth-dialog').close();
      await loadFromCloud();
      showToast('登录成功，云端数据已同步');
    } else {
      if (data.session) {
        cloudUser = data.user;
        setAuthUi();
        setAuthMsg('');
        document.querySelector('#auth-dialog').close();
        await loadFromCloud();
        showToast('注册成功，已自动登录');
      } else {
        setAuthMsg('注册成功！请到邮箱点击确认链接后再登录。');
      }
    }
  }

  document.querySelector('#auth-toggle').addEventListener('click', () => {
    setAuthUi();
    document.querySelector('#auth-dialog').showModal();
  });
  document.querySelector('#auth-login').addEventListener('click', () => doAuth('login'));
  document.querySelector('#auth-register').addEventListener('click', () => doAuth('register'));
  document.querySelector('#auth-logout').addEventListener('click', async () => {
    if (supabaseClient) await supabaseClient.auth.signOut();
    cloudUser = null;
    setAuthUi();
    setAuthMsg('');
    document.querySelector('#auth-dialog').close();
    applyLocalState();
    showToast('已退出登录');
  });

  iconify();
  render();
  hydrateMedia();
  initCloud();
  
  // 重置发布表单
  function resetUploadForm() {
    if (currentUploadPreviewUrl) URL.revokeObjectURL(currentUploadPreviewUrl);
    document.querySelector('#upload-preview-img').removeAttribute('src');
    document.querySelector('#upload-preview-video').removeAttribute('src');
    currentUploadFile = null;
    currentUploadPreviewUrl = null;
    document.querySelector('#form-title').value = '';
    document.querySelector('#form-model').value = '';
    document.querySelector('#form-prompt').value = '';
    document.querySelector('#form-kind').value = 'image';
    document.querySelector('#upload-area-text').textContent = '点击或拖拽文件到这里上传';
    document.querySelector('#upload-preview-box').style.display = 'none';
    document.querySelector('#upload-preview-img').style.display = 'none';
    document.querySelector('#upload-preview-video').style.display = 'none';
    fileInput.value = '';
  }

  function handleFileSelected(file) {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    if (!isVideo && !file.type.startsWith('image/')) {
      alert('只支持图片或视频文件');
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      alert(`文件太大（${(file.size / 1048576).toFixed(1)}MB），单个文件不能超过 ${MAX_UPLOAD_MB}MB`);
      return;
    }
    currentUploadFile = file;
    document.querySelector('#form-kind').value = isVideo ? 'video' : 'image';
    if (!document.querySelector('#form-title').value.trim()) {
      document.querySelector('#form-title').value = file.name.replace(/\.[^.]+$/, '') || '未命名 AI 创作';
    }
    document.querySelector('#upload-area-text').textContent = `已选择: ${file.name}`;
    
    // 显示本地预览（对象 URL，不再把整个文件转成 base64）
    if (currentUploadPreviewUrl) URL.revokeObjectURL(currentUploadPreviewUrl);
    currentUploadPreviewUrl = URL.createObjectURL(file);
    {
      const previewBox = document.querySelector('#upload-preview-box');
      const previewImg = document.querySelector('#upload-preview-img');
      const previewVideo = document.querySelector('#upload-preview-video');
      previewBox.style.display = 'block';
      if (isVideo) {
        previewVideo.src = currentUploadPreviewUrl;
        previewVideo.style.display = 'block';
        previewImg.style.display = 'none';
      } else {
        previewImg.src = currentUploadPreviewUrl;
        previewImg.style.display = 'block';
        previewVideo.style.display = 'none';
      }
    }
  }

  async function submitUploadForm() {
    const title = document.querySelector('#form-title').value.trim();
    const rawModel = document.querySelector('#form-model').value.trim();
    if (!rawModel) {
      alert('请填写使用的 AI 模型');
      document.querySelector('#form-model').focus();
      return;
    }
    const model = rawModel;
    const kind = document.querySelector('#form-kind').value;
    const prompt = document.querySelector('#form-prompt').value.trim();

    if (!title) {
      alert('请填写作品标题');
      document.querySelector('#form-title').focus();
      return;
    }

    const needsFile = kind === 'image' || kind === 'video' || kind === '3d';
    if (needsFile && !currentUploadFile) {
      alert('请先上传作品文件（图片或视频）');
      return;
    }
    const fileIsVideo = !!currentUploadFile && currentUploadFile.type.startsWith('video/');
    if (kind === 'video' && currentUploadFile && !fileIsVideo) {
      alert('作品类型选了「视频」，但上传的是图片。请改选类型或换成视频文件');
      return;
    }
    if (kind !== 'video' && fileIsVideo) {
      alert('上传的是视频文件，作品类型请选「视频」');
      return;
    }

    const cloudActive = cloudEnabled() && supabaseClient && cloudUser;
    const submitBtn = document.querySelector('#btn-submit-upload');
    let mediaSrc = '';
    if (currentUploadFile) {
      submitBtn.disabled = true;
      try {
        mediaSrc = cloudActive ? await uploadFileToCloud(currentUploadFile) : await putMedia(currentUploadFile);
      } catch (err) {
        alert((cloudActive ? '文件上传到云端失败：' : '文件保存到本机失败：') + (err.message || err));
        return;
      } finally {
        submitBtn.disabled = false;
      }
    }

    const newWork = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      kind: kind,
      title: title,
      author: cloudUser ? (cloudUser.email || '我').split('@')[0] : currentUser,
      avatar: '我',
      color: '#e45c4d',
      model: model,
      prompt: prompt,
      likes: 0,
      date: '今天',
      src: mediaSrc,
      mediaType: fileIsVideo ? 'video' : (currentUploadFile ? 'image' : ''),
      aspect: kind === 'video' ? '16 / 9' : '4 / 5',
      user: true
    };

    pendingWorks.push(newWork);
    if (!saveState()) {
      pendingWorks.pop();
      deleteMedia(mediaSrc);
      return;
    }
    uploadDialog.close();
    resetUploadForm();
    render();
    showToast('作品已提交审核，可在「待审核」中确认');
  }

// ========== 调试开关：设为 false 即可关闭演示数据 ==========
const DEMO_MODE = false;
// const DEMO_MODE = true;
// ======================================================

document.addEventListener('DOMContentLoaded', function() {
  // 全局变量
  let selectedTemplate = null;
  let formData = {};
  
  // DOM元素
  const step1 = document.getElementById('step-1');
  const step2 = document.getElementById('step-2');
  const step3 = document.getElementById('step-3');
  const stepIndicator1 = document.getElementById('step-indicator-1');
  const stepIndicator2 = document.getElementById('step-indicator-2');
  const stepIndicator3 = document.getElementById('step-indicator-3');
  const progress12 = document.getElementById('progress-1-2');
  const progress23 = document.getElementById('progress-2-3');
  
  // ========== 模板系统：从 templateRegistry 动态加载 ==========

  /** 生成单个模板卡片的封面：用用户已填写的数据渲染第一页 */
  async function generatePreviewInnerHTML(tmpl) {
    var rendered = await window.ResumeLayout.renderResume({
      data: formData,
      templateId: tmpl.id
    });
    var templateHtml = rendered.pages[0].outerHTML;

    // A4 尺寸：800×1123px，缩放适配卡片封面区（高 356px，一排 4 张）
    var previewHeight = 356;
    var scale = previewHeight / 1123;
    var scaledWidth = Math.round(800 * scale);

    return '<div class="overflow-hidden rounded mx-auto shadow-sm" style="width:' + scaledWidth + 'px;height:' + previewHeight + 'px;background:#fff;">' +
        '<div style="transform:scale(' + scale + ');transform-origin:top left;width:800px;">' +
          templateHtml +
        '</div>' +
      '</div>';
  }

  function coverPlaceholder(text) {
    return '<div class="text-center text-sm text-gray-400" style="height:356px;line-height:356px;">' + text + '</div>';
  }

  /** 根据 templateRegistry 动态生成模板选择 UI（只建骨架，封面进入第二步时渲染） */
  function initTemplateCards() {
    var container = document.getElementById('template-cards-container');
    if (!container) return;

    if (!window.templateRegistry || window.templateRegistry.length === 0) {
      container.innerHTML = '<p class="text-gray-500 col-span-full text-center py-8">暂无可用模板</p>';
      return;
    }

    container.innerHTML = '';

    // 委托事件：点击卡片选中模板。先绑定再渲染，
    // 保证封面尚未全部生成时，已出现的卡片就能响应点击。
    // 选中描边使用各模板自己的主题色，避免统一蓝边与卡片渐变框撞色。
    container.addEventListener('click', function(e) {
      var item = e.target.closest('.template-item');
      if (!item) return;

      container.querySelectorAll('.template-item').forEach(function(t) {
        t.style.borderColor = 'transparent';
        t.classList.remove('template-selected');
        var check = t.querySelector('.template-check');
        if (check) check.classList.add('hidden');
      });

      item.style.borderColor = item.getAttribute('data-color');
      item.classList.add('template-selected');
      var check = item.querySelector('.template-check');
      if (check) check.classList.remove('hidden');

      selectedTemplate = item.getAttribute('data-template');
      toStep3Btn.disabled = false;
    });

    for (var i = 0; i < window.templateRegistry.length; i++) {
      var tmpl = window.templateRegistry[i];
      var c = tmpl.colors;
      var outerDiv = document.createElement('div');
      outerDiv.className = 'template-item bg-white rounded-xl shadow-sm overflow-hidden template-hover cursor-pointer border-2 border-transparent';
      outerDiv.style.width = '288px';
      outerDiv.setAttribute('data-template', tmpl.id);
      outerDiv.setAttribute('data-color', c.main);

      // 只有标题 + 大封面两段，固定高度保证所有卡片外框一致。
      outerDiv.innerHTML =
        '<div style="padding:3px;background:linear-gradient(135deg,' + c.main + ',' + (c.accent || c.main) + ');border-radius:12px;">' +
          '<div class="bg-white" style="border-radius:10px;">' +
            '<div class="relative flex items-center justify-center px-8 border-b" style="height:44px;">' +
              '<h3 class="font-bold text-base leading-6 truncate" style="color:' + c.main + '">' + tmpl.name + '</h3>' +
              '<i class="fa fa-check-circle hidden template-check absolute right-3" style="color:' + c.main + '"></i>' +
            '</div>' +
            '<div class="template-preview p-3" style="height:380px;">' +
              coverPlaceholder('进入后生成封面…') +
            '</div>' +
          '</div>' +
        '</div>';

      container.appendChild(outerDiv);
    }
  }

  // 初始化模板卡片
  initTemplateCards();

  /** 进入第二步时用当前表单数据刷新全部封面；数据未变则跳过 */
  var coversSignature = null;
  var coversRefreshSeq = 0;
  async function refreshTemplateCovers() {
    var container = document.getElementById('template-cards-container');
    if (!container || !window.templateRegistry) return;

    var signature = JSON.stringify(formData);
    if (signature === coversSignature) return;
    coversSignature = signature;
    var seq = ++coversRefreshSeq;

    var items = container.querySelectorAll('.template-item');
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var preview = item.querySelector('.template-preview');
      preview.innerHTML = coverPlaceholder('正在生成封面…');
      var tmpl = window.templateRegistry[i];
      try {
        var html = await generatePreviewInnerHTML(tmpl);
        if (seq !== coversRefreshSeq) return; // 数据又变了，交给新一轮刷新
        preview.innerHTML = html;
      } catch (error) {
        console.error('模板封面生成失败:', error);
        if (seq !== coversRefreshSeq) return;
        preview.innerHTML = coverPlaceholder('封面生成失败');
      }
    }
  }

  // 移动端菜单切换
  const mobileMenuButton = document.getElementById('mobile-menu-button');
  const mobileMenu = document.getElementById('mobile-menu');
  
  mobileMenuButton.addEventListener('click', function() {
    mobileMenu.classList.toggle('hidden');
  });
  
  // 头像上传功能
  const avatarPreviewContainer = document.getElementById('avatar-preview-container');
  const avatarUpload = document.getElementById('avatar-upload');
  const avatarPreview = document.getElementById('avatar-preview');
  
  avatarPreviewContainer.addEventListener('click', function() {
    avatarUpload.click();
  });
  
  avatarUpload.addEventListener('change', function(e) {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      
      reader.onload = function(e) {
        avatarPreview.src = e.target.result;
        avatarPreview.classList.remove('hidden');
        avatarPreviewContainer.querySelector('i').classList.add('hidden');
        avatarPreviewContainer.querySelector('span').classList.add('hidden');
      }
      
      reader.readAsDataURL(e.target.files[0]);
    }
  });

  // 手机号输入限制与实时验证
  const phoneInput = document.getElementById('phone');
  const phoneError = document.getElementById('phone-error');

  phoneInput.addEventListener('input', function() {
    // 只允许输入数字
    this.value = this.value.replace(/\D/g, '');
    // 实时验证
    if (this.value.trim() && !isValidChinesePhone(this.value.trim())) {
      phoneError.classList.remove('hidden');
      this.classList.add('form-input-error');
    } else {
      phoneError.classList.add('hidden');
      this.classList.remove('form-input-error');
    }
  });

  // 邮箱输入限制与实时验证
  const emailInput = document.getElementById('email');
  const emailError = document.getElementById('email-error');

  emailInput.addEventListener('input', function() {
    // 只允许输入英文字母、数字、@ 和 .
    this.value = this.value.replace(/[^a-zA-Z0-9@.]/g, '');
    // 实时验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (this.value.trim() && !emailRegex.test(this.value.trim())) {
      emailError.classList.remove('hidden');
      this.classList.add('form-input-error');
    } else {
      emailError.classList.add('hidden');
      this.classList.remove('form-input-error');
    }
  });

  // 姓名实时验证（不限制输入字符）
  const nameInput = document.getElementById('fullname');
  const nameError = document.getElementById('fullname-error');

  nameInput.addEventListener('input', function() {
    // 实时验证：空值或包含非中文字符时显示错误样式
    if (!this.value.trim()) {
      nameError.classList.remove('hidden');
      this.classList.add('form-input-error');
    } else {
      nameError.classList.add('hidden');
      this.classList.remove('form-input-error');
    }
  });

  // 添加/删除教育经历
  const addEducationBtn = document.getElementById('add-education');
  const educationContainer = document.getElementById('education-container');
  
  addEducationBtn.addEventListener('click', function() {
    const newEducation = document.createElement('div');
    newEducation.className = 'education-item border border-gray-200 rounded-lg p-4 mb-4';
    newEducation.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">开始年月</label>
          <input type="text" class="education-start w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2018-09">
          <p class="error-message education-start-error hidden">请输入有效的开始年月（格式：YYYY-MM）</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">结束年月</label>
          <input type="text" class="education-end w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-06，在读请填至今">
          <p class="error-message education-end-error hidden">请输入有效的结束年月且不早于开始年月</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">学校名称</label>
          <input type="text" class="education-school w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入学校名称">
          <p class="error-message education-school-error hidden">请输入学校名称</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">专业</label>
          <input type="text" class="education-major w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入专业名称">
          <p class="error-message education-major-error hidden">请输入专业名称</p>
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">主修课程</label>
          <textarea class="education-courses w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" rows="2" placeholder="请输入主修课程，用逗号分隔"></textarea>
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    educationContainer.appendChild(newEducation);
    addRemoveListener(newEducation.querySelector('.remove-item'));
  });
  
  // 添加/删除工作经历
  const addExperienceBtn = document.getElementById('add-experience');
  const experienceContainer = document.getElementById('experience-container');
  
  addExperienceBtn.addEventListener('click', function() {
    const newExperience = document.createElement('div');
    newExperience.className = 'experience-item border border-gray-200 rounded-lg p-4 mb-4';
    newExperience.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">开始年月</label>
          <input type="text" class="experience-start w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-03">
          <p class="error-message experience-start-error hidden">请输入有效的开始年月（格式：YYYY-MM）</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">结束年月</label>
          <input type="text" class="experience-end w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-09，在职请填至今">
          <p class="error-message experience-end-error hidden">请输入有效的结束年月且不早于开始年月</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">公司/机构名称</label>
          <input type="text" class="experience-company w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入公司/机构名称">
          <p class="error-message experience-company-error hidden">请输入公司/机构名称</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">职位</label>
          <input type="text" class="experience-position w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入职位名称">
          <p class="error-message experience-position-error hidden">请输入职位名称</p>
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">工作描述</label>
          <textarea class="experience-description w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" rows="3" placeholder="请描述您的工作职责和成就，使用具体数据和案例"></textarea>
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    experienceContainer.appendChild(newExperience);
    addRemoveListener(newExperience.querySelector('.remove-item'));
  });
  
  // 添加/删除项目经历
  const addProjectBtn = document.getElementById('add-project');
  const projectContainer = document.getElementById('project-container');
  
  addProjectBtn.addEventListener('click', function() {
    const newProject = document.createElement('div');
    newProject.className = 'project-item border border-gray-200 rounded-lg p-4 mb-4';
    newProject.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">项目名称</label>
          <input type="text" class="project-name w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入项目名称">
          <p class="error-message project-name-error hidden">请输入项目名称</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">角色与职责</label>
          <input type="text" class="project-role w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入您在项目中担任的角色">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">开始年月</label>
          <input type="text" class="project-start w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-03">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">结束年月</label>
          <input type="text" class="project-end w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-06，进行中请填至今">
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">项目描述与成果</label>
          <textarea class="project-description w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" rows="3" placeholder="请描述项目内容、您的贡献和成果"></textarea>
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    projectContainer.appendChild(newProject);
    addRemoveListener(newProject.querySelector('.remove-item'));
  });
  
  // 添加/删除校园经历
  const addCampusBtn = document.getElementById('add-campus');
  const campusContainer = document.getElementById('campus-container');
  
  addCampusBtn.addEventListener('click', function() {
    const newCampus = document.createElement('div');
    newCampus.className = 'campus-item border border-gray-200 rounded-lg p-4 mb-4';
    newCampus.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">活动名称</label>
          <input type="text" class="campus-name w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入活动名称">
          <p class="error-message campus-name-error hidden">请输入活动名称</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">担任职务</label>
          <input type="text" class="campus-role w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入您担任的职务">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">开始年月</label>
          <input type="text" class="campus-start w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-03">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">结束年月</label>
          <input type="text" class="campus-end w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2022-06，进行中请填至今">
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">活动描述与成果</label>
          <textarea class="campus-description w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" rows="3" placeholder="请描述活动内容、您的贡献和成果"></textarea>
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    campusContainer.appendChild(newCampus);
    addRemoveListener(newCampus.querySelector('.remove-item'));
  });

  // 添加/删除论文
  const addPaperBtn = document.getElementById('add-paper');
  const paperContainer = document.getElementById('paper-container');

  addPaperBtn.addEventListener('click', function() {
    const newPaper = document.createElement('div');
    newPaper.className = 'paper-item border border-gray-200 rounded-lg p-4 mb-4';
    newPaper.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">论文标题 <span class="text-red-500">*</span></label>
          <input type="text" class="paper-title w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入论文标题">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">发表期刊 / 会议</label>
          <input type="text" class="paper-journal w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入期刊或会议名称">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">发表时间</label>
          <input type="text" class="paper-date w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2023-06">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">作者排序</label>
          <input type="text" class="paper-author-order w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：第1作者、通讯作者">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">检索类型</label>
          <select class="paper-index-type w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors bg-white">
            <option value="">请选择</option>
            <option value="SCI">SCI</option>
            <option value="EI">EI</option>
            <option value="核心">核心</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">DOI 链接</label>
          <input type="url" class="paper-doi w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="https://doi.org/...">
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    paperContainer.appendChild(newPaper);
    addRemoveListener(newPaper.querySelector('.remove-item'));
  });

  // 添加/删除专利
  const addPatentBtn = document.getElementById('add-patent');
  const patentContainer = document.getElementById('patent-container');

  addPatentBtn.addEventListener('click', function() {
    const newPatent = document.createElement('div');
    newPatent.className = 'patent-item border border-gray-200 rounded-lg p-4 mb-4';
    newPatent.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">专利名称 <span class="text-red-500">*</span></label>
          <input type="text" class="patent-name w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入专利名称">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">专利号</label>
          <input type="text" class="patent-number w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：CN2023XXXXXX.X">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">授权时间</label>
          <input type="text" class="patent-date w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2023-06">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">专利类型</label>
          <select class="patent-type w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors bg-white">
            <option value="">请选择</option>
            <option value="发明">发明</option>
            <option value="实用新型">实用新型</option>
            <option value="外观">外观设计</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">法律状态</label>
          <select class="patent-status w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors bg-white">
            <option value="">请选择</option>
            <option value="授权">授权</option>
            <option value="实审">实质审查</option>
          </select>
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">发明人排序</label>
          <input type="text" class="patent-inventor-order w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：第1发明人">
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    patentContainer.appendChild(newPatent);
    addRemoveListener(newPatent.querySelector('.remove-item'));
  });

  // 添加/删除著作权
  const addCopyrightBtn = document.getElementById('add-copyright');
  const copyrightContainer = document.getElementById('copyright-container');

  addCopyrightBtn.addEventListener('click', function() {
    const newCopyright = document.createElement('div');
    newCopyright.className = 'copyright-item border border-gray-200 rounded-lg p-4 mb-4';
    newCopyright.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1">软件名称 <span class="text-red-500">*</span></label>
          <input type="text" class="copyright-name w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="请输入软件名称">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">登记号</label>
          <input type="text" class="copyright-number w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2023SRXXXXXX">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">授权时间</label>
          <input type="text" class="copyright-date w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：2023-06">
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button class="remove-item text-red-500 text-sm flex items-center hover:text-red-700 transition-colors">
            <i class="fa fa-trash-o mr-1"></i> 删除
          </button>
        </div>
      </div>
    `;
    copyrightContainer.appendChild(newCopyright);
    addRemoveListener(newCopyright.querySelector('.remove-item'));
  });

  // ========== 专业技能 / 荣誉证书 / 技能证书 动态添加 ==========
  function updateRemoveButtons(container, itemClass, removeBtnClass) {
    const items = container.querySelectorAll('.' + itemClass);
    items.forEach(function(item) {
      const btn = item.querySelector('.' + removeBtnClass);
      if (items.length <= 1) {
        btn.classList.add('hidden');
      } else {
        btn.classList.remove('hidden');
      }
    });
  }

  function addSkillItem(value) {
    const container = document.getElementById('skills-container');
    const div = document.createElement('div');
    div.className = 'skill-item flex gap-2 mb-2';
    div.innerHTML = '<input type="text" class="skill-input flex-1 w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：JavaScript">' +
      '<button class="remove-skill text-red-500 hover:text-red-700 transition-colors p-2"><i class="fa fa-trash-o"></i></button>';
    div.querySelector('.skill-input').value = value || '';
    container.appendChild(div);
    div.querySelector('.remove-skill').addEventListener('click', function() {
      div.remove();
      updateRemoveButtons(container, 'skill-item', 'remove-skill');
    });
    updateRemoveButtons(container, 'skill-item', 'remove-skill');
  }

  document.getElementById('add-skill').addEventListener('click', function() {
    addSkillItem();
  });

  function addHonorItem(value) {
    const container = document.getElementById('honors-container');
    const div = document.createElement('div');
    div.className = 'honor-item flex gap-2 mb-2';
    div.innerHTML = '<input type="text" class="honor-input flex-1 w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：国家奖学金（2021年）">' +
      '<button class="remove-honor text-red-500 hover:text-red-700 transition-colors p-2"><i class="fa fa-trash-o"></i></button>';
    div.querySelector('.honor-input').value = value || '';
    container.appendChild(div);
    div.querySelector('.remove-honor').addEventListener('click', function() {
      div.remove();
      updateRemoveButtons(container, 'honor-item', 'remove-honor');
    });
    updateRemoveButtons(container, 'honor-item', 'remove-honor');
  }

  document.getElementById('add-honor').addEventListener('click', function() {
    addHonorItem();
  });

  function addCertItem(value) {
    const container = document.getElementById('certificates-container');
    const div = document.createElement('div');
    div.className = 'cert-item flex gap-2 mb-2';
    div.innerHTML = '<input type="text" class="cert-input flex-1 w-full px-4 py-2 border border-gray-300 rounded-lg form-input-focus transition-colors" placeholder="例如：大学英语六级（CET-6）">' +
      '<button class="remove-cert text-red-500 hover:text-red-700 transition-colors p-2"><i class="fa fa-trash-o"></i></button>';
    div.querySelector('.cert-input').value = value || '';
    container.appendChild(div);
    div.querySelector('.remove-cert').addEventListener('click', function() {
      div.remove();
      updateRemoveButtons(container, 'cert-item', 'remove-cert');
    });
    updateRemoveButtons(container, 'cert-item', 'remove-cert');
  }

  document.getElementById('add-cert').addEventListener('click', function() {
    addCertItem();
  });

  // 初始化已有的删除按钮
  document.querySelectorAll('.skill-item .remove-skill').forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.closest('.skill-item').remove();
      updateRemoveButtons(document.getElementById('skills-container'), 'skill-item', 'remove-skill');
    });
  });
  document.querySelectorAll('.honor-item .remove-honor').forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.closest('.honor-item').remove();
      updateRemoveButtons(document.getElementById('honors-container'), 'honor-item', 'remove-honor');
    });
  });
  document.querySelectorAll('.cert-item .remove-cert').forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.closest('.cert-item').remove();
      updateRemoveButtons(document.getElementById('certificates-container'), 'cert-item', 'remove-cert');
    });
  });
  // 刚加载时隐藏各区域唯一的删除按钮
  updateRemoveButtons(document.getElementById('skills-container'), 'skill-item', 'remove-skill');
  updateRemoveButtons(document.getElementById('honors-container'), 'honor-item', 'remove-honor');
  updateRemoveButtons(document.getElementById('certificates-container'), 'cert-item', 'remove-cert');

  // 添加删除按钮事件监听
  function addRemoveListener(button) {
    button.addEventListener('click', function() {
      const item = this.closest('.education-item, .experience-item, .project-item, .campus-item, .paper-item, .patent-item, .copyright-item');
      if (confirm('确定要删除这条记录吗？')) {
        item.remove();
      }
    });
  }
  
  // 为初始的删除按钮添加事件监听
  document.querySelectorAll('.remove-item').forEach(button => {
    addRemoveListener(button);
  });
  
  // 步骤切换
  const toStep2Btn = document.getElementById('to-step-2');
  const backToStep1Btn = document.getElementById('back-to-step-1');
  const toStep3Btn = document.getElementById('to-step-3');
  const backToStep2Btn = document.getElementById('back-to-step-2');
  
  // 进入第二步
  function goToStep2() {
    step1.classList.add('hidden');
    step2.classList.remove('hidden');
    stepIndicator1.classList.remove('step-active');
    stepIndicator1.classList.add('step-completed');
    stepIndicator2.classList.add('step-active');
    progress12.querySelector('div').classList.add('w-full');

    // 保存步骤1的数据，并用真实数据刷新模板封面
    saveStep1Data();
    refreshTemplateCovers();
  }

  toStep2Btn.addEventListener('click', function() {
    if (validateStep1()) {
      const errors = [];
      const name = document.getElementById('fullname');
      const phone = document.getElementById('phone');
      const email = document.getElementById('email');

      if (!name.value.trim()) {
        errors.push('姓名格式有误。');
      } else if (!/^[一-龥·]+$/.test(name.value.trim())) {
        errors.push('姓名「' + name.value.trim() + '」格式有误。');
      }
      if (phone.value.trim() && !isValidChinesePhone(phone.value.trim())) {
        errors.push('手机号「' + phone.value.trim() + '」格式格式有误。');
      }
      if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        errors.push('邮箱「' + email.value.trim() + '」格式有误。');
      }

      if (errors.length > 0) {
        // 将错误列表渲染到弹窗中
        const list = document.getElementById('warning-error-list');
        list.innerHTML = errors.map(function(msg) {
          return '<div class="flex items-start gap-2"><i class="fa fa-exclamation-circle text-yellow-500 mt-0.5"></i><span>' + msg + '</span></div>';
        }).join('');
        document.getElementById('format-warning-modal').classList.remove('hidden');
      } else {
        goToStep2();
      }
    }
  });
  
  backToStep1Btn.addEventListener('click', function() {
    step2.classList.add('hidden');
    step1.classList.remove('hidden');
    stepIndicator2.classList.remove('step-active');
    stepIndicator1.classList.remove('step-completed');
    stepIndicator1.classList.add('step-active');
    progress12.querySelector('div').classList.remove('w-full');
  });

  // 格式警告弹窗按钮事件
  document.getElementById('warning-continue').addEventListener('click', function() {
    document.getElementById('format-warning-modal').classList.add('hidden');
    goToStep2();
  });
  document.getElementById('warning-back').addEventListener('click', function() {
    document.getElementById('format-warning-modal').classList.add('hidden');
    // 聚焦到第一个有问题的输入框
    const name = document.getElementById('fullname');
    const phone = document.getElementById('phone');
    const email = document.getElementById('email');
    if (!name.value.trim() || !/^[一-龥·]+$/.test(name.value.trim())) {
      name.focus();
    } else if (phone.value.trim() && !isValidChinesePhone(phone.value.trim())) {
      phone.focus();
    } else if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      email.focus();
    }
  });

  toStep3Btn.addEventListener('click', async function() {
    if (selectedTemplate) {
      step2.classList.add('hidden');
      step3.classList.remove('hidden');
      stepIndicator2.classList.remove('step-active');
      stepIndicator2.classList.add('step-completed');
      stepIndicator3.classList.add('step-active');
      progress23.querySelector('div').classList.add('w-full');
      
      // 生成简历预览
      await generateResumePreview();
    } else {
      alert('请选择一个简历模板');
    }
  });
  
  backToStep2Btn.addEventListener('click', function() {
    step3.classList.add('hidden');
    step2.classList.remove('hidden');
    stepIndicator3.classList.remove('step-active');
    stepIndicator2.classList.remove('step-completed');
    stepIndicator2.classList.add('step-active');
    progress23.querySelector('div').classList.remove('w-full');
  });
  
  // 打印和下载功能
  const printResumeBtn = document.getElementById('print-resume');
  const downloadPdfBtn = document.getElementById('download-pdf');
  
  printResumeBtn.addEventListener('click', function() {
    window.print();
  });
  
  downloadPdfBtn.addEventListener('click', function() {
    if (typeof window.jspdf === 'undefined' || typeof html2canvas === 'undefined') {
      alert('请先加载jsPDF和html2canvas库');
      return;
    }

    var pageElements = document.querySelectorAll('.resume-page');
    if (pageElements.length === 0) {
      alert('请先生成简历');
      return;
    }

    const { jsPDF } = window.jspdf;
    var pdf = new jsPDF('p', 'mm', 'a4');
    var promise = Promise.resolve();

    pageElements.forEach(function(pageEl, index) {
      promise = promise.then(function() {
        return html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          logging: false
        }).then(function(canvas) {
          var imgData = canvas.toDataURL('image/jpeg', 1.0);
          var imgWidth = 210;
          var imgHeight = canvas.height * imgWidth / canvas.width;

          if (index > 0) pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
        });
      });
    });

    promise.then(function() {
      pdf.save((formData.fullname || '我的简历') + '.pdf');
    }).catch(function(err) {
      console.error('PDF生成失败:', err);
      alert('PDF生成失败，请重试');
    });
  });
  
  // 验证中国手机号码格式
  function isValidChinesePhone(phone) {
    if (!/^\d{11}$/.test(phone)) return false;

    const prefix3 = phone.substring(0, 3);
    const prefix4 = phone.substring(0, 4);

    // 三大运营商 + 广电 + 虚拟运营商个人号段（3位前缀）
    const validPrefixes3 = [
      '130', '131', '132', '133', '135', '136', '137', '138', '139',
      '150', '151', '152', '153', '155', '156', '157', '158', '159',
      '162', '165', '166', '167', '171', '172', '173', '175', '176',
      '177', '178', '180', '181', '182', '183', '184', '185', '186',
      '187', '188', '189', '190', '191', '192', '193', '195', '196',
      '197', '198', '199'
    ];

    // 特殊4位前缀：1340-1348（不含1349卫星号段）、1700-1709（虚拟运营商）
    const validPrefixes4 = [];
    for (let i = 0; i <= 8; i++) validPrefixes4.push('134' + i);
    for (let i = 0; i <= 9; i++) validPrefixes4.push('170' + i);

    return validPrefixes3.includes(prefix3) || validPrefixes4.includes(prefix4);
  }

  // 验证步骤1表单
  function validateStep1() {
    let isValid = true;
    
    // 验证姓名（仅显示错误样式，不阻止提交）
    const fullname = document.getElementById('fullname');
    const fullnameError = document.getElementById('fullname-error');
    if (!fullname.value.trim()) {
      fullnameError.classList.remove('hidden');
      fullname.classList.add('form-input-error');
    } else {
      fullnameError.classList.add('hidden');
      fullname.classList.remove('form-input-error');
    }
    
    // 验证电话（仅显示错误样式，不阻止提交）
    const phone = document.getElementById('phone');
    const phoneError = document.getElementById('phone-error');
    if (phone.value.trim() && !isValidChinesePhone(phone.value.trim())) {
      phoneError.classList.remove('hidden');
      phone.classList.add('form-input-error');
    } else {
      phoneError.classList.add('hidden');
      phone.classList.remove('form-input-error');
    }
    
    // 验证邮箱（仅显示错误样式，不阻止提交）
    const email = document.getElementById('email');
    const emailError = document.getElementById('email-error');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email.value.trim() && !emailRegex.test(email.value.trim())) {
      emailError.classList.remove('hidden');
      email.classList.add('form-input-error');
    } else {
      emailError.classList.add('hidden');
      email.classList.remove('form-input-error');
    }
    



    
    return isValid;
  }
  
  // 保存步骤1的数据
  function saveStep1Data() {
    // 基本信息
    formData.fullname = document.getElementById('fullname').value.trim();
    formData.age = document.getElementById('age').value.trim();
    formData.politicalStatus = document.getElementById('political-status').value.trim();
    formData.phone = document.getElementById('phone').value.trim();
    formData.email = document.getElementById('email').value.trim();
    formData.jobIntention = document.getElementById('job-intention').value.trim();
    formData.address = document.getElementById('address').value.trim();
    formData.website = document.getElementById('website').value.trim();
    
    // 头像
    formData.avatar = avatarPreview.classList.contains('hidden') ? null : avatarPreview.src;
    
    // 教育经历
    formData.education = [];
    document.querySelectorAll('.education-item').forEach(item => {
      formData.education.push({
        start: item.querySelector('.education-start').value.trim(),
        end: item.querySelector('.education-end').value.trim(),
        school: item.querySelector('.education-school').value.trim(),
        major: item.querySelector('.education-major').value.trim(),
        courses: item.querySelector('.education-courses').value.trim()
      });
    });
    
    // 工作经历
    formData.experience = [];
    document.querySelectorAll('.experience-item').forEach(item => {
      formData.experience.push({
        start: item.querySelector('.experience-start').value.trim(),
        end: item.querySelector('.experience-end').value.trim(),
        company: item.querySelector('.experience-company').value.trim(),
        position: item.querySelector('.experience-position').value.trim(),
        description: item.querySelector('.experience-description').value.trim()
      });
    });
    
    // 项目经历
    formData.projects = [];
    document.querySelectorAll('.project-item').forEach(item => {
      formData.projects.push({
        name: item.querySelector('.project-name').value.trim(),
        start: item.querySelector('.project-start').value.trim(),
        end: item.querySelector('.project-end').value.trim(),
        role: item.querySelector('.project-role').value.trim(),
        description: item.querySelector('.project-description').value.trim()
      });
    });

    // 校园经历
    formData.campus = [];
    document.querySelectorAll('.campus-item').forEach(item => {
      formData.campus.push({
        name: item.querySelector('.campus-name').value.trim(),
        start: item.querySelector('.campus-start').value.trim(),
        end: item.querySelector('.campus-end').value.trim(),
        role: item.querySelector('.campus-role').value.trim(),
        description: item.querySelector('.campus-description').value.trim()
      });
    });

    // 论文
    formData.papers = [];
    document.querySelectorAll('.paper-item').forEach(item => {
      formData.papers.push({
        title: item.querySelector('.paper-title').value.trim(),
        journal: item.querySelector('.paper-journal').value.trim(),
        date: item.querySelector('.paper-date').value.trim(),
        authorOrder: item.querySelector('.paper-author-order').value.trim(),
        indexType: item.querySelector('.paper-index-type').value,
        doi: item.querySelector('.paper-doi').value.trim()
      });
    });

    // 专利
    formData.patents = [];
    document.querySelectorAll('.patent-item').forEach(item => {
      formData.patents.push({
        name: item.querySelector('.patent-name').value.trim(),
        number: item.querySelector('.patent-number').value.trim(),
        date: item.querySelector('.patent-date').value.trim(),
        type: item.querySelector('.patent-type').value,
        status: item.querySelector('.patent-status').value,
        inventorOrder: item.querySelector('.patent-inventor-order').value.trim()
      });
    });

    // 著作权
    formData.copyrights = [];
    document.querySelectorAll('.copyright-item').forEach(item => {
      formData.copyrights.push({
        name: item.querySelector('.copyright-name').value.trim(),
        number: item.querySelector('.copyright-number').value.trim(),
        date: item.querySelector('.copyright-date').value.trim()
      });
    });

    // 技能与证书
    formData.skills = Array.from(document.querySelectorAll('.skill-input')).map(function(el) { return el.value.trim(); }).filter(Boolean).join(', ');
    formData.honors = Array.from(document.querySelectorAll('.honor-input')).map(function(el) { return el.value.trim(); }).filter(Boolean).join('\n');
    formData.certificates = Array.from(document.querySelectorAll('.cert-input')).map(function(el) { return el.value.trim(); }).filter(Boolean).join('\n');

    // 自我评价
    formData.selfIntro = document.getElementById('self-intro').value.trim();
  }
  
  // 生成简历预览（支持多页）
  async function generateResumePreview() {
    const container = document.getElementById('resume-preview-container');
    container.innerHTML = '<div class="text-sm text-gray-500 py-10">正在排版…</div>';

    try {
      var rendered = await window.ResumeLayout.renderResume({
        data: formData,
        templateId: selectedTemplate
      });
      container.innerHTML = '';
      rendered.pages.forEach(function(page) {
        container.appendChild(page);
      });
      if (rendered.warnings.length) {
        var warning = document.createElement('div');
        warning.className = 'w-full rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800';
        warning.textContent = rendered.warnings.join('；');
        container.prepend(warning);
      }
    } catch (error) {
      console.error('简历排版失败:', error);
      container.innerHTML = '<div class="text-sm text-red-600 py-10">简历排版失败，请返回后重试。</div>';
    }
  }



  // =========================================================
  // 草稿保存 / 导入
  // =========================================================
  const DRAFT_FORMAT = 'resumecraft-draft';
  const DRAFT_VERSION = 1;
  const DRAFT_KEYS = [
    'fullname', 'age', 'politicalStatus', 'phone', 'email', 'jobIntention',
    'address', 'website', 'avatar', 'education', 'experience', 'projects',
    'campus', 'papers', 'patents', 'copyrights', 'skills', 'honors',
    'certificates', 'selfIntro'
  ];
  const draftFileInput = document.getElementById('draft-file-input');
  let toastTimer = null;

  function showDraftToast(message, isError) {
    const old = document.getElementById('draft-toast');
    if (old) old.remove();

    const toast = document.createElement('div');
    toast.id = 'draft-toast';
    toast.textContent = message;
    toast.style.cssText = [
      'position:fixed', 'left:50%', 'bottom:32px', 'transform:translate(-50%, 8px)',
      'max-width:calc(100vw - 48px)', 'padding:10px 18px', 'border-radius:8px',
      'font-size:14px', 'line-height:20px', 'color:#fff', 'z-index:100',
      'background:' + (isError ? '#B91C1C' : '#111827'),
      'box-shadow:0 8px 24px rgba(15,23,42,.18)', 'opacity:0',
      'transition:opacity .2s ease, transform .2s ease', 'pointer-events:none'
    ].join(';');
    document.body.appendChild(toast);

    requestAnimationFrame(function() {
      toast.style.opacity = '1';
      toast.style.transform = 'translate(-50%, 0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      toast.style.opacity = '0';
      toast.style.transform = 'translate(-50%, 8px)';
      setTimeout(function() { toast.remove(); }, 250);
    }, 2400);
  }

  function draftFileName() {
    const rawName = (formData.fullname || '我的简历').replace(/[\\/:*?"<>|]/g, '').trim() || '我的简历';
    const now = new Date();
    const pad = function(n) { return String(n).padStart(2, '0'); };
    return rawName + '-草稿-' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '.json';
  }

  function downloadDraft() {
    saveStep1Data();
    const payload = {
      format: DRAFT_FORMAT,
      version: DRAFT_VERSION,
      savedAt: new Date().toISOString(),
      templateId: selectedTemplate,
      data: formData
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = draftFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    showDraftToast('草稿已保存，正在下载 JSON 文件');
  }

  function setDraftValue(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value === undefined || value === null ? '' : String(value);
  }

  function setDraftAvatar(src) {
    const container = document.getElementById('avatar-preview-container');
    const icon = container ? container.querySelector('i') : null;
    const hint = container ? container.querySelector('span') : null;

    if (typeof src === 'string' && src.trim()) {
      avatarPreview.src = src;
      avatarPreview.classList.remove('hidden');
      if (icon) icon.classList.add('hidden');
      if (hint) hint.classList.add('hidden');
    } else {
      avatarPreview.removeAttribute('src');
      avatarPreview.classList.add('hidden');
      if (icon) icon.classList.remove('hidden');
      if (hint) hint.classList.remove('hidden');
    }
  }

  function draftRecordList(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(function(item) {
      return item && typeof item === 'object' && !Array.isArray(item);
    });
  }

  function fillDraftEntries(config, records) {
    const container = document.getElementById(config.container);
    if (!container) return;
    container.querySelectorAll('.' + config.itemClass).forEach(function(el) { el.remove(); });

    const list = draftRecordList(records);
    if (!list.length) list.push({});

    list.forEach(function(record) {
      document.getElementById(config.addButton).click();
      const items = container.querySelectorAll('.' + config.itemClass);
      const item = items[items.length - 1];
      config.fields.forEach(function(pair) {
        const input = item.querySelector(pair[0]);
        if (input) input.value = record[pair[1]] === undefined || record[pair[1]] === null ? '' : String(record[pair[1]]);
      });
    });
  }

  function draftTextList(value, pattern) {
    if (Array.isArray(value)) {
      return value.map(function(item) { return String(item || '').trim(); }).filter(Boolean);
    }
    if (typeof value === 'string') {
      return value.split(pattern).map(function(item) { return item.trim(); }).filter(Boolean);
    }
    return [];
  }

  function fillDraftChips(containerId, itemClass, removeClass, values, pattern, addFn) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.querySelectorAll('.' + itemClass).forEach(function(el) { el.remove(); });

    const list = draftTextList(values, pattern);
    if (!list.length) list.push('');
    list.forEach(function(value) { addFn(value); });
    updateRemoveButtons(container, itemClass, removeClass);
  }

  function resetDraftValidation() {
    document.querySelectorAll('.error-message').forEach(function(el) { el.classList.add('hidden'); });
    document.querySelectorAll('.form-input-error').forEach(function(el) { el.classList.remove('form-input-error'); });
  }

  function resetToStepOne() {
    step2.classList.add('hidden');
    step3.classList.add('hidden');
    step1.classList.remove('hidden');

    stepIndicator1.classList.add('step-active');
    stepIndicator1.classList.remove('step-completed');
    stepIndicator2.classList.remove('step-active');
    stepIndicator2.classList.remove('step-completed');
    stepIndicator3.classList.remove('step-active');
    stepIndicator3.classList.remove('step-completed');
    progress12.querySelector('div').classList.remove('w-full');
    progress23.querySelector('div').classList.remove('w-full');

    const preview = document.getElementById('resume-preview-container');
    if (preview) preview.innerHTML = '';
    if (mobileMenu) mobileMenu.classList.add('hidden');
  }

  function applyDraftTemplate(templateId) {
    const container = document.getElementById('template-cards-container');
    selectedTemplate = null;
    toStep3Btn.disabled = true;
    if (!container) return;

    container.querySelectorAll('.template-item').forEach(function(item) {
      item.style.borderColor = 'transparent';
      item.classList.remove('template-selected');
      const check = item.querySelector('.template-check');
      if (check) check.classList.add('hidden');
    });

    if (templateId === undefined || templateId === null || templateId === '') return;

    let match = null;
    container.querySelectorAll('.template-item').forEach(function(item) {
      if (!match && item.getAttribute('data-template') === String(templateId)) match = item;
    });
    if (!match) return;

    match.style.borderColor = match.getAttribute('data-color');
    match.classList.add('template-selected');
    const check = match.querySelector('.template-check');
    if (check) check.classList.remove('hidden');
    selectedTemplate = match.getAttribute('data-template');
    toStep3Btn.disabled = false;
  }

  function applyDraft(data, templateId) {
    setDraftValue('fullname', data.fullname);
    setDraftValue('age', data.age);
    setDraftValue('political-status', data.politicalStatus);
    setDraftValue('phone', data.phone);
    setDraftValue('email', data.email);
    setDraftValue('job-intention', data.jobIntention);
    setDraftValue('address', data.address);
    setDraftValue('website', data.website);
    setDraftAvatar(data.avatar);

    fillDraftEntries({
      container: 'education-container', itemClass: 'education-item', addButton: 'add-education',
      fields: [
        ['.education-start', 'start'], ['.education-end', 'end'], ['.education-school', 'school'],
        ['.education-major', 'major'], ['.education-courses', 'courses']
      ]
    }, data.education);

    fillDraftEntries({
      container: 'experience-container', itemClass: 'experience-item', addButton: 'add-experience',
      fields: [
        ['.experience-start', 'start'], ['.experience-end', 'end'], ['.experience-company', 'company'],
        ['.experience-position', 'position'], ['.experience-description', 'description']
      ]
    }, data.experience);

    fillDraftEntries({
      container: 'project-container', itemClass: 'project-item', addButton: 'add-project',
      fields: [
        ['.project-name', 'name'], ['.project-start', 'start'], ['.project-end', 'end'],
        ['.project-role', 'role'], ['.project-description', 'description']
      ]
    }, data.projects);

    fillDraftEntries({
      container: 'campus-container', itemClass: 'campus-item', addButton: 'add-campus',
      fields: [
        ['.campus-name', 'name'], ['.campus-start', 'start'], ['.campus-end', 'end'],
        ['.campus-role', 'role'], ['.campus-description', 'description']
      ]
    }, data.campus);

    fillDraftEntries({
      container: 'paper-container', itemClass: 'paper-item', addButton: 'add-paper',
      fields: [
        ['.paper-title', 'title'], ['.paper-journal', 'journal'], ['.paper-date', 'date'],
        ['.paper-author-order', 'authorOrder'], ['.paper-index-type', 'indexType'], ['.paper-doi', 'doi']
      ]
    }, data.papers);

    fillDraftEntries({
      container: 'patent-container', itemClass: 'patent-item', addButton: 'add-patent',
      fields: [
        ['.patent-name', 'name'], ['.patent-number', 'number'], ['.patent-date', 'date'],
        ['.patent-type', 'type'], ['.patent-status', 'status'], ['.patent-inventor-order', 'inventorOrder']
      ]
    }, data.patents);

    fillDraftEntries({
      container: 'copyright-container', itemClass: 'copyright-item', addButton: 'add-copyright',
      fields: [
        ['.copyright-name', 'name'], ['.copyright-number', 'number'], ['.copyright-date', 'date']
      ]
    }, data.copyrights);

    fillDraftChips('skills-container', 'skill-item', 'remove-skill', data.skills, /[,，、;；\n]/, addSkillItem);
    fillDraftChips('honors-container', 'honor-item', 'remove-honor', data.honors, /\r?\n/, addHonorItem);
    fillDraftChips('certificates-container', 'cert-item', 'remove-cert', data.certificates, /\r?\n/, addCertItem);

    setDraftValue('self-intro', data.selfIntro);

    resetDraftValidation();
    resetToStepOne();
    saveStep1Data();
    applyDraftTemplate(templateId);
    coversSignature = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDraftPicker() {
    draftFileInput.click();
  }

  function handleDraftFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function() {
      try {
        const parsed = JSON.parse(String(reader.result));
        let data = parsed;
        let templateId = null;

        if (parsed && parsed.format === DRAFT_FORMAT) {
          if (!parsed.data || typeof parsed.data !== 'object') throw new Error('草稿缺少 data 字段');
          data = parsed.data;
          templateId = parsed.templateId === undefined ? null : parsed.templateId;
        } else if (parsed && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
          data = parsed.data;
          templateId = parsed.templateId === undefined ? null : parsed.templateId;
        }

        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('草稿不是对象');
        const hasKnownKey = DRAFT_KEYS.some(function(key) { return Object.prototype.hasOwnProperty.call(data, key); });
        if (!hasKnownKey) throw new Error('草稿没有可识别的简历字段');

        if (!confirm('导入草稿会覆盖当前页面已填写的内容，是否继续？')) return;

        applyDraft(data, templateId);
        showDraftToast('草稿导入成功，内容已自动填写');
      } catch (error) {
        console.error('草稿导入失败:', error);
        showDraftToast('草稿导入失败：文件不是有效的 JSON 草稿', true);
      } finally {
        draftFileInput.value = '';
      }
    };
    reader.onerror = function() {
      showDraftToast('草稿读取失败，请重试', true);
      draftFileInput.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  draftFileInput.addEventListener('change', function() {
    const file = this.files && this.files[0];
    handleDraftFile(file);
  });

  ['save-draft-btn', 'save-draft-mobile-btn'].forEach(function(id) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', downloadDraft);
  });
  ['import-draft-btn', 'import-draft-mobile-btn'].forEach(function(id) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', openDraftPicker);
  });

  // =========================================================
  // 演示数据（DEMO_MODE = true 时自动填充）
  // =========================================================
  if (DEMO_MODE) {
    fillDemoData();
  }

  function fillDemoData() {
    // 基本信息
    document.getElementById('fullname').value = '张三';
    document.getElementById('age').value = '28';
    document.getElementById('political-status').value = '中共党员';
    document.getElementById('phone').value = '13800138000';
    document.getElementById('email').value = 'san.zhang@example.com';
    document.getElementById('job-intention').value = '前端开发工程师';
    document.getElementById('address').value = '北京市海淀区中关村大街1号';
    document.getElementById('website').value = 'https://github.com/zhangsan';

    // 教育经历
    document.querySelector('.education-start').value = '2018-09';
    document.querySelector('.education-end').value = '2022-06';
    document.querySelector('.education-school').value = '北京大学';
    document.querySelector('.education-major').value = '计算机科学与技术';
    document.querySelector('.education-courses').value = '数据结构, 操作系统, 计算机网络, 数据库原理';

    // 实习/工作经历
    document.querySelector('.experience-start').value = '2022-07';
    document.querySelector('.experience-end').value = '2024-03';
    document.querySelector('.experience-company').value = '字节跳动';
    document.querySelector('.experience-position').value = '前端开发工程师';
    document.querySelector('.experience-description').value = '负责抖音电商后台管理系统开发，基于 React + TypeScript 技术栈，服务日均百万级请求';

    // 项目经历
    document.querySelector('.project-name').value = '在线简历生成工具';
    document.querySelector('.project-start').value = '2024-01';
    document.querySelector('.project-end').value = '2024-03';
    document.querySelector('.project-role').value = '项目负责人';
    document.querySelector('.project-description').value = '独立开发 ResumeCraft 简历制作工具，支持7套模板切换、实时预览、PDF导出等功能';

    // 校园经历
    document.querySelector('.campus-name').value = 'ACM 程序设计竞赛';
    document.querySelector('.campus-start').value = '2019-09';
    document.querySelector('.campus-end').value = '2021-06';
    document.querySelector('.campus-role').value = '队长';
    document.querySelector('.campus-description').value = '带领团队获得 ICPC 亚洲区域赛银牌，负责算法策略制定与代码实现';

    // 论文
    document.querySelector('.paper-title').value = '基于深度学习的图像识别方法研究';
    document.querySelector('.paper-journal').value = '计算机工程与应用';
    document.querySelector('.paper-date').value = '2023-06';
    document.querySelector('.paper-author-order').value = '第1作者';
    document.querySelector('.paper-index-type').value = '核心';
    document.querySelector('.paper-doi').value = 'https://doi.org/10.xxxxx';

    // 专利
    document.querySelector('.patent-name').value = '一种图像识别方法及系统';
    document.querySelector('.patent-number').value = 'CN2023XXXXXX.X';
    document.querySelector('.patent-date').value = '2023-09';
    document.querySelector('.patent-type').value = '发明';
    document.querySelector('.patent-status').value = '授权';
    document.querySelector('.patent-inventor-order').value = '第1发明人';

    // 著作权
    document.querySelector('.copyright-name').value = 'ResumeCraft 简历制作系统';
    document.querySelector('.copyright-number').value = '2023SRXXXXXX';
    document.querySelector('.copyright-date').value = '2023-12';

    // 技能与证书
    // 技能（第一个框已存在，直接赋值，后续调用 addSkillItem）
    document.querySelector('.skill-input').value = 'JavaScript';
    addSkillItem('TypeScript');
    addSkillItem('React');
    addSkillItem('Vue');
    addSkillItem('Node.js');
    addSkillItem('HTML5 / CSS3');
    addSkillItem('Webpack');
    addSkillItem('Git');
    addSkillItem('Docker');

    // 荣誉证书
    document.querySelector('.honor-input').value = '国家奖学金（2021年）';
    addHonorItem('ACM-ICPC 亚洲区域赛银牌');
    addHonorItem('校优秀毕业生');

    // 技能证书
    document.querySelector('.cert-input').value = '大学英语六级（CET-6）';
    addCertItem('计算机等级考试三级（数据库技术）');

    // 自我评价
    document.getElementById('self-intro').value = '热爱前端技术，具备扎实的计算机基础和丰富的项目经验，善于团队协作和解决复杂问题，持续关注前沿技术发展。';
  }
});

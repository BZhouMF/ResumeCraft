(function() {
  const tests = [];
  const renderedFixtures = [];

  function test(name, run) {
    tests.push({ name, run });
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  function visibleText(page) {
    return page.textContent.replace(/\s+/g, ' ').trim();
  }

  function allVisibleText(result) {
    return result.pages.map(visibleText).join(' ');
  }

  // 把对象里每个字符串都替换成注入载荷，用于验证所有字段的 HTML/脚本内容都被当作纯文本渲染
  function injectPayloads(value) {
    if (typeof value === 'string') {
      return '<script>window.__resumeXss=1</script>' +
        '<img src=x onerror="window.__resumeXss=2">' +
        '<svg/onload=window.__resumeXss=3>' +
        '<a href="javascript:window.__resumeXss=4">x</a>';
    }
    if (Array.isArray(value)) return value.map(injectPayloads);
    if (value && typeof value === 'object') {
      const copy = {};
      Object.keys(value).forEach(function(key) { copy[key] = injectPayloads(value[key]); });
      return copy;
    }
    return value;
  }

  function assertBlocksLocatable(result, templateName) {
    result.pages.forEach(function(page, pageIndex) {
      page.querySelectorAll('.resume-block').forEach(function(block) {
        assert(
          block.hasAttribute('data-resume-block') &&
            block.hasAttribute('data-resume-section') &&
            block.hasAttribute('data-resume-group') &&
            block.hasAttribute('data-resume-type'),
          templateName + ' 第 ' + (pageIndex + 1) + ' 页内容块缺少定位元数据'
        );
      });
    });
  }

  async function assertPagesFit(result) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;';
    document.body.appendChild(host);
    try {
      for (let index = 0; index < result.pages.length; index += 1) {
        const page = result.pages[index];
        host.replaceChildren(page.cloneNode(true));
        await new Promise(function(resolve) {
          requestAnimationFrame(function() { requestAnimationFrame(resolve); });
        });
        host.querySelectorAll('[data-slot]').forEach(function(slot) {
          assert(
            slot.scrollHeight <= slot.clientHeight + 2,
            '第 ' + (index + 1) + ' 页槽位溢出：' +
              slot.getAttribute('data-slot') + ' ' + slot.scrollHeight + ' > ' + slot.clientHeight
          );
          const slotRect = slot.getBoundingClientRect();
          slot.querySelectorAll('.resume-block, h2, h3, p, a').forEach(function(element) {
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            const outside =
              rect.left < slotRect.left - 2 ||
              rect.right > slotRect.right + 2 ||
              rect.top < slotRect.top - 2 ||
              rect.bottom > slotRect.bottom + 2;
            assert(
              !outside,
              '第 ' + (index + 1) + ' 页文字越界：' +
                element.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)
            );
          });
        });
      }
    } finally {
      host.remove();
    }
  }

  test('短简历保持单页', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.short,
      templateId: '1'
    });
    assert(result.pages.length === 1, '短简历应生成 1 页，实际为 ' + result.pages.length + ' 页');
    await assertPagesFit(result);
  });

  test('中等长度简历自动分为多页且每页不溢出', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.medium,
      templateId: '1'
    });
    assert(result.pages.length === 2, '中等长度简历应稳定生成 2 页，实际为 ' + result.pages.length + ' 页');
    assert(result.warnings.length === 0, '中等长度简历不应出现排版警告');
    await assertPagesFit(result);
  });

  test('超长描述和长标识符完整进入多页简历', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.longDescription,
      templateId: '1'
    });
    const content = allVisibleText(result);
    assert(
      result.pages.length >= 3 && result.pages.length <= 4,
      '超长简历应生成 3–4 页，实际为 ' + result.pages.length + ' 页'
    );
    assert(result.warnings.length === 0, '超长简历不应静默降级或产生排版警告');
    assert(content.includes('新成员可以在完成训练后独立承担常规值班'), '工作经历末段丢失');
    assert(content.includes('在没有影响线上结算的情况下完成任务'), '第二段工作经历末段丢失');
    assert(content.includes('使发布记录、告警和复盘文档可以相互关联'), '项目经历末段丢失');
    assert(content.includes('通过暂停低优先级流量、切换备用渠道和自动补发保证核心交易通知不受影响'), '消息平台项目尾段丢失');
    assert(content.includes('也可以从告警直接回放相关请求'), '告警治理项目尾段丢失');
    assert(content.includes('集团年度技术贡献奖'), '荣誉信息丢失');
    assert(content.includes('信息安全管理体系基础培训'), '证书信息丢失');
    assert(content.includes('持续把复杂系统变简单、把事情做完整'), '自我评价尾段丢失');
    assert(content.includes('backend-platform-and-data-infrastructure'), '长网址丢失');
    await assertPagesFit(result);
  });

  test('全空记录不会生成空板块', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.empty,
      templateId: '1'
    });
    const content = allVisibleText(result);
    assert(result.pages.length === 1, '空记录应保持 1 页');
    assert(!content.includes('教育背景'), '不应生成空教育板块');
    assert(!content.includes('实习工作经历'), '不应生成空工作板块');
    assert(!content.includes('项目经历'), '不应生成空项目板块');
    await assertPagesFit(result);
  });

  test('测试页样式不会压缩简历内部页面', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.longDescription,
      templateId: '1'
    });
    const preview = document.createElement('div');
    preview.className = 'page-scale';
    preview.style.cssText = 'position:fixed;left:-20000px;top:0;';
    preview.appendChild(result.pages[1].cloneNode(true));
    document.body.appendChild(preview);
    await new Promise(function(resolve) {
      requestAnimationFrame(function() { requestAnimationFrame(resolve); });
    });
    try {
      const nestedMain = preview.querySelector('.resume-page .resume-main');
      assert(
        getComputedStyle(nestedMain).marginBottom === '0px',
        '测试页的 main 外边距污染了简历续页'
      );
    } finally {
      preview.remove();
    }
  });

  // ========== 安全回归：所有字段注入 HTML/脚本载荷必须按纯文本渲染、不产生元素、不执行脚本 ==========

  (window.templateRegistry || []).forEach(function(tmpl) {
    test('模板「' + tmpl.name + '」注入载荷按纯文本渲染', async function() {
      var payload = '<script>window.__resumeXss = 1</script><img src=x onerror="window.__resumeXss=2">';
      var data = JSON.parse(JSON.stringify(window.ResumeFixtures.short));
      window.__resumeXss = 0;
      data.fullname = payload;
      data.age = payload;
      data.politicalStatus = payload;
      data.phone = payload;
      data.email = payload;
      data.jobIntention = payload;
      data.address = payload;
      data.website = payload;
      data.avatar = payload;
      ['education', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights'].forEach(function(kind) {
        (data[kind] || []).forEach(function(record) {
          Object.keys(record).forEach(function(key) { record[key] = payload; });
        });
      });
      ['skills', 'honors', 'certificates'].forEach(function(kind) {
        if (Array.isArray(data[kind])) data[kind] = data[kind].map(function() { return payload; });
      });
      data.selfIntro = payload;
      var result = await window.ResumeLayout.renderResume({ data: data, templateId: tmpl.id });
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;';
      document.body.appendChild(host);
      try {
        result.pages.forEach(function(page) { host.appendChild(page); });
        await new Promise(function(resolve) { setTimeout(resolve, 50); });
        assert(window.__resumeXss !== 1 && window.__resumeXss !== 2, '检测到注入脚本执行：' + window.__resumeXss);
        assert(
          host.querySelector('script, iframe, object, embed, svg, link, meta, img[onerror]') === null,
          '渲染结果中出现注入的元素节点'
        );
        assert(host.textContent.includes('<script>'), '载荷应按纯文本原样展示');
      } finally {
        delete window.__resumeXss;
        host.remove();
      }
    });
  });

  function isWhiteish(colorString) {
    var match = /rgba?\(([^)]+)\)/.exec(colorString || '');
    if (!match) return false;
    var parts = match[1].split(',').map(function(part) { return parseFloat(part); });
    if (parts.length < 3) return false;
    var alpha = parts.length > 3 ? parts[3] : 1;
    return parts[0] >= 240 && parts[1] >= 240 && parts[2] >= 240 && alpha >= 0.7;
  }

  // ========== 页眉模板回归：超长个人信息/联系方式被挤出页眉进入补充区后仍清晰可见 ==========

  (window.templateRegistry || []).forEach(function(tmpl) {
    test('模板「' + tmpl.name + '」页眉溢出后个人信息仍清晰可见', async function() {
      var template = window.ResumeTemplates && window.ResumeTemplates[tmpl.id];
      if (!template || !template.layout || template.layout.sidebar.length > 0) return; // 仅页眉型（单栏）模板
      var data = JSON.parse(JSON.stringify(window.ResumeFixtures.short));
      data.fullname = '欧阳震华·安德烈亚斯·亚历山大·克里斯托弗·伊丽莎白';
      data.jobIntention = '资深分布式系统架构师与高可用平台负责人（长期）'.repeat(2);
      data.address = '中华人民共和国浙江省杭州市余杭区未来科技城海创园某某大厦A座1801室（邮编311121）';
      data.website = 'https://example.com/' + 'very-long-path-segment-'.repeat(8);
      var result = await window.ResumeLayout.renderResume({ data: data, templateId: tmpl.id });
      assert(allVisibleText(result).includes(data.fullname), '超长姓名丢失');
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;';
      document.body.appendChild(host);
      try {
        result.pages.forEach(function(page) { host.appendChild(page); });
        await new Promise(function(resolve) { requestAnimationFrame(function() { requestAnimationFrame(resolve); }); });
        host.querySelectorAll('.resume-block[data-resume-type="profile"]').forEach(function(block) {
          var slot = block.closest('[data-slot]');
          if (!slot || slot.getAttribute('data-slot') !== 'main') return;
          var name = block.querySelector('h2');
          assert(name, '补充区个人信息缺少姓名元素');
          var color = getComputedStyle(name).color;
          assert(!isWhiteish(color), '补充区姓名颜色不可见：' + color);
        });
        host.querySelectorAll('.resume-block[data-resume-type="contact"]').forEach(function(block) {
          var slot = block.closest('[data-slot]');
          if (!slot || slot.getAttribute('data-slot') !== 'main') return;
          block.querySelectorAll('a, span').forEach(function(el) {
            if (!el.textContent.trim()) return;
            var color = getComputedStyle(el).color;
            assert(!isWhiteish(color), '补充区联系方式颜色不可见：' + color);
          });
        });
      } finally {
        host.remove();
      }
    });
  });

  // ========== 通用模板回归：注册表中的每一套模板都必须通过同一组排版检查 ==========

  (window.templateRegistry || []).forEach(function(tmpl) {
    test('模板「' + tmpl.name + '」短简历保持单页且不越界', async function() {
      const result = await window.ResumeLayout.renderResume({
        data: window.ResumeFixtures.short,
        templateId: tmpl.id
      });
      assert(result.pages.length === 1, '短简历应生成 1 页，实际为 ' + result.pages.length + ' 页');
      assertBlocksLocatable(result, '模板「' + tmpl.name + '」');
      await assertPagesFit(result);
    });

    test('模板「' + tmpl.name + '」超长简历内容完整且不越界', async function() {
      const result = await window.ResumeLayout.renderResume({
        data: window.ResumeFixtures.longDescription,
        templateId: tmpl.id
      });
      assert(result.pages.length >= 2, '超长简历应至少生成 2 页，实际为 ' + result.pages.length + ' 页');
      assert(result.warnings.length === 0, '超长简历不应产生排版警告：' + result.warnings.join('；'));
      assert(
        visibleText(result.pages[0]).includes(window.ResumeFixtures.longDescription.fullname),
        '第一页必须展示姓名（个人信息不能被挤出首页页眉）'
      );
      const content = allVisibleText(result);
      assert(content.includes('新成员可以在完成训练后独立承担常规值班'), '工作经历末段丢失');
      assert(content.includes('在没有影响线上结算的情况下完成任务'), '第二段工作经历末段丢失');
      assert(content.includes('使发布记录、告警和复盘文档可以相互关联'), '项目经历末段丢失');
      assert(content.includes('通过暂停低优先级流量、切换备用渠道和自动补发保证核心交易通知不受影响'), '消息平台项目尾段丢失');
      assert(content.includes('也可以从告警直接回放相关请求'), '告警治理项目尾段丢失');
      assert(content.includes('集团年度技术贡献奖'), '荣誉信息丢失');
      assert(content.includes('信息安全管理体系基础培训'), '证书信息丢失');
      assert(content.includes('持续把复杂系统变简单、把事情做完整'), '自我评价尾段丢失');
      assert(content.includes('backend-platform-and-data-infrastructure'), '长网址丢失');
      assertBlocksLocatable(result, '模板「' + tmpl.name + '」');
      await assertPagesFit(result);
    });

    test('模板「' + tmpl.name + '」全空记录不生成空板块', async function() {
      const result = await window.ResumeLayout.renderResume({
        data: window.ResumeFixtures.empty,
        templateId: tmpl.id
      });
      const content = allVisibleText(result);
      assert(result.pages.length === 1, '空记录应保持 1 页');
      assert(!content.includes('教育背景'), '不应生成空教育板块');
      assert(!content.includes('实习工作经历'), '不应生成空工作板块');
      assert(!content.includes('项目经历'), '不应生成空项目板块');
      assert(!content.includes('荣誉证书'), '不应生成空荣誉板块');
      await assertPagesFit(result);
    });
  });

  // ========== 简历语言回归：options.lang='en' 时板块标题、字段标签、日期与页脚转英文 ==========

  const ZH_TITLES = ['教育背景', '实习工作经历', '项目经历', '校园经历', '论文', '专利', '著作权', '荣誉证书', '技能证书', '自我评价', '补充信息'];

  function englishShortFixture() {
    const data = JSON.parse(JSON.stringify(window.ResumeFixtures.english));
    data.education = data.education.slice(0, 1);
    data.experience = data.experience.slice(0, 1);
    data.experience[0].description = 'Owned the data-permission service used by more than twenty business modules with an auditable decision trail.';
    data.projects = data.projects.slice(0, 1);
    data.projects[0].description = 'Consolidated messaging channels behind one delivery service with templating and delivery receipts.';
    data.campus = [];
    data.papers = [];
    data.patents = [];
    data.copyrights = [];
    data.honors = 'Annual Technical Contribution Award';
    data.certificates = 'PMP';
    data.selfIntro = 'Backend engineer focused on high-concurrency transaction and permission platforms.';
    return data;
  }

  test('英文模式：中文输入日期转成英文月份与 Present', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.english,
      templateId: '1',
      lang: 'en'
    });
    const content = allVisibleText(result);
    assert(content.includes('Sep 2014'), '开始年月未转成英文月份：' + content.slice(0, 120));
    assert(content.includes('Jul 2024'), '2024-07 未转成 Jul 2024');
    assert(content.includes('Present'), '“至今”未转成 Present');
    assert(!content.includes('至今'), '英文模式不应残留中文“至今”');
    assert(content.includes('Sep 2014 – Jun 2018'), '日期区间分隔符不是英文短横');
    await assertPagesFit(result);
  });

  test('中文模式：日期与板块标题保持原文', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.english,
      templateId: '1',
      lang: 'zh'
    });
    const content = allVisibleText(result);
    assert(content.includes('2014-09 - 2018-06'), '中文模式不应改写用户输入的日期');
    assert(content.includes('至今'), '中文模式不应把“至今”改成 Present');
    assert(content.includes('教育背景'), '中文模式应使用中文板块标题');
    await assertPagesFit(result);
  });

  (window.templateRegistry || []).forEach(function(tmpl) {
    test('模板「' + tmpl.name + '」英文短稿：板块与标签全英文且不越界', async function() {
      var result = await window.ResumeLayout.renderResume({
        data: englishShortFixture(),
        templateId: tmpl.id,
        lang: 'en'
      });
      var content = allVisibleText(result);
      assert(result.warnings.length === 0, '英文短稿不应产生排版警告：' + result.warnings.join('；'));
      assert(content.includes('Education'), '缺少英文教育板块标题');
      assert(content.includes('Experience') || content.includes('Projects'), '缺少英文经历/项目板块标题');
      ZH_TITLES.forEach(function(title) {
        assert(!content.includes(title), '英文模式残留中文板块标题：' + title);
      });
      assert(content.includes('Alex Chen'), '英文模式姓名丢失');
      assert(!content.includes(' 岁'), '英文模式不应残留中文年龄单位');
      assertBlocksLocatable(result, '模板「' + tmpl.name + '」（英文）');
      await assertPagesFit(result);
    });

    test('模板「' + tmpl.name + '」英文长稿：内容完整、页脚英文且不越界', async function() {
      var result = await window.ResumeLayout.renderResume({
        data: window.ResumeFixtures.english,
        templateId: tmpl.id,
        lang: 'en'
      });
      var content = allVisibleText(result);
      assert(result.pages.length >= 2, '英文长稿应至少 2 页，实际 ' + result.pages.length + ' 页');
      assert(result.warnings.length === 0, '英文长稿不应产生排版警告：' + result.warnings.join('；'));
      assert(visibleText(result.pages[0]).includes('Alex Chen'), '英文长稿第一页必须展示姓名');
      assert(content.includes('data-permission service'), '英文经历正文丢失');
      assert(content.includes('Provider timeouts') || content.includes('provider timeouts'), '英文项目正文丢失');
      assert(content.includes('Backend engineer with end-to-end experience'), '英文自我评价丢失');
      assert(content.includes('example.com/portfolio'), '英文长网址丢失');
      ZH_TITLES.forEach(function(title) {
        assert(!content.includes(title), '英文模式残留中文板块标题：' + title);
      });
      assert(!content.includes('至今'), '英文模式不应残留“至今”');
      for (var index = 1; index < result.pages.length; index += 1) {
        assert(
          visibleText(result.pages[index]).includes('Page ' + (index + 1)),
          '第 ' + (index + 1) + ' 页页脚未显示英文页码'
        );
        assert(
          !visibleText(result.pages[index]).includes('第 ' + (index + 1) + ' 页'),
          '第 ' + (index + 1) + ' 页页脚仍为中文页码'
        );
      }
      assertBlocksLocatable(result, '模板「' + tmpl.name + '」（英文长稿）');
      await assertPagesFit(result);
    });
  });

  // ========== C2：照片 / 年龄 / 政治面貌按场景隐藏 ==========

  var DISPLAY_AVATAR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  function displayFixture(display) {
    var data = JSON.parse(JSON.stringify(window.ResumeFixtures.short));
    data.age = '22';
    data.politicalStatus = '群众';
    data.avatar = DISPLAY_AVATAR;
    data.display = display;
    return data;
  }

  function profileBlockOf(result) {
    for (var index = 0; index < result.pages.length; index += 1) {
      var block = result.pages[index].querySelector('.resume-block[data-resume-section="profile"]');
      if (block) return block;
    }
    return null;
  }

  function assertProfileHidden(result, label) {
    var profile = profileBlockOf(result);
    assert(profile, label + ' 未渲染个人信息块');
    assert(profile.querySelector('img') === null, label + ' 隐藏照片后仍渲染了头像图片');
    assert(profile.querySelector('.fa-user') === null, label + ' 隐藏照片后仍渲染了头像占位图标');
    assert(profile.textContent.indexOf('+') === -1, label + ' 隐藏照片后仍渲染了头像占位框');
  }

  function assertProfileShown(result, label) {
    var profile = profileBlockOf(result);
    assert(profile, label + ' 未渲染个人信息块');
    assert(profile.querySelector('img') !== null, label + ' 显示照片时未渲染头像图片');
  }

  (window.templateRegistry || []).forEach(function(tmpl) {
    test('模板「' + tmpl.name + '」隐藏照片/年龄/政治面貌后不残留', async function() {
      var result = await window.ResumeLayout.renderResume({
        data: displayFixture({ avatar: false, age: false, politicalStatus: false }),
        templateId: tmpl.id
      });
      var content = allVisibleText(result);
      assertProfileHidden(result, '模板「' + tmpl.name + '」');
      assert(content.indexOf('22 岁') === -1, '模板「' + tmpl.name + '」隐藏年龄后仍出现“22 岁”');
      assert(content.indexOf('群众') === -1, '模板「' + tmpl.name + '」隐藏政治面貌后仍出现“群众”');
      assert(result.warnings.length === 0, '模板「' + tmpl.name + '」隐藏三项后出现排版警告：' + result.warnings.join('；'));
      await assertPagesFit(result);
    });

    test('模板「' + tmpl.name + '」默认显示照片/年龄/政治面貌', async function() {
      var result = await window.ResumeLayout.renderResume({
        data: displayFixture(undefined),
        templateId: tmpl.id
      });
      var content = allVisibleText(result);
      assertProfileShown(result, '模板「' + tmpl.name + '」');
      assert(content.indexOf('22 岁') !== -1, '模板「' + tmpl.name + '」默认应显示年龄');
      assert(content.indexOf('群众') !== -1, '模板「' + tmpl.name + '」默认应显示政治面貌');
      await assertPagesFit(result);
    });
  });

  test('只隐藏政治面貌时保留照片与年龄', async function() {
    var result = await window.ResumeLayout.renderResume({
      data: displayFixture({ avatar: true, age: true, politicalStatus: false }),
      templateId: '1'
    });
    assertProfileShown(result, '模板「1」部分隐藏');
    var content = allVisibleText(result);
    assert(content.indexOf('22 岁') !== -1, '只关政治面貌时年龄不应消失');
    assert(content.indexOf('群众') === -1, '政治面貌应被隐藏');
    await assertPagesFit(result);
  });

  function renderResult(result, fixtureName) {
    const section = document.createElement('section');
    section.className = 'fixture-card';
    section.dataset.fixture = fixtureName;

    const heading = document.createElement('div');
    heading.className = 'fixture-heading';
    const title = document.createElement('h2');
    title.textContent = result.fixtureLabel;
    const description = document.createElement('p');
    description.textContent =
      result.pages.length + ' 页 · ' +
      result.warnings.length + ' 条排版警告 · ' +
      Math.round(result.stats.durationMs) + 'ms';
    heading.append(title, description);

    const strip = document.createElement('div');
    strip.className = 'page-strip';
    result.pages.forEach(function(page, index) {
      const frame = document.createElement('div');
      frame.className = 'page-frame';
      const label = document.createElement('div');
      label.className = 'page-frame-label';
      label.innerHTML = '<span>第 ' + (index + 1) + ' 页</span><span>' +
        (page.dataset.slotSummary || '') + '</span>';
      const scale = document.createElement('div');
      scale.className = 'page-scale';
      scale.appendChild(page.cloneNode(true));
      frame.append(label, scale);
      strip.appendChild(frame);
    });

    section.append(heading, strip);
    return section;
  }

  async function run() {
    const results = [];
    try {
      if (!window.ResumeLayout || typeof window.ResumeLayout.renderResume !== 'function') {
        throw new Error('ResumeLayout.renderResume 接口尚不可用');
      }

      for (const item of tests) {
        try {
          await item.run();
          results.push({ name: item.name, passed: true, detail: '通过' });
        } catch (error) {
          results.push({ name: item.name, passed: false, detail: error.message });
        }
      }

      const fixtures = window.ResumeFixtures;
      for (const fixtureName of Object.keys(fixtures)) {
        const result = await window.ResumeLayout.renderResume({
          data: fixtures[fixtureName],
          templateId: '1'
        });
        result.fixtureLabel = fixtureName;
        renderedFixtures.push(result);
      }

      await new Promise(function(resolve) { setTimeout(resolve, 300); });
      for (const result of renderedFixtures) {
        try {
          await assertPagesFit(result);
          results.push({
            name: '样式稳定后页面不越界：' + result.fixtureLabel,
            passed: true,
            detail: '通过'
          });
        } catch (error) {
          results.push({
            name: '样式稳定后页面不越界：' + result.fixtureLabel,
            passed: false,
            detail: error.message
          });
        }
      }
    } catch (error) {
      results.push({ name: '测试环境', passed: false, detail: error.message });
    }

    renderResults(results);
    window.__resumeTestResult = {
      passed: results.every(function(result) { return result.passed; }),
      total: results.length,
      failed: results.filter(function(result) { return !result.passed; }).length,
      results,
      fixtures: renderedFixtures.map(function(result) {
        return {
          name: result.fixtureLabel,
          pages: result.pages.length,
          warnings: result.warnings,
          stats: result.stats
        };
      })
    };
  }

  function renderResults(results) {
    const summary = document.getElementById('test-summary');
    const container = document.getElementById('test-results');
    const passed = results.length > 0 && results.every(function(result) { return result.passed; });
    summary.dataset.testStatus = passed ? 'passed' : 'failed';
    summary.innerHTML = '<strong>' + (passed ? '全部通过' : '存在失败') + '</strong><span>' +
      results.filter(function(result) { return result.passed; }).length +
      ' / ' + results.length + ' 项测试</span>';

    container.replaceChildren();
    results.forEach(function(result) {
      const row = document.createElement('div');
      row.className = 'test-row ' + (result.passed ? 'pass' : 'fail');
      row.innerHTML = '<span class="badge">' + (result.passed ? 'PASS' : 'FAIL') + '</span>' +
        '<span class="test-name"></span><span class="test-detail"></span>';
      row.querySelector('.test-name').textContent = result.name;
      row.querySelector('.test-detail').textContent = result.detail;
      container.appendChild(row);
    });

    const previewContainer = document.getElementById('fixture-previews');
    previewContainer.replaceChildren();
    renderedFixtures.forEach(function(result) {
      previewContainer.appendChild(renderResult(result, result.fixtureLabel));
    });
  }

  document.addEventListener('DOMContentLoaded', function() {
    run().catch(function(error) {
      renderResults([{ name: '测试执行器', passed: false, detail: error.message }]);
    });
  });
})();

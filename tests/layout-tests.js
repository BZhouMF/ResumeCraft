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

  function assertPagesFit(result) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;';
    document.body.appendChild(host);
    try {
      result.pages.forEach(function(page, index) {
        host.replaceChildren(page.cloneNode(true));
        host.querySelectorAll('[data-slot]').forEach(function(slot) {
          assert(
            slot.scrollHeight <= slot.clientHeight + 2,
            '第 ' + (index + 1) + ' 页槽位溢出：' +
              slot.getAttribute('data-slot') + ' ' + slot.scrollHeight + ' > ' + slot.clientHeight
          );
        });
      });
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
    assertPagesFit(result);
  });

  test('中等长度简历自动分为多页且每页不溢出', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.medium,
      templateId: '1'
    });
    assert(result.pages.length === 2, '中等长度简历应稳定生成 2 页，实际为 ' + result.pages.length + ' 页');
    assert(result.warnings.length === 0, '中等长度简历不应出现排版警告');
    assertPagesFit(result);
  });

  test('超长描述和长标识符完整进入多页简历', async function() {
    const result = await window.ResumeLayout.renderResume({
      data: window.ResumeFixtures.longDescription,
      templateId: '1'
    });
    const content = allVisibleText(result);
    assert(result.pages.length === 4, '超长简历应稳定生成 4 页，实际为 ' + result.pages.length + ' 页');
    assert(result.warnings.length === 0, '超长简历不应静默降级或产生排版警告');
    for (let index = 1; index <= 18; index += 1) {
      assert(content.includes('第 ' + index + ' 阶段'), '超长项目描述第 ' + index + ' 段丢失');
    }
    assert(content.includes('LONG_TOKEN_'), '无空格长标识符丢失');
    for (let index = 1; index <= 36; index += 1) {
      assert(content.includes('第 ' + index + ' 项荣誉'), '侧栏荣誉第 ' + index + ' 项丢失');
    }
    for (let index = 1; index <= 24; index += 1) {
      assert(content.includes('第 ' + index + ' 项证书'), '侧栏证书第 ' + index + ' 项丢失');
    }
    assert(content.includes('【自我评价结束】'), '自我评价尾段丢失');
    assertPagesFit(result);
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
    assertPagesFit(result);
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

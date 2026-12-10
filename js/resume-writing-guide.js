// ResumeCraft 表单写作引导（E2）
// 纯前端、无网络：只提供字段示例、句式和建议字数，不写简历数据。
(function(global) {
  'use strict';

  var GUIDES = {
    experience: {
      titleKey: 'guide.title.experience',
      tipKey: 'guide.tip.experience',
      exampleKey: 'guide.example.experience',
      patternKeys: ['guide.pattern.experience.1', 'guide.pattern.experience.2'],
      min: 80,
      max: 180,
      limit: 300
    },
    projects: {
      titleKey: 'guide.title.projects',
      tipKey: 'guide.tip.projects',
      exampleKey: 'guide.example.projects',
      patternKeys: ['guide.pattern.projects.1', 'guide.pattern.projects.2'],
      min: 60,
      max: 160,
      limit: 240
    },
    campus: {
      titleKey: 'guide.title.campus',
      tipKey: 'guide.tip.campus',
      exampleKey: 'guide.example.campus',
      patternKeys: ['guide.pattern.campus.1', 'guide.pattern.campus.2'],
      min: 40,
      max: 120,
      limit: 200
    },
    research: {
      titleKey: 'guide.title.research',
      tipKey: 'guide.tip.research',
      exampleKey: 'guide.example.research',
      patternKeys: ['guide.pattern.research.1', 'guide.pattern.research.2'],
      min: 50,
      max: 150,
      limit: 240
    },
    selfIntro: {
      titleKey: 'guide.title.selfIntro',
      tipKey: 'guide.tip.selfIntro',
      exampleKey: 'guide.example.selfIntro',
      patternKeys: ['guide.pattern.selfIntro.1', 'guide.pattern.selfIntro.2'],
      min: 80,
      max: 180,
      limit: 220
    }
  };

  function guideFor(key) {
    return key && GUIDES[key] ? GUIDES[key] : null;
  }

  function keys() {
    return Object.keys(GUIDES);
  }

  global.ResumeWritingGuide = {
    guideFor: guideFor,
    keys: keys
  };
})(window);

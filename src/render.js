(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function currentChapterId(state) {
    return state && state.position ? state.position.chapterId : null;
  }

  function renderNavigation(course, state, progress, showingResults) {
    var activeChapterId = showingResults ? null : currentChapterId(state);
    var chapters = course && Array.isArray(course.chapters) ? course.chapters : [];
    var answered = progress && Number.isFinite(progress.answered) ? progress.answered : 0;
    var chapterProgress = progress && Array.isArray(progress.chapters) ? progress.chapters : [];
    function progressForChapter(chapterId) {
      return chapterProgress.find(function matches(item) { return item.id === chapterId; }) || { viewed: 0, totalCards: 0, complete: false };
    }
    function chapterProgressLabel(chapterId) {
      var item = progressForChapter(chapterId);
      return item.complete ? '已完成' : '已浏览 ' + item.viewed + ' / ' + item.totalCards;
    }
    var options = chapters.map(function renderOption(chapter) {
      return '<option value="' + escapeHtml(chapter.id) + '"' + (chapter.id === activeChapterId ? ' selected' : '') + '>'
        + '第 ' + escapeHtml(chapter.number) + ' 章：' + escapeHtml(chapter.shortTitle || chapter.title) + '（' + escapeHtml(chapterProgressLabel(chapter.id)) + '）</option>';
    }).join('');
    var buttons = chapters.map(function renderChapter(chapter) {
      var isCurrent = chapter.id === activeChapterId;
      return '<li><button class="chapter-button' + (isCurrent ? ' is-current' : '') + '" type="button" data-action="open-chapter" data-chapter-id="' + escapeHtml(chapter.id) + '"'
        + (isCurrent ? ' aria-current="page"' : '') + '>'
        + '<span class="chapter-number">' + escapeHtml(chapter.number) + '</span>'
        + '<span>第 ' + escapeHtml(chapter.number) + ' 章<br><strong>' + escapeHtml(chapter.shortTitle || chapter.title) + '</strong></span>'
        + '<small data-chapter-progress="' + escapeHtml(chapter.id) + '">' + escapeHtml(chapterProgressLabel(chapter.id)) + '</small>'
        + '</button></li>';
    }).join('');

    var resultsButton = answered > 0
      ? '<button class="report-nav-button' + (showingResults ? ' is-current' : '') + '" type="button" data-action="open-results"' + (showingResults ? ' aria-current="page"' : '') + '><span aria-hidden="true">◎</span><span>学习报告</span></button>'
      : '';
    return '<label class="chapter-select-label"><span>课程章节</span><select data-action="open-chapter">' + options + '</select></label>'
      + '<ol class="chapter-list">' + buttons + '</ol>' + resultsButton;
  }

  function renderTakeaways(card) {
    var items = [
      card.body,
      card.callout || '用 TypeScript 的熟悉概念建立直觉，再回到 Objective-C 的原生语义。',
    ].filter(Boolean);
    return '<section class="takeaways" aria-labelledby="takeaways-title"><h3 id="takeaways-title">带走这几点</h3><ul>'
      + items.map(function renderItem(item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('')
      + '</ul></section>';
  }

  function selectedValues(selected) {
    return Array.isArray(selected) ? selected.slice() : (selected ? [selected] : []);
  }

  function isCorrect(card, selected) {
    var answer = card && card.answer;
    if (Array.isArray(answer)) {
      if (!Array.isArray(selected) || answer.length !== selected.length) return false;
      var expected = answer.slice();
      var actual = selected.slice();
      if (card.questionType !== 'sequence') {
        expected.sort();
        actual.sort();
      }
      return expected.every(function sameValue(value, index) { return value === actual[index]; });
    }
    return answer === selected;
  }

  function optionById(options, id) {
    return (options || []).find(function matches(option) { return option.id === id; });
  }

  function renderChoiceControl(card, selected, disabled) {
    var isMultiple = card.questionType === 'multiple';
    var values = selectedValues(selected);
    return '<fieldset class="question-options"><legend class="visually-hidden">' + escapeHtml(card.prompt) + '</legend>'
      + (card.options || []).map(function renderOption(option) {
        var controlId = 'answer-' + card.id + '-' + option.id;
        var checked = values.indexOf(option.id) !== -1;
        return '<label class="answer-option" for="' + escapeHtml(controlId) + '"><input id="' + escapeHtml(controlId) + '" type="' + (isMultiple ? 'checkbox' : 'radio') + '" name="answer-' + escapeHtml(card.id) + '" value="' + escapeHtml(option.id) + '"' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + escapeHtml(option.label) + '</span></label>';
      }).join('') + '</fieldset>';
  }

  function renderMatchControl(card, selected, disabled) {
    var values = selectedValues(selected);
    return '<div class="match-options">' + (card.items || []).map(function renderItem(item) {
      var selectedPair = values.find(function mapsItem(pair) { return pair.indexOf(item.id + ':') === 0; });
      var selectedChoiceId = selectedPair ? selectedPair.slice(item.id.length + 1) : '';
      var controlId = 'answer-' + card.id + '-' + item.id;
      return '<label class="match-row" for="' + escapeHtml(controlId) + '"><span>' + escapeHtml(item.label) + '</span><select id="' + escapeHtml(controlId) + '" data-match-left="' + escapeHtml(item.id) + '" aria-label="' + escapeHtml(item.label) + '"' + (disabled ? ' disabled' : '') + '><option value="">请选择</option>'
        + (card.choices || []).map(function renderChoice(choice) { return '<option value="' + escapeHtml(choice.id) + '"' + (choice.id === selectedChoiceId ? ' selected' : '') + '>' + escapeHtml(choice.label) + '</option>'; }).join('')
        + '</select></label>';
    }).join('') + '</div>';
  }

  function renderSequenceControl(card, selected, disabled) {
    var values = selectedValues(selected);
    var initialOrder = Array.isArray(card.initialOrder) ? card.initialOrder : (card.items || []).map(function itemId(item) { return item.id; });
    var order = values.length === (card.items || []).length ? values : initialOrder;
    return '<ol class="sequence-options" data-sequence>' + order.map(function renderSequenceItem(itemId, index) {
      var item = optionById(card.items, itemId);
      if (!item) return '';
      return '<li data-sequence-id="' + escapeHtml(item.id) + '"><span>' + escapeHtml(item.label) + '</span><span class="sequence-actions"><button type="button" class="secondary-button" data-action="move-sequence" data-direction="up"' + (disabled || index === 0 ? ' disabled' : '') + ' aria-label="将“' + escapeHtml(item.label) + '”上移">上移</button><button type="button" class="secondary-button" data-action="move-sequence" data-direction="down"' + (disabled || index === order.length - 1 ? ' disabled' : '') + ' aria-label="将“' + escapeHtml(item.label) + '”下移">下移</button></span></li>';
    }).join('') + '</ol>';
  }

  function renderQuestionControls(card, selected, disabled) {
    if (card.questionType === 'match') return renderMatchControl(card, selected, disabled);
    if (card.questionType === 'sequence') return renderSequenceControl(card, selected, disabled);
    return renderChoiceControl(card, selected, disabled);
  }

  function feedbackForSelection(card, selected) {
    var values = selectedValues(selected);
    if (card.questionType === 'match') {
      return values.map(function feedbackForPair(pair) {
        var pieces = pair.split(':');
        var item = optionById(card.items, pieces[0]);
        var choice = optionById(card.choices, pieces[1]);
        return (item ? item.feedback : '') + (choice ? ' ' + choice.feedback : '');
      }).filter(Boolean);
    }
    var candidates = card.questionType === 'sequence' ? card.items : card.options;
    return values.map(function feedbackForValue(value) {
      var candidate = optionById(candidates, value);
      return candidate ? candidate.feedback : '';
    }).filter(Boolean);
  }

  function correctAnswerSummary(card) {
    var answer = selectedValues(card.answer);
    if (card.questionType === 'match') {
      return answer.map(function describePair(pair) {
        var pieces = pair.split(':');
        var item = optionById(card.items, pieces[0]);
        var choice = optionById(card.choices, pieces[1]);
        return (item ? item.label : pieces[0]) + ' → ' + (choice ? choice.label : pieces[1]);
      }).join('；');
    }
    var candidates = card.questionType === 'sequence' ? card.items : card.options;
    return answer.map(function describeValue(value) {
      var candidate = optionById(candidates, value);
      return candidate ? candidate.label : value;
    }).join('；');
  }

  function renderFeedback(card, answerState) {
    if (!answerState) return '';
    var correct = answerState.currentCorrect === true;
    var selectedFeedback = feedbackForSelection(card, answerState.currentSelected).map(function renderFeedbackItem(item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');
    return '<section class="answer-feedback ' + (correct ? 'is-correct' : 'is-incorrect') + '" data-feedback tabindex="-1" role="status"><p class="answer-status"><span aria-hidden="true">' + (correct ? '✓' : '✗') + '</span> ' + (correct ? '回答正确' : '回答不正确') + '</p>'
      + (selectedFeedback ? '<ul class="option-feedback">' + selectedFeedback + '</ul>' : '')
      + '<p>' + escapeHtml(card.explanation || '') + '</p><p><strong>正确答案：</strong>' + escapeHtml(correctAnswerSummary(card)) + '</p>'
      + '<button type="button" class="secondary-button" data-action="retry-answer">重新作答</button></section>';
  }

  function isCompleteSelection(card, selected) {
    if (card.questionType === 'match') return selectedValues(selected).length === (card.items || []).length;
    if (card.questionType === 'sequence') return true;
    return selectedValues(selected).length > 0;
  }

  function renderQuestion(card, answerState, options) {
    options = options || {};
    var selected = options.selected !== undefined ? options.selected : (answerState ? answerState.currentSelected : null);
    var showingFeedback = answerState && !options.retrying;
    var complete = isCompleteSelection(card, selected);
    return '<article class="lesson-card question-card" data-card-id="' + escapeHtml(card.id) + '">'
      + '<p class="eyebrow">练习</p><h2 id="card-title" tabindex="-1">' + escapeHtml(card.prompt) + '</h2>'
      + '<p class="question-intro">先判断你的答案，再展开提示回顾关键概念。</p>'
      + renderQuestionControls(card, selected, showingFeedback)
      + '<div class="question-actions"><button type="button" class="secondary-button" data-action="show-hint">显示提示</button>'
      + (showingFeedback ? '' : '<button type="button" class="primary-button" data-action="submit-answer"' + (complete ? '' : ' disabled aria-disabled="true"') + '>提交答案</button>') + '</div>'
      + '<p class="hint" hidden>' + escapeHtml(card.hint || '') + '</p>' + (showingFeedback ? renderFeedback(card, answerState) : '')
      + '</article>';
  }

  function renderCard(card, answerState, options) {
    if (!card) return '<article class="lesson-card"><h2 id="card-title" tabindex="-1">课程内容暂不可用</h2></article>';
    if (card.kind === 'question') return renderQuestion(card, answerState, options);
    var code = card.code ? '<section class="code-example" aria-labelledby="code-title"><h3 id="code-title">Objective-C 示例</h3><pre><code>' + escapeHtml(card.code) + '</code></pre></section>' : '';
    var analogy = card.tsAnalogy ? '<aside class="ts-analogy"><p class="eyebrow">TypeScript 对照</p><p>' + escapeHtml(card.tsAnalogy) + '</p></aside>' : '';
    var callout = card.callout ? '<p class="callout" role="note">' + escapeHtml(card.callout) + '</p>' : '';
    return '<article class="lesson-card" data-card-id="' + escapeHtml(card.id) + '">'
      + '<p class="eyebrow">概念课</p><h2 id="card-title" tabindex="-1">' + escapeHtml(card.title) + '</h2>'
      + '<p class="lesson-body">' + escapeHtml(card.body) + '</p>' + code + analogy + callout + renderTakeaways(card)
      + '</article>';
  }

  function renderProgress(progress) {
    var viewed = progress && Number.isFinite(progress.viewed) ? progress.viewed : 0;
    var total = progress && Number.isFinite(progress.totalCards) ? progress.totalCards : 0;
    var percent = progress && Number.isFinite(progress.percent) ? progress.percent : 0;
    var answered = progress && Number.isFinite(progress.answered) ? progress.answered : 0;
    var firstAttemptCorrect = progress && Number.isFinite(progress.firstAttemptCorrect) ? progress.firstAttemptCorrect : 0;
    var remainingMinutes = progress && Number.isFinite(progress.remainingMinutes) ? Math.max(0, progress.remainingMinutes) : 0;
    return '<section class="progress-card" aria-labelledby="progress-title"><div class="progress-heading"><p class="eyebrow">学习状态</p><h2 id="progress-title">总体进度 ' + percent + '%</h2><p>已浏览 ' + viewed + ' / ' + total + ' 张卡片</p></div>'
      + '<div class="progress-summary"><p class="remaining-time">预计剩余 ' + remainingMinutes + ' 分钟</p><div class="progress-track" role="progressbar" aria-label="课程浏览进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"><span style="width: ' + percent + '%"></span></div>'
      + '<p class="progress-score">首次答对 ' + firstAttemptCorrect + ' / ' + answered + '</p></div><div class="progress-actions"><button type="button" class="primary-button" data-action="continue-learning">继续学习</button><button type="button" class="reset-button" data-action="open-reset">重置进度</button></div></section>';
  }

  function renderResults(progress, mastery, reviewTargets) {
    var topicLabels = {
      'files-and-class-shape': '文件与类结构',
      'objects-methods-properties': '对象、方法与属性',
      'foundation-collections': 'Foundation 集合',
      'dynamic-types-and-null': '动态类型与空值',
      blocks: 'Block',
      'protocols-and-delegates': 'Protocol 与 Delegate',
      'ownership-and-categories': '内存所有权与 Category',
    };
    var answered = progress && Number.isFinite(progress.answered) ? progress.answered : 0;
    var totalQuestions = progress && Number.isFinite(progress.totalQuestions) ? progress.totalQuestions : 0;
    var firstAttemptCorrect = progress && Number.isFinite(progress.firstAttemptCorrect) ? progress.firstAttemptCorrect : 0;
    var viewed = progress && Number.isFinite(progress.viewed) ? progress.viewed : 0;
    var totalCards = progress && Number.isFinite(progress.totalCards) ? progress.totalCards : 0;
    var percent = progress && Number.isFinite(progress.percent) ? progress.percent : 0;
    var accuracy = answered === 0 ? 0 : Math.round((firstAttemptCorrect / answered) * 100);
    var rows = (mastery || []).map(function renderMastery(item) {
      var mastered = item.status === 'mastered';
      return '<li class="mastery-row ' + (mastered ? 'is-mastered' : 'needs-review') + '" data-mastery-topic="' + escapeHtml(item.topic) + '">'
        + '<div><p class="mastery-topic">' + escapeHtml(topicLabels[item.topic] || item.topic) + '</p>'
        + '<p class="mastery-count">首次答对 ' + escapeHtml(item.correct) + ' / 已作答 ' + escapeHtml(item.answered) + '</p></div>'
        + '<p class="mastery-status"><span aria-hidden="true">' + (mastered ? '✓' : '!') + '</span> ' + (mastered ? '已掌握' : '建议复习') + '</p>'
        + (mastered || !reviewTargets || !reviewTargets[item.topic] ? '' : '<button type="button" class="secondary-button" data-action="review-topic" data-topic="' + escapeHtml(item.topic) + '">复习该主题</button>')
        + '</li>';
    }).join('');
    return '<article class="results-card" aria-labelledby="card-title"><p class="eyebrow">课程总结</p><h2 id="card-title" tabindex="-1">学习报告</h2>'
      + '<div class="result-summary"><p><strong>完成度 ' + escapeHtml(percent) + '%</strong><span>已浏览 ' + escapeHtml(viewed) + ' / ' + escapeHtml(totalCards) + ' 张卡片</span></p>'
      + '<p><strong>首次作答正确率 ' + escapeHtml(accuracy) + '%（' + escapeHtml(firstAttemptCorrect) + ' / ' + escapeHtml(answered) + '）</strong><span>共 ' + escapeHtml(totalQuestions) + ' 道确定答案练习</span></p></div>'
      + '<section class="mastery-section" aria-labelledby="mastery-title"><h3 id="mastery-title">七个主题掌握度</h3><ul class="mastery-list">' + rows + '</ul></section>'
      + '<section class="next-steps" aria-labelledby="next-steps-title"><h3 id="next-steps-title">从语言走向应用</h3><p>下一步建议：继续学习 UIKit 页面、生命周期、列表和导航。</p></section>'
      + '<p class="result-boundary">本报告只统计确定答案的卡片练习，不代表 Objective-C 编译或真实工程验证。</p></article>';
  }

  root.ObjCCourse.render = {
    renderNavigation: renderNavigation,
    renderCard: renderCard,
    renderProgress: renderProgress,
    renderResults: renderResults,
    isCorrect: isCorrect,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);

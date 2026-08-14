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

  function renderNavigation(course, state) {
    var activeChapterId = currentChapterId(state);
    var chapters = course && Array.isArray(course.chapters) ? course.chapters : [];
    var options = chapters.map(function renderOption(chapter) {
      return '<option value="' + escapeHtml(chapter.id) + '"' + (chapter.id === activeChapterId ? ' selected' : '') + '>'
        + '第 ' + escapeHtml(chapter.number) + ' 章：' + escapeHtml(chapter.shortTitle || chapter.title) + '</option>';
    }).join('');
    var buttons = chapters.map(function renderChapter(chapter) {
      var isCurrent = chapter.id === activeChapterId;
      return '<li><button class="chapter-button' + (isCurrent ? ' is-current' : '') + '" type="button" data-action="open-chapter" data-chapter-id="' + escapeHtml(chapter.id) + '"'
        + (isCurrent ? ' aria-current="page"' : '') + '>'
        + '<span class="chapter-number">' + escapeHtml(chapter.number) + '</span>'
        + '<span>第 ' + escapeHtml(chapter.number) + ' 章<br><strong>' + escapeHtml(chapter.shortTitle || chapter.title) + '</strong></span>'
        + '<small>' + escapeHtml(chapter.minutes) + ' 分钟</small>'
        + '</button></li>';
    }).join('');

    return '<label class="chapter-select-label"><span>课程章节</span><select data-action="open-chapter">' + options + '</select></label>'
      + '<ol class="chapter-list">' + buttons + '</ol>';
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

  function renderQuestion(card, answerState) {
    var answerNote = answerState ? '<p class="answer-state">这道题已有学习记录；作答交互将在下一步课程中启用。</p>' : '';
    return '<article class="lesson-card question-card" data-card-id="' + escapeHtml(card.id) + '">'
      + '<p class="eyebrow">练习</p><h2 id="card-title" tabindex="-1">' + escapeHtml(card.prompt) + '</h2>'
      + '<p class="question-intro">先判断你的答案，再展开提示回顾关键概念。</p>'
      + '<div class="question-actions"><button type="button" class="secondary-button" data-action="show-hint">显示提示</button>'
      + '<button type="button" class="primary-button" data-action="submit-answer" disabled aria-disabled="true">提交答案</button></div>'
      + '<p class="hint" hidden>' + escapeHtml(card.hint || '') + '</p>' + answerNote
      + '</article>';
  }

  function renderCard(card, answerState) {
    if (!card) return '<article class="lesson-card"><h2 id="card-title" tabindex="-1">课程内容暂不可用</h2></article>';
    if (card.kind === 'question') return renderQuestion(card, answerState);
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
    return '<section class="progress-card" aria-labelledby="progress-title"><p class="eyebrow">学习进度</p><h2 id="progress-title">已浏览 ' + viewed + ' / ' + total + '</h2>'
      + '<div class="progress-track" role="progressbar" aria-label="课程浏览进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"><span style="width: ' + percent + '%"></span></div>'
      + '<p>' + percent + '% 已完成浏览</p><button type="button" class="reset-button" data-action="open-reset">重置进度</button></section>';
  }

  function renderResults(progress, mastery) {
    var answered = progress && Number.isFinite(progress.answered) ? progress.answered : 0;
    var rows = (mastery || []).map(function renderMastery(item) {
      return '<li>' + escapeHtml(item.topic) + '：' + escapeHtml(item.correct) + '/' + escapeHtml(item.answered) + '</li>';
    }).join('');
    return '<section class="results-card" aria-labelledby="results-title"><h2 id="results-title">学习报告</h2><p>已作答 ' + answered + ' 题。</p><ul>' + rows + '</ul></section>';
  }

  root.ObjCCourse.render = {
    renderNavigation: renderNavigation,
    renderCard: renderCard,
    renderProgress: renderProgress,
    renderResults: renderResults,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);

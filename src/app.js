(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};

  function findChapter(course, chapterId) {
    return course.chapters.find(function matches(chapter) { return chapter.id === chapterId; }) || course.chapters[0];
  }

  function cardLocation(course, cardId) {
    for (var chapterIndex = 0; chapterIndex < course.chapters.length; chapterIndex += 1) {
      var cards = course.chapters[chapterIndex].cards;
      for (var cardIndex = 0; cardIndex < cards.length; cardIndex += 1) {
        if (cards[cardIndex].id === cardId) return { chapterIndex: chapterIndex, cardIndex: cardIndex };
      }
    }
    return null;
  }

  function adjacentCard(course, state, direction) {
    var location = cardLocation(course, state.position.cardId);
    if (!location) return null;
    var chapter = course.chapters[location.chapterIndex];
    var inChapter = chapter.cards[location.cardIndex + direction];
    if (inChapter) return { chapter: chapter, card: inChapter };
    var adjacentChapter = course.chapters[location.chapterIndex + direction];
    if (!adjacentChapter || !adjacentChapter.cards.length) return null;
    return { chapter: adjacentChapter, card: adjacentChapter.cards[direction > 0 ? 0 : adjacentChapter.cards.length - 1] };
  }

  function normalizedPosition(course, position) {
    var chapter = findChapter(course, position && position.chapterId);
    var card = chapter.cards.find(function matches(candidate) { return candidate.id === (position && position.cardId); }) || chapter.cards[0];
    return { chapter: chapter, card: card };
  }

  function positionForCard(course, cardId) {
    var location = cardLocation(course, cardId);
    if (!location) return null;
    return {
      chapter: course.chapters[location.chapterIndex],
      card: course.chapters[location.chapterIndex].cards[location.cardIndex],
    };
  }

  function cardIdFromHash(location) {
    var match = location && typeof location.hash === 'string' && location.hash.match(/^#card=([^&]+)$/);
    if (!match) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch (error) {
      return null;
    }
  }

  root.ObjCCourse.app = {
    start: function start() {
      var course = root.ObjCCourse.course;
      var store = root.ObjCCourse.state.createStore({ course: course });
      var nav = root.document.getElementById('course-nav');
      var main = root.document.getElementById('course-main');
      var progress = root.document.getElementById('course-progress');
      var liveRegion = root.document.getElementById('live-region');
      var resetDialog = root.document.getElementById('reset-dialog');
      var revealedHints = {};
      var drafts = {};
      var retrying = {};
      var showingResults = false;
      var storageWarning = null;

      function renderProgressPanel(progressState) {
        progress.innerHTML = root.ObjCCourse.render.renderProgress(progressState);
        if (!storageWarning) return;
        var warning = root.document.createElement('p');
        warning.className = 'storage-warning';
        warning.setAttribute('data-storage-warning', '');
        warning.setAttribute('role', 'status');
        warning.textContent = storageWarning;
        progress.querySelector('.progress-card').appendChild(warning);
      }

      function reviewTargets() {
        var answers = store.getState().answers;
        var targets = {};
        course.chapters.forEach(function inspectChapter(chapter) {
          chapter.cards.forEach(function inspectCard(card) {
            if (card.kind !== 'question' || targets[card.topic]) return;
            if (answers[card.id] && answers[card.id].firstCorrect === false) targets[card.topic] = card.id;
          });
        });
        return targets;
      }

      function activate(chapter, card, options) {
        options = options || {};
        showingResults = false;
        store.setPosition(chapter.id, card.id);
        store.markViewed(card.id);
        var state = store.getState();
        nav.innerHTML = root.ObjCCourse.render.renderNavigation(course, state, store.getProgress(), false);
        if (options.selection !== undefined) drafts[card.id] = options.selection;
        var questionOptions = {
          selected: Object.prototype.hasOwnProperty.call(drafts, card.id) ? drafts[card.id] : undefined,
          retrying: retrying[card.id] === true,
        };
        main.innerHTML = root.ObjCCourse.render.renderCard(card, state.answers[card.id], questionOptions);
        renderProgressPanel(store.getProgress());
        var controls = root.document.getElementById('card-controls');
        var previous = adjacentCard(course, state, -1);
        var next = adjacentCard(course, state, 1);
        if (controls) {
          controls.querySelector('[data-action="previous-card"]').disabled = !previous;
          controls.querySelector('[data-action="next-card"]').disabled = false;
        }
        var hint = main.querySelector('.hint');
        if (hint && revealedHints[card.id]) hint.hidden = false;
        if (options.updateHash !== false && root.history && root.location.hash !== '#card=' + encodeURIComponent(card.id)) {
          root.history.replaceState(null, '', '#card=' + encodeURIComponent(card.id));
        }
        if (options.announcement) liveRegion.textContent = options.announcement;
        else liveRegion.textContent = '已打开第 ' + chapter.number + ' 章：' + (card.title || '练习') + '。';
        if (options.focus === 'feedback') {
          var feedback = main.querySelector('[data-feedback]');
          if (feedback) feedback.focus({ preventScroll: true });
        } else if (options.focus !== false) main.querySelector('#card-title').focus({ preventScroll: true });
      }

      function showResults(options) {
        options = options || {};
        showingResults = true;
        var state = store.getState();
        var progressState = store.getProgress();
        nav.innerHTML = root.ObjCCourse.render.renderNavigation(course, state, progressState, true);
        main.innerHTML = root.ObjCCourse.render.renderResults(progressState, store.getMastery(), reviewTargets());
        renderProgressPanel(progressState);
        var controls = root.document.getElementById('card-controls');
        if (controls) {
          controls.querySelector('[data-action="previous-card"]').disabled = false;
          controls.querySelector('[data-action="next-card"]').disabled = true;
        }
        if (options.updateHash !== false && root.history && root.location.hash !== '#report') {
          root.history.replaceState(null, '', '#report');
        }
        liveRegion.textContent = '已打开学习报告。';
        if (options.focus !== false) main.querySelector('#card-title').focus({ preventScroll: true });
      }

      function current() {
        return normalizedPosition(course, store.getState().position);
      }

      function openChapter(chapterId) {
        var chapter = findChapter(course, chapterId);
        activate(chapter, chapter.cards[0]);
      }

      function readSelection(card) {
        if (!card || card.kind !== 'question') return null;
        if (card.questionType === 'sequence') {
          return Array.from(main.querySelectorAll('[data-sequence-id]')).map(function sequenceId(item) { return item.getAttribute('data-sequence-id'); });
        }
        if (card.questionType === 'match') {
          return Array.from(main.querySelectorAll('[data-match-left]')).map(function selectedMatch(select) {
            return select.value ? select.getAttribute('data-match-left') + ':' + select.value : null;
          }).filter(Boolean);
        }
        var checked = Array.from(main.querySelectorAll('input[name="answer-' + card.id + '"]:checked')).map(function inputValue(input) { return input.value; });
        return card.questionType === 'multiple' ? checked : (checked[0] || null);
      }

      function selectionIsComplete(card, selected) {
        if (card.questionType === 'sequence') return Array.isArray(selected) && selected.length === card.items.length;
        if (card.questionType === 'match') return Array.isArray(selected) && selected.length === card.items.length;
        return card.questionType === 'multiple' ? Array.isArray(selected) && selected.length > 0 : Boolean(selected);
      }

      function updateSubmitState(card) {
        var submit = main.querySelector('[data-action="submit-answer"]');
        if (!submit) return;
        var complete = selectionIsComplete(card, readSelection(card));
        submit.disabled = !complete;
        submit.setAttribute('aria-disabled', complete ? 'false' : 'true');
      }

      function submitAnswer(active) {
        var selected = readSelection(active.card);
        if (!selectionIsComplete(active.card, selected)) return;
        var correct = root.ObjCCourse.render.isCorrect(active.card, selected);
        var answer = store.getState().answers[active.card.id];
        if (answer) store.retryAnswer(active.card.id, selected, correct);
        else store.recordAnswer(active.card.id, selected, correct, active.card.topic);
        drafts[active.card.id] = selected;
        retrying[active.card.id] = false;
        activate(active.chapter, active.card, {
          focus: 'feedback',
          announcement: correct ? '回答正确。' : '回答不正确。请阅读反馈后重新作答。',
        });
      }

      function retryAnswer(active) {
        retrying[active.card.id] = true;
        drafts[active.card.id] = [];
        activate(active.chapter, active.card, { focus: false, announcement: '请重新作答。' });
        var firstControl = main.querySelector('input, select, [data-action="move-sequence"]');
        if (firstControl) firstControl.focus({ preventScroll: true });
      }

      function moveSequence(active, target) {
        var item = target.closest('[data-sequence-id]');
        var list = item && item.parentElement;
        if (!item || !list) return;
        var sibling = target.getAttribute('data-direction') === 'up' ? item.previousElementSibling : item.nextElementSibling;
        if (!sibling) return;
        if (target.getAttribute('data-direction') === 'up') list.insertBefore(item, sibling);
        else list.insertBefore(sibling, item);
        var selection = readSelection(active.card);
        var itemId = item.getAttribute('data-sequence-id');
        var focusDirection = target.getAttribute('data-direction') === 'up' ? 'down' : 'up';
        activate(active.chapter, active.card, { focus: false, selection: selection });
        var movedControl = main.querySelector('[data-sequence-id="' + itemId + '"] [data-action="move-sequence"][data-direction="' + focusDirection + '"]');
        if (movedControl) movedControl.focus({ preventScroll: true });
      }

      root.document.addEventListener('click', function onAction(event) {
        var actionTarget = event.target.closest('[data-action]');
        if (!actionTarget) return;
        var action = actionTarget.getAttribute('data-action');
        var active = current();
        if (action === 'open-chapter') openChapter(actionTarget.getAttribute('data-chapter-id'));
        if (action === 'previous-card' || action === 'next-card') {
          if (showingResults && action === 'previous-card') {
            activate(active.chapter, active.card);
            return;
          }
          var target = adjacentCard(course, store.getState(), action === 'previous-card' ? -1 : 1);
          if (target) activate(target.chapter, target.card);
          else if (action === 'next-card') showResults();
        }
        if (action === 'open-results') showResults();
        if (action === 'continue-learning') activate(active.chapter, active.card);
        if (action === 'review-topic') {
          var targetCard = reviewTargets()[actionTarget.getAttribute('data-topic')];
          var targetPosition = positionForCard(course, targetCard);
          if (targetPosition) activate(targetPosition.chapter, targetPosition.card);
        }
        if (action === 'show-hint') {
          revealedHints[active.card.id] = true;
          var hint = main.querySelector('.hint');
          if (hint) hint.hidden = false;
        }
        if (action === 'submit-answer') submitAnswer(active);
        if (action === 'retry-answer') retryAnswer(active);
        if (action === 'move-sequence') moveSequence(active, actionTarget);
        if (action === 'open-reset' && resetDialog) resetDialog.showModal();
        if (action === 'cancel-reset' && resetDialog) resetDialog.close();
        if (action === 'confirm-reset') {
          var resetResult = store.reset();
          storageWarning = resetResult.persistenceCleared
            ? null
            : '当前进度已重置，但无法清除浏览器中保存的旧进度；刷新后旧进度可能恢复。';
          if (resetResult.persistenceCleared) store = root.ObjCCourse.state.createStore({ course: course });
          revealedHints = {};
          drafts = {};
          retrying = {};
          if (resetDialog) resetDialog.close();
          var fresh = normalizedPosition(course, store.getState().position);
          activate(fresh.chapter, fresh.card);
          liveRegion.textContent = storageWarning || '学习进度已重置。';
        }
      });

      root.document.addEventListener('change', function onChange(event) {
        if (event.target.matches('[data-action="open-chapter"]')) openChapter(event.target.value);
        var active = current();
        if (active.card.kind === 'question' && event.target.closest('.question-card')) updateSubmitState(active.card);
      });

      root.addEventListener('hashchange', function onHashChange() {
        if (root.location.hash === '#report' && store.getProgress().answered > 0) {
          showResults({ updateHash: false });
          return;
        }
        var requested = positionForCard(course, cardIdFromHash(root.location));
        if (requested) activate(requested.chapter, requested.card, { updateHash: false });
      });

      var requested = positionForCard(course, cardIdFromHash(root.location));
      var restored = requested || normalizedPosition(course, store.getState().position);
      if (root.location.hash === '#report' && store.getProgress().answered > 0) showResults({ updateHash: false });
      else activate(restored.chapter, restored.card);
      return store;
    },
  };

  if (root.document) {
    root.document.addEventListener('DOMContentLoaded', function onReady() {
      root.ObjCCourse.app.start();
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);

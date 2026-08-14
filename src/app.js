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

      function activate(chapter, card, options) {
        options = options || {};
        store.setPosition(chapter.id, card.id);
        store.markViewed(card.id);
        var state = store.getState();
        nav.innerHTML = root.ObjCCourse.render.renderNavigation(course, state);
        main.innerHTML = root.ObjCCourse.render.renderCard(card, state.answers[card.id]);
        progress.innerHTML = root.ObjCCourse.render.renderProgress(store.getProgress());
        var controls = root.document.getElementById('card-controls');
        var previous = adjacentCard(course, state, -1);
        var next = adjacentCard(course, state, 1);
        if (controls) {
          controls.querySelector('[data-action="previous-card"]').disabled = !previous;
          controls.querySelector('[data-action="next-card"]').disabled = !next;
        }
        var hint = main.querySelector('.hint');
        if (hint && revealedHints[card.id]) hint.hidden = false;
        liveRegion.textContent = '已打开第 ' + chapter.number + ' 章：' + (card.title || '练习') + '。';
        if (options.focus !== false) main.querySelector('#card-title').focus({ preventScroll: true });
      }

      function current() {
        return normalizedPosition(course, store.getState().position);
      }

      function openChapter(chapterId) {
        var chapter = findChapter(course, chapterId);
        activate(chapter, chapter.cards[0]);
      }

      root.document.addEventListener('click', function onAction(event) {
        var actionTarget = event.target.closest('[data-action]');
        if (!actionTarget) return;
        var action = actionTarget.getAttribute('data-action');
        var active = current();
        if (action === 'open-chapter') openChapter(actionTarget.getAttribute('data-chapter-id'));
        if (action === 'previous-card' || action === 'next-card') {
          var target = adjacentCard(course, store.getState(), action === 'previous-card' ? -1 : 1);
          if (target) activate(target.chapter, target.card);
        }
        if (action === 'show-hint') {
          revealedHints[active.card.id] = true;
          var hint = main.querySelector('.hint');
          if (hint) hint.hidden = false;
        }
        if (action === 'open-reset' && resetDialog) resetDialog.showModal();
        if (action === 'cancel-reset' && resetDialog) resetDialog.close();
        if (action === 'confirm-reset') {
          store.reset();
          if (resetDialog) resetDialog.close();
          var fresh = normalizedPosition(course, store.getState().position);
          activate(fresh.chapter, fresh.card);
          liveRegion.textContent = '学习进度已重置。';
        }
      });

      root.document.addEventListener('change', function onChange(event) {
        if (event.target.matches('[data-action="open-chapter"]')) openChapter(event.target.value);
      });

      var restored = normalizedPosition(course, store.getState().position);
      activate(restored.chapter, restored.card);
      return store;
    },
  };

  if (root.document) {
    root.document.addEventListener('DOMContentLoaded', function onReady() {
      root.ObjCCourse.app.start();
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);

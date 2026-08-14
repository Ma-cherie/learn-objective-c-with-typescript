(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};

  var VERSION = 1;
  var DEFAULT_STORAGE_KEY = 'objccourse-state';

  function clone(value) {
    if (value === undefined) return undefined;
    if (typeof structuredClone === 'function') {
      try {
        return structuredClone(value);
      } catch (error) {
        // Fall through to the JSON clone for plain persisted state.
      }
    }
    return JSON.parse(JSON.stringify(value));
  }

  function uniqueStrings(values) {
    if (!Array.isArray(values)) return [];
    return values.filter(function onlyStrings(value, index, list) {
      return typeof value === 'string' && list.indexOf(value) === index;
    });
  }

  function cloneSelection(selected) {
    return Array.isArray(selected) ? selected.slice() : selected;
  }

  function courseParts(course) {
    var chapters = course && Array.isArray(course.chapters) ? course.chapters : [];
    var cards = [];
    var questionIds = [];
    var questionTopics = {};
    var topics = [];

    chapters.forEach(function inspectChapter(chapter) {
      if (!chapter || typeof chapter !== 'object') return;
      if (Array.isArray(chapter.topics)) {
        chapter.topics.forEach(function addTopic(topic) {
          if (typeof topic === 'string' && topics.indexOf(topic) === -1) topics.push(topic);
        });
      }
      if (!Array.isArray(chapter.cards)) return;
      chapter.cards.forEach(function inspectCard(card) {
        if (!card || typeof card !== 'object') return;
        if (typeof card.id === 'string') cards.push(card.id);
        if (card.kind !== 'question' || typeof card.id !== 'string') return;
        questionIds.push(card.id);
        if (typeof card.topic === 'string') {
          questionTopics[card.id] = card.topic;
          if (topics.indexOf(card.topic) === -1) topics.push(card.topic);
        }
      });
    });

    return {
      chapters: chapters,
      cards: uniqueStrings(cards),
      questionIds: uniqueStrings(questionIds),
      questionTopics: questionTopics,
      topics: topics,
    };
  }

  function initialState(parts, storageAvailable) {
    return {
      version: VERSION,
      position: {
        chapterId: parts.chapters[0] && typeof parts.chapters[0].id === 'string' ? parts.chapters[0].id : null,
        cardId: null,
      },
      viewed: [],
      answers: {},
      completedChapters: [],
      startedAt: new Date().toISOString(),
      storageAvailable: storageAvailable,
    };
  }

  function hydrate(saved, fallback, storageAvailable) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || saved.version !== VERSION) return fallback;
    return {
      version: VERSION,
      position: saved.position && typeof saved.position === 'object' && !Array.isArray(saved.position)
        ? { chapterId: saved.position.chapterId || null, cardId: saved.position.cardId || null }
        : fallback.position,
      viewed: uniqueStrings(saved.viewed),
      answers: saved.answers && typeof saved.answers === 'object' && !Array.isArray(saved.answers)
        ? saved.answers
        : {},
      completedChapters: uniqueStrings(saved.completedChapters),
      startedAt: typeof saved.startedAt === 'string' ? saved.startedAt : fallback.startedAt,
      storageAvailable: storageAvailable,
    };
  }

  function createStore(options) {
    options = options || {};
    var course = options.course || root.ObjCCourse.course || { chapters: [] };
    var parts = courseParts(course);
    var storage = Object.prototype.hasOwnProperty.call(options, 'storage')
      ? options.storage
      : (function getDefaultStorage() {
        try {
          return root.localStorage;
        } catch (error) {
          return null;
        }
      })();
    var storageKey = options.storageKey || DEFAULT_STORAGE_KEY;
    var storageAvailable = storage !== null && storage !== undefined;
    var state = initialState(parts, storageAvailable);

    if (storage) {
      try {
        var raw = storage.getItem(storageKey);
        if (raw !== null && raw !== undefined) {
          try {
            var parsed = JSON.parse(raw);
            state = hydrate(parsed, state, storageAvailable);
          } catch (error) {
            // Invalid persisted JSON starts a fresh in-memory session.
          }
        }
      } catch (error) {
        storageAvailable = false;
        state = initialState(parts, storageAvailable);
      }
    }

    function persist() {
      if (!storage || !storageAvailable) return;
      try {
        storage.setItem(storageKey, JSON.stringify(state));
      } catch (error) {
        storageAvailable = false;
        state = Object.assign({}, state, { storageAvailable: false });
      }
    }

    function replace(nextState) {
      state = Object.assign({}, nextState, { storageAvailable: storageAvailable });
      persist();
    }

    function getQuestionTopic(questionId) {
      return parts.questionTopics[questionId] || null;
    }

    function makeAnswer(questionId, selected, correct, topic) {
      var normalized = cloneSelection(selected);
      return {
        selected: clone(normalized),
        firstCorrect: Boolean(correct),
        currentSelected: clone(normalized),
        currentCorrect: Boolean(correct),
        attempts: 1,
        topic: topic || getQuestionTopic(questionId),
      };
    }

    function updateExistingAnswer(questionId, selected, correct, topic) {
      var previous = state.answers[questionId];
      if (!previous) return makeAnswer(questionId, selected, correct, topic);
      return Object.assign({}, previous, {
        currentSelected: clone(cloneSelection(selected)),
        currentCorrect: Boolean(correct),
        attempts: (Number(previous.attempts) || 1) + 1,
        topic: previous.topic || topic || getQuestionTopic(questionId),
      });
    }

    return {
      getState: function getState() {
        return clone(state);
      },

      setPosition: function setPosition(chapterId, cardId) {
        replace(Object.assign({}, state, {
          position: { chapterId: chapterId || null, cardId: cardId || null },
        }));
      },

      markViewed: function markViewed(cardId) {
        if (typeof cardId !== 'string' || state.viewed.indexOf(cardId) !== -1) return;
        replace(Object.assign({}, state, { viewed: state.viewed.concat(cardId) }));
      },

      recordAnswer: function recordAnswer(questionId, selected, correct, topic) {
        var answers = Object.assign({}, state.answers);
        answers[questionId] = updateExistingAnswer(questionId, selected, correct, topic);
        replace(Object.assign({}, state, { answers: answers }));
      },

      retryAnswer: function retryAnswer(questionId, selected, correct) {
        var answers = Object.assign({}, state.answers);
        answers[questionId] = updateExistingAnswer(questionId, selected, correct);
        replace(Object.assign({}, state, { answers: answers }));
      },

      reset: function reset() {
        storageAvailable = Boolean(storage);
        state = initialState(parts, storageAvailable);
        if (!storage) return { persistenceCleared: true, storageAvailable: false };
        try {
          storage.removeItem(storageKey);
          return { persistenceCleared: true, storageAvailable: true };
        } catch (removeError) {
          try {
            storage.setItem(storageKey, JSON.stringify(state));
            return { persistenceCleared: true, storageAvailable: true };
          } catch (overwriteError) {
            storageAvailable = false;
            state = Object.assign({}, state, { storageAvailable: false });
            return { persistenceCleared: false, storageAvailable: false };
          }
        }
      },

      getProgress: function getProgress() {
        var viewed = parts.cards.filter(function isViewed(cardId) {
          return state.viewed.indexOf(cardId) !== -1;
        }).length;
        var answeredIds = parts.questionIds.filter(function isAnswered(questionId) {
          return Object.prototype.hasOwnProperty.call(state.answers, questionId);
        });
        var firstAttemptCorrect = answeredIds.filter(function wasCorrect(questionId) {
          return state.answers[questionId] && state.answers[questionId].firstCorrect === true;
        }).length;
        return {
          viewed: viewed,
          totalCards: parts.cards.length,
          percent: parts.cards.length === 0 ? 0 : Math.round((viewed / parts.cards.length) * 100),
          answered: answeredIds.length,
          totalQuestions: parts.questionIds.length,
          firstAttemptCorrect: firstAttemptCorrect,
        };
      },

      getMastery: function getMastery() {
        return parts.topics.map(function topicResult(topic) {
          var topicAnswers = parts.questionIds
            .map(function answerForQuestion(questionId) { return state.answers[questionId]; })
            .filter(function isTopicAnswer(answer) { return answer && answer.topic === topic; });
          var correct = topicAnswers.filter(function firstAttemptWasCorrect(answer) {
            return answer.firstCorrect === true;
          }).length;
          return {
            topic: topic,
            answered: topicAnswers.length,
            correct: correct,
            status: topicAnswers.length > 0 && correct / topicAnswers.length >= 0.75 ? 'mastered' : 'review',
          };
        });
      },
    };
  }

  root.ObjCCourse.createInitialState = function createInitialState() {
    return { activeLessonId: null, completedLessonIds: [] };
  };
  root.ObjCCourse.state = { createStore: createStore };
})(typeof globalThis !== 'undefined' ? globalThis : window);

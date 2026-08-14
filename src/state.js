(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};
  root.ObjCCourse.createInitialState = function createInitialState() {
    return { activeLessonId: null, completedLessonIds: [] };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);

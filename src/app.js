(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};

  root.ObjCCourse.app = {
    start: function start() {
      return root.ObjCCourse.createInitialState();
    }
  };

  if (root.document) {
    root.document.addEventListener('DOMContentLoaded', function onReady() {
      root.ObjCCourse.app.start();
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);

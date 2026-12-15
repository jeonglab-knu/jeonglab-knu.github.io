/*
  marks the menu link for the page you are on, so it can be highlighted.
*/

(function () {
  "use strict";

  function mark() {
    var here = window.location.pathname.replace(/index\.html$/, "");
    var links = document.querySelectorAll("header nav a");
    for (var i = 0; i < links.length; i++) {
      var path = new URL(links[i].href, window.location.href).pathname;
      if (path !== "/" && here.indexOf(path) === 0)
        links[i].setAttribute("aria-current", "page");
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mark);
  else mark();
})();

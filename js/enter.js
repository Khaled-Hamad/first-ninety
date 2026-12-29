// People who already use the app on this device go straight to it. "?home" shows this page anyway.
(function () {
  var screens = /^#(m360|plan|people|person|promises|prepare|agendas|meeting|say|account|sync|today|settings|more)(\/|$)/;
  try {
    if (location.search.indexOf("home") > 0) return;
    if (screens.test(location.hash) || localStorage.getItem("first-ninety.vault")) location.replace("app.html" + location.hash);
  } catch (e) { /* storage blocked: stay here */ }
})();

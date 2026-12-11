(function () {
  var reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var continueLink = document.querySelector(".login-transition-link");
  var redirectTimer = window.setTimeout(
    function () {
      window.location.replace("index.html#login");
    },
    reducedMotion ? 650 : 1800,
  );

  continueLink.addEventListener("click", function () {
    window.clearTimeout(redirectTimer);
  });
})();

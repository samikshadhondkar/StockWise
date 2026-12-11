(function () {
  var cursor = document.getElementById("ghost-cursor");
  var finePointer = window.matchMedia("(pointer: fine)");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!cursor || !finePointer.matches || reducedMotion.matches) return;

  var currentX = 0;
  var currentY = 0;
  var targetX = 0;
  var targetY = 0;
  var frame = 0;
  var hasPosition = false;

  function moveCursor() {
    frame = 0;
    currentX += (targetX - currentX) * 0.28;
    currentY += (targetY - currentY) * 0.28;
    cursor.style.transform =
      "translate3d(" + currentX.toFixed(2) + "px," + currentY.toFixed(2) + "px,0)";

    if (Math.abs(targetX - currentX) > 0.15 || Math.abs(targetY - currentY) > 0.15) {
      frame = window.requestAnimationFrame(moveCursor);
    }
  }

  function scheduleMove() {
    if (!frame) frame = window.requestAnimationFrame(moveCursor);
  }

  document.addEventListener(
    "pointermove",
    function (event) {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;

      if (!hasPosition) {
        currentX = targetX;
        currentY = targetY;
        hasPosition = true;
      }

      cursor.classList.add("is-visible");
      var interactive = event.target.closest(
        "a,button,input,select,textarea,[role='button']",
      );
      cursor.classList.toggle("is-interactive", Boolean(interactive));
      cursor.style.setProperty("--cursor-x", targetX + "px");
      cursor.style.setProperty("--cursor-y", targetY + "px");
      scheduleMove();
    },
    { passive: true },
  );

  document.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "touch") cursor.classList.add("is-pressed");
  });
  window.addEventListener("pointerup", function () {
    cursor.classList.remove("is-pressed");
  });
  document.addEventListener("pointerout", function (event) {
    if (!event.relatedTarget) cursor.classList.remove("is-visible");
  });
  window.addEventListener("blur", function () {
    cursor.classList.remove("is-visible", "is-pressed");
  });

  function disableForMotionPreference(event) {
    if (event.matches) cursor.classList.remove("is-visible", "is-pressed");
  }
  if (reducedMotion.addEventListener) {
    reducedMotion.addEventListener("change", disableForMotionPreference);
  } else if (reducedMotion.addListener) {
    reducedMotion.addListener(disableForMotionPreference);
  }
})();

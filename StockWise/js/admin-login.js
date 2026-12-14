(function () {
  document.documentElement.dataset.theme = "dark";
  var landing = document.getElementById("landing-page");
  var loginPage = document.getElementById("login-page");
  var splash = document.getElementById("brand-splash");
  var skipSplash = document.getElementById("skip-splash");
  var splashTimer;

  function splitHeroHeading() {
    var heading = landing.querySelector(".hero-copy h1");
    if (
      !heading ||
      heading.dataset.splitReady === "true" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    heading.setAttribute(
      "aria-label",
      heading.innerText.replace(/\s+/g, " ").trim(),
    );
    var walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    var characterIndex = 0;
    textNodes.forEach(function (textNode) {
      var fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }

        var word = document.createElement("span");
        word.className = "hero-split-word";
        word.setAttribute("aria-hidden", "true");
        Array.from(part).forEach(function (character) {
          var letter = document.createElement("span");
          letter.className = "hero-split-char";
          letter.style.setProperty("--split-index", String(characterIndex));
          letter.textContent = character;
          word.appendChild(letter);
          characterIndex += 1;
        });
        fragment.appendChild(word);
      });
      textNode.parentNode.replaceChild(fragment, textNode);
    });

    heading.dataset.splitReady = "true";
  }

  function dismissBrandSplash() {
    if (!document.documentElement.classList.contains("show-brand-splash")) {
      return;
    }

    window.clearTimeout(splashTimer);
    landing.removeAttribute("inert");
    landing.removeAttribute("aria-hidden");
    document.documentElement.classList.remove("show-brand-splash");
    splash.classList.add("is-leaving");
    window.setTimeout(function () {
      splash.classList.remove("is-leaving");
      splitHeroHeading();
    }, 520);
  }

  if (document.documentElement.classList.contains("show-brand-splash")) {
    landing.setAttribute("inert", "");
    landing.setAttribute("aria-hidden", "true");
    skipSplash.addEventListener("click", dismissBrandSplash);
    splashTimer = window.setTimeout(dismissBrandSplash, 4800);
    var motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    var dismissForReducedMotion = function (event) {
      if (event.matches) dismissBrandSplash();
    };
    if (motionPreference.addEventListener) {
      motionPreference.addEventListener("change", dismissForReducedMotion);
    } else if (motionPreference.addListener) {
      motionPreference.addListener(dismissForReducedMotion);
    }
  }

  var scrollProgress = document.querySelector(".scroll-progress");
  var progressFrame = 0;

  function updateScrollProgress() {
    if (!scrollProgress || progressFrame) return;

    progressFrame = window.requestAnimationFrame(function () {
      progressFrame = 0;
      var scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      var progress =
        scrollableHeight > 0
          ? Math.min(window.scrollY / scrollableHeight, 1)
          : 0;
      scrollProgress.style.setProperty("--scroll-progress", String(progress));
    });
  }

  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress);
  updateScrollProgress();

  var motionObserver;
  function setupLandingMotion() {
    if (
      landing.hidden ||
      motionObserver ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    var targets = landing.querySelectorAll(
      ".trust-strip, .section-intro, .feature-card, .workflow-copy, .workflow-steps article, .faq-item, .about-section, .supplier-section, .landing-footer",
    );
    motionObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -30px 0px" },
    );

    targets.forEach(function (target) {
      target.classList.add("scroll-reveal");
      motionObserver.observe(target);
    });
  }

  function syncEntryRoute() {
    var showLogin = window.location.hash === "#login";
    var changed = loginPage.hidden !== !showLogin;
    landing.hidden = showLogin;
    loginPage.hidden = !showLogin;
    document.body.classList.toggle("admin-login-page", showLogin);
    document.body.classList.toggle("site-entry", !showLogin);
    document.title = showLogin
      ? "Admin sign in · StockWise"
      : "StockWise | Inventory, in control";
    if (changed) window.scrollTo(0, 0);
    if (!showLogin) {
      setupLandingMotion();
      if (!document.documentElement.classList.contains("show-brand-splash")) {
        splitHeroHeading();
      }
    }
  }
  window.addEventListener("hashchange", syncEntryRoute);
  syncEntryRoute();

  var form = document.getElementById("admin-login-form");
  var usernameInput = document.getElementById("admin-username");
  var password = document.getElementById("admin-password");
  var toggle = document.getElementById("password-toggle");
  var status = document.getElementById("admin-status");
  var submitButton = form.querySelector('button[type="submit"]');

  toggle.addEventListener("click", function () {
    var showing = password.type === "password";
    password.type = showing ? "text" : "password";
    toggle.textContent = showing ? "Hide" : "Show";
    toggle.setAttribute(
      "aria-label",
      showing ? "Hide password" : "Show password",
    );
    toggle.setAttribute("aria-pressed", String(showing));
  });

  var API_BASE = "https://stockwise-sigma-six.vercel.app";
  var submitLabel = submitButton.innerHTML;

  function resetSubmit() {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.innerHTML = submitLabel;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var username = usernameInput.value.trim();
    var passwordValue = password.value;
    if (!username || !passwordValue) {
      status.textContent = "Enter your username and password.";
      (username ? password : usernameInput).focus();
      return;
    }

    status.textContent = "Signing in…";
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Signing in…";

    fetch(API_BASE + "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username, password: passwordValue }),
    })
      .then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch (parseError) {}
          if (res.ok) return data;
          throw new Error(
            (data && data.error) || "Request failed (" + res.status + ")",
          );
        });
      })
      .then(function (result) {
        try {
          sessionStorage.setItem("stockwise.token", result.token);
          sessionStorage.setItem(
            "stockwise.user-name",
            result.user.fullName || result.user.username,
          );
          if (result.user.email) {
            sessionStorage.setItem("stockwise.user-email", result.user.email);
          }
        } catch (error) {
          console.error("Could not save the session.", error);
          resetSubmit();
          status.textContent =
            "Your session could not be saved. Please enable browser session storage and try again.";
          return;
        }

        status.textContent = "Opening your inventory…";
        submitButton.textContent = "Opening dashboard…";
        window.location.assign("logging-in.html");
      })
      .catch(function (error) {
        resetSubmit();
        password.value = "";
        password.focus();
        status.textContent =
          error instanceof TypeError
            ? "Could not reach the server. Please try again."
            : error.message;
      });
  });
})();
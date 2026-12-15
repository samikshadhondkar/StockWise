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

  var API_BASE = window.STOCKWISE_DATA_API_BASE || "";
  var AUTH_API_BASE = String(window.STOCKWISE_AUTH_API_BASE || "").replace(/\/$/, "");
  var submitLabel = submitButton.innerHTML;
  var googleButton = document.getElementById("google-login-button");
  var googleStatus = document.getElementById("google-login-status");
  var googleLibraryScript = document.querySelector(
    'script[src*="accounts.google.com/gsi/client"]',
  );
  var googleLibraryLoadFailed = false;

  if (googleLibraryScript) {
    googleLibraryScript.addEventListener("error", function () {
      googleLibraryLoadFailed = true;
    });
  }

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

  function csrfToken() {
    var found = document.cookie.match(/(?:^|; )csrftoken=([^;]*)/);
    return found ? decodeURIComponent(found[1]) : "";
  }

  function setGoogleStatus(message) {
    if (googleStatus) {
      googleStatus.textContent = message || "";
    } else if (message) {
      console.error("Google sign-in:", message);
    }
  }

  function saveGoogleSession(result) {
    try {
      sessionStorage.setItem("stockwise.token", result.access);
      sessionStorage.setItem(
        "stockwise.user-name",
        result.user.full_name || result.user.username,
      );
      if (result.user.email) sessionStorage.setItem("stockwise.user-email", result.user.email);
    } catch (error) {
      throw new Error("Your session could not be saved. Enable browser session storage and try again.");
    }
  }

  function onGoogleCredential(credentialResponse) {
    if (!credentialResponse || !credentialResponse.credential) {
      setGoogleStatus("Google sign-in was cancelled. Please try again.");
      return;
    }
    setGoogleStatus("Verifying your Google account…");
    fetch(AUTH_API_BASE + "/api/auth/google/", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken() },
      body: JSON.stringify({ id_token: credentialResponse.credential }),
    })
      .then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          try { data = text ? JSON.parse(text) : null; } catch (ignore) {}
          if (res.ok) return data;
          throw new Error((data && (data.detail || data.error)) || "Google sign-in failed (" + res.status + ").");
        });
      })
      .then(function (result) {
        saveGoogleSession(result);
        setGoogleStatus("Opening your inventory…");
        window.location.assign("logging-in.html");
      })
      .catch(function (error) {
        setGoogleStatus(error instanceof TypeError ? "Could not reach the authentication server." : error.message);
      });
  }

  function waitForGoogleLibrary(tries) {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
    if (!googleLibraryScript) {
      return Promise.reject(new Error("The Google sign-in script tag is missing from this page."));
    }
    if (googleLibraryLoadFailed || tries <= 0) {
      return Promise.reject(new Error(
        "The Google Sign-In library did not load. Check your connection or browser blockers for accounts.google.com.",
      ));
    }
    return new Promise(function (resolve) { window.setTimeout(resolve, 150); })
      .then(function () { return waitForGoogleLibrary(tries - 1); });
  }

  function initialiseGoogleLogin() {
    if (!googleButton) {
      setGoogleStatus("Google sign-in is unavailable because its button container is missing.");
      return;
    }
    if (!AUTH_API_BASE) {
      setGoogleStatus("Google sign-in is unavailable until the Django API URL is configured.");
      return;
    }
    fetch(AUTH_API_BASE + "/api/auth/google/config/", { credentials: "include" })
      .then(function (res) {
        if (!res.ok) throw new Error("Google sign-in has not been configured on the server.");
        return res.json();
      })
      .then(function (config) {
        if (!config || typeof config.client_id !== "string" || !config.client_id.trim()) {
          throw new Error("The authentication server did not return a Google Client ID.");
        }
        return waitForGoogleLibrary(40).then(function () {
          window.google.accounts.id.initialize({
            client_id: config.client_id.trim(),
            callback: onGoogleCredential,
            auto_select: false,
            cancel_on_tap_outside: true,
            context: "signin",
          });
          googleButton.replaceChildren();
          window.google.accounts.id.renderButton(googleButton, {
            type: "standard", theme: "outline", size: "large", text: "signin_with",
            shape: "rectangular", width: 320,
          });
          window.google.accounts.id.prompt(function (notification) {
            if (notification.isDismissedMoment && notification.isDismissedMoment() &&
                notification.getDismissedReason && notification.getDismissedReason() !== "credential_returned") {
              setGoogleStatus("Google sign-in was cancelled. You can select the button to try again.");
            }
          });
        });
      })
      .catch(function (error) {
        setGoogleStatus(
          error instanceof TypeError
            ? "Could not reach the authentication server. Check that Django is running and this page is allowed by CORS."
            : error.message,
        );
      });
  }

  initialiseGoogleLogin();
})();

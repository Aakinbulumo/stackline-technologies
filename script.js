/* ==========================================================================
   Stackline Technologies — script.js
   Progressive enhancement only: everything on the page works without JS,
   and this file adds the modal flow, mobile menu, scroll reveals and
   scroll-spy. No dependencies, no modules, no network calls.
   ========================================================================== */
(function () {
  "use strict";

  var CONTACT_EMAIL = "stacklinetechnologies.ga@gmail.com";
  var root = document.documentElement;

  /* Tell CSS that JS is available (reveal animations only apply with .js) */
  root.classList.add("js");

  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  /* ------------------------------------------------------------------
     Current year in the footer
     ------------------------------------------------------------------ */
  var yearEl = $("#year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------
     Sticky header state
     ------------------------------------------------------------------ */
  var header = $(".site-header");
  var onScrollHeader = function () {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  /* ------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------ */
  var menuToggle = $("#menu-toggle");
  var mobileMenu = $("#mobile-menu");

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.classList.toggle("is-open", open);
  }

  function isMenuOpen() {
    return !!(menuToggle && menuToggle.getAttribute("aria-expanded") === "true");
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", function () {
      setMenu(!isMenuOpen());
    });

    /* Close the menu after choosing a destination */
    $$("a", mobileMenu).forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });

    /* Click outside the header closes the menu */
    document.addEventListener("click", function (event) {
      if (!isMenuOpen()) return;
      if (header && header.contains(event.target)) return;
      setMenu(false);
    });

    /* Esc closes the menu and returns focus to the toggle */
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isMenuOpen()) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    /* Leaving the mobile breakpoint resets the menu */
    var mq = window.matchMedia ? window.matchMedia("(min-width: 961px)") : null;
    var handleBreakpoint = function (event) {
      if (event.matches) setMenu(false);
    };
    if (mq) {
      if (mq.addEventListener) mq.addEventListener("change", handleBreakpoint);
      else if (mq.addListener) mq.addListener(handleBreakpoint);
    }
  }

  /* ------------------------------------------------------------------
     Request modal
     ------------------------------------------------------------------ */
  var modal = $("#request-modal");
  var dialog = modal ? $(".modal", modal) : null;
  var site = $("#site");
  var form = $("#request-form");
  var formView = modal ? $('.modal-view[data-view="form"]', modal) : null;
  var successView = modal ? $('.modal-view[data-view="success"]', modal) : null;
  var modalTitle = $("#modal-title");
  var modalDesc = $("#modal-desc");
  var modalContext = $("#modal-context");
  var successTitle = $("#success-title");
  var successName = successTitle ? $("[data-success-name]", successTitle) : null;
  var successLead = $("#success-lead");
  var successSummary = $("#success-summary");
  var mailtoLink = $("#mailto-link");
  var copyBtn = $("#copy-details");
  var copyLabel = $("#copy-label");
  var copyStatus = $("#copy-status");
  var editBtn = $("#edit-request");

  var FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  var INTENTS = {
    sample: {
      title: "Request a free sample",
      desc: "Tell us a little about your business and we\u2019ll reply within one business day with a free sample concept \u2014 no pressure, no jargon."
    },
    quote: {
      title: "Get a fixed-scope quote",
      desc: "Share a little about your business and what you\u2019re trying to fix. We\u2019ll reply within one business day with a clear scope and a set price."
    },
    call: {
      title: "Book a 30-minute call",
      desc: "Leave your details and we\u2019ll reply within one business day with a few times that work. The call is free, and you\u2019ll leave with at least one idea you can use."
    }
  };

  var SERVICE_LABELS = {
    video: "AI promo video & creative",
    it: "IT systems & automation",
    both: "Both \u2014 creative + automation",
    unsure: "Not sure yet \u2014 help me choose"
  };

  var state = {
    intent: "sample",
    service: "",
    plan: "",
    lastFocused: null,
    submitted: false
  };

  function showFormView() {
    if (!formView || !successView) return;
    formView.hidden = false;
    successView.hidden = true;
    if (modalContext) {
      if (state.plan) {
        modalContext.textContent = "Selected plan: " + state.plan;
        modalContext.hidden = false;
      } else {
        modalContext.hidden = true;
        modalContext.textContent = "";
      }
    }
  }

  function showSuccessView() {
    if (!formView || !successView) return;
    formView.hidden = true;
    successView.hidden = false;
  }

  function resetCopyFeedback() {
    if (copyLabel) copyLabel.textContent = "Copy details instead";
    if (copyStatus) copyStatus.textContent = "";
  }

  function resetForm() {
    if (form) form.reset();
    clearAllErrors();
    state.plan = "";
    state.service = "";
    state.submitted = false;
    resetCopyFeedback();
    if (successSummary) successSummary.innerHTML = "";
    if (modalContext) {
      modalContext.hidden = true;
      modalContext.textContent = "";
    }
  }

  function getFocusable() {
    if (!dialog) return [];
    return $$(FOCUSABLE, dialog).filter(function (el) {
      if (el.hasAttribute("hidden")) return false;
      if (el.closest("[hidden]")) return false;
      return el.getClientRects().length > 0;
    });
  }

  function focusFirstField() {
    var first = $("#rf-name");
    if (first && formView && !formView.hidden) {
      first.focus({ preventScroll: true });
    } else if (successTitle && successView && !successView.hidden) {
      successTitle.focus({ preventScroll: true });
    }
  }

  function openModal(trigger) {
    if (!modal) return;
    /* Defensive: if the success screen was somehow left open, start fresh */
    if (successView && !successView.hidden) resetForm();

    state.lastFocused = trigger || document.activeElement;
    state.submitted = false;

    /* Personalise the dialog for the intent that opened it */
    var intent = (trigger && trigger.getAttribute("data-intent")) || "sample";
    state.intent = INTENTS[intent] ? intent : "sample";
    var copy = INTENTS[state.intent];
    if (modalTitle) modalTitle.textContent = copy.title;
    if (modalDesc) modalDesc.textContent = copy.desc;

    /* Preselect service / plan when the click came from a pricing card or service */
    var service = trigger && trigger.getAttribute("data-service");
    var plan = trigger && trigger.getAttribute("data-plan");
    var serviceField = $("#rf-service");
    if (service && SERVICE_LABELS[service] && serviceField) {
      serviceField.value = service;
      clearError(serviceField);
      state.service = service;
    }
    state.plan = plan || "";

    showFormView();
    modal.hidden = false;
    document.body.classList.add("modal-open");
    if (site) {
      site.setAttribute("inert", "");
      site.setAttribute("aria-hidden", "true");
    }
    if (header) header.classList.remove("is-scrolled");

    /* Wait for the frame so the dialog is painted before moving focus */
    window.requestAnimationFrame(function () {
      focusFirstField();
    });
  }

  function closeModal(options) {
    if (!modal || modal.hidden) return;
    var opts = options || {};
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (site) {
      site.removeAttribute("inert");
      site.removeAttribute("aria-hidden");
    }
    if (state.submitted) {
      resetForm();
      if (formView) formView.hidden = false;
      if (successView) successView.hidden = true;
    }
    onScrollHeader();

    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus({ preventScroll: true });
    }
    state.lastFocused = null;
  }

  if (modal) {
    /* Open buttons anywhere on the page */
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest ? event.target.closest("[data-open-modal]") : null;
      if (!trigger) return;
      event.preventDefault();
      setMenu(false);
      openModal(trigger);
    });

    /* Close buttons inside the dialog (X icon, Done, etc.) */
    $$("[data-modal-close]", modal).forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeModal();
      });
    });

    /* Click on the dimmed backdrop closes the dialog */
    modal.addEventListener("mousedown", function (event) {
      if (event.target === modal) closeModal();
    });

    /* Esc closes + Tab is trapped inside the dialog */
    document.addEventListener("keydown", function (event) {
      if (modal.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key === "Tab") {
        var focusable = getFocusable();
        if (!focusable.length) {
          event.preventDefault();
          if (dialog) dialog.focus();
          return;
        }
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        var active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialog.contains(active) || active === dialog) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          event.preventDefault();
          first.focus();
        } else if (!dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Form validation
     ------------------------------------------------------------------ */
  var validators = {
    name: function (value) {
      var v = value.trim();
      if (!v) return "Please enter your name.";
      if (v.length < 2) return "Please enter your full name.";
      return "";
    },
    email: function (value) {
      var v = value.trim();
      if (!v) return "Please enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email, like name@yourbusiness.com.";
      return "";
    },
    business: function (value) {
      var v = value.trim();
      if (!v) return "Tell us your business name and type.";
      if (v.length < 2) return "Please add a little more detail about your business.";
      return "";
    },
    service: function (value) {
      if (!value || !SERVICE_LABELS[value]) return "Choose the service you\u2019re interested in.";
      return "";
    }
  };

  function setError(field, message) {
    if (!field) return;
    var errorEl = document.getElementById("err-" + field.name);
    if (message) {
      field.setAttribute("aria-invalid", "true");
      if (errorEl) errorEl.textContent = message;
    } else {
      field.removeAttribute("aria-invalid");
      if (errorEl) errorEl.textContent = "";
    }
  }

  function clearError(field) {
    setError(field, "");
  }

  function clearAllErrors() {
    if (!form) return;
    $$("[aria-invalid]", form).forEach(function (field) {
      field.removeAttribute("aria-invalid");
    });
    $$(".field-error", form).forEach(function (errorEl) {
      errorEl.textContent = "";
    });
  }

  function validateField(field) {
    if (!field || !validators[field.name]) return true;
    var message = validators[field.name](field.value);
    setError(field, message);
    return !message;
  }

  if (form) {
    /* Live re-validation once a field has been touched */
    $$("input, select, textarea", form).forEach(function (field) {
      var eventName = field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(eventName, function () {
        if (field.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
      field.addEventListener("blur", function () {
        if (field.value.trim() !== "" && field.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var fields = ["name", "email", "business", "service"].map(function (name) {
        return form.elements[name];
      });

      var firstInvalid = null;
      fields.forEach(function (field) {
        var valid = validateField(field);
        if (!valid && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      /* Collect the request */
      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        business: form.elements.business.value.trim(),
        service: form.elements.service.value,
        plan: state.plan,
        message: form.elements.message.value.trim()
      };

      state.submitted = true;
      state.service = data.service;

      /* Build confirmation summary */
      var rows = [
        ["Name", data.name],
        ["Email", data.email],
        ["Business", data.business],
        ["Service", SERVICE_LABELS[data.service] || data.service]
      ];
      if (data.plan) rows.push(["Plan", data.plan]);
      if (data.message) rows.push(["Message", data.message]);

      if (successSummary) {
        successSummary.innerHTML = "";
        rows.forEach(function (row) {
          var wrap = document.createElement("div");
          var dt = document.createElement("dt");
          var dd = document.createElement("dd");
          dt.textContent = row[0];
          dd.textContent = row[1];
          if (row[0] === "Message") dd.className = "summary-message";
          wrap.appendChild(dt);
          wrap.appendChild(dd);
          successSummary.appendChild(wrap);
        });
      }

      /* Personalise the confirmation headline */
      if (successName) {
        var firstName = data.name.split(/\s+/)[0];
        successName.textContent = firstName ? ", " + firstName : "";
      }

      if (successLead) {
        if (state.intent === "call") {
          successLead.textContent =
            "Your request is packed and ready. Open the pre-filled email draft and hit send \u2014 we\u2019ll reply within one business day with a few times that work for a 30-minute call.";
        } else if (state.intent === "quote") {
          successLead.textContent =
            "Your request is packed and ready. Open the pre-filled email draft and hit send \u2014 we\u2019ll reply within one business day with a clear scope and a fixed price.";
        } else {
          successLead.textContent =
            "Your request is packed and ready. Open the pre-filled email draft and hit send \u2014 we\u2019ll reply within one business day with your free sample concept.";
        }
      }

      /* Pre-filled mailto fallback */
      var subject = "Stackline request \u2014 " + data.business + " (" + (SERVICE_LABELS[data.service] || "Project") + ")";
      var bodyLines = [
        "Hi Stackline team,",
        "",
        "I\u2019d like to talk about " + (data.name ? data.name : "my business") + ".",
        "",
        "Name: " + data.name,
        "Email: " + data.email,
        "Business name & type: " + data.business,
        "Service of interest: " + (SERVICE_LABELS[data.service] || data.service)
      ];
      if (data.plan) bodyLines.push("Plan: " + data.plan);
      bodyLines.push("", "Message:", data.message || "(no message)");
      bodyLines.push("", "Thanks!");

      if (mailtoLink) {
        mailtoLink.href =
          "mailto:" +
          CONTACT_EMAIL +
          "?subject=" +
          encodeURIComponent(subject) +
          "&body=" +
          encodeURIComponent(bodyLines.join("\r\n"));
      }

      resetCopyFeedback();
      showSuccessView();

      window.requestAnimationFrame(function () {
        if (successTitle) successTitle.focus({ preventScroll: true });
        if (dialog) dialog.scrollTop = 0;
      });
    });
  }

  /* ------------------------------------------------------------------
     Success view: copy details / edit request
     ------------------------------------------------------------------ */
  function buildPlainText() {
    if (!successSummary) return "";
    var lines = [];
    $$("div", successSummary).forEach(function (row) {
      var dt = $("dt", row);
      var dd = $("dd", row);
      if (dt && dd) lines.push(dt.textContent + ": " + dd.textContent);
    });
    lines.push("", "Send to: " + CONTACT_EMAIL);
    return lines.join("\n");
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.left = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  var copyTimer = null;
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = buildPlainText();
      copyText(text).then(function (ok) {
        if (copyTimer) window.clearTimeout(copyTimer);
        if (ok) {
          if (copyLabel) copyLabel.textContent = "Details copied";
          if (copyStatus) copyStatus.textContent = "Copied \u2014 paste them into any email to " + CONTACT_EMAIL + ".";
        } else {
          if (copyLabel) copyLabel.textContent = "Copy details instead";
          if (copyStatus) copyStatus.textContent = "Couldn\u2019t copy automatically. Select the details above, or use the email draft button.";
        }
        copyTimer = window.setTimeout(function () {
          if (copyLabel) copyLabel.textContent = "Copy details instead";
        }, 3200);
      });
    });
  }

  if (editBtn) {
    editBtn.addEventListener("click", function () {
      /* state.submitted stays true: closing the dialog from here still clears the sent draft */
      showFormView();
      window.requestAnimationFrame(function () {
        var first = $("#rf-name");
        if (first) first.focus({ preventScroll: true });
        if (dialog) dialog.scrollTop = 0;
      });
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveal (IntersectionObserver, with graceful fallback)
     ------------------------------------------------------------------ */
  var revealEls = $$(".reveal");
  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!revealEls.length) {
    /* nothing to do */
  } else if (!("IntersectionObserver" in window) || reduceMotion) {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });

    /* Safety net: never leave content hidden if the observer misbehaves */
    window.setTimeout(function () {
      revealEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add("is-visible");
        }
      });
    }, 1200);
  }

  /* ------------------------------------------------------------------
     Scroll-spy for the primary + mobile nav
     ------------------------------------------------------------------ */
  var navLinks = $$("[data-nav-link]");
  var spySections = ["services", "work", "pricing", "process", "faq", "contact"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);
  var currentSection = "";

  function updateSpy() {
    if (!spySections.length || !navLinks.length) return;
    var headerH = header ? header.offsetHeight : 0;
    var probe = window.scrollY + headerH + 140;
    var doc = document.documentElement;
    var atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
    var active = "";

    if (atBottom) {
      active = spySections[spySections.length - 1].id;
    } else {
      for (var i = 0; i < spySections.length; i++) {
        var top = spySections[i].getBoundingClientRect().top + window.scrollY;
        if (top <= probe) active = spySections[i].id;
      }
    }

    if (active === currentSection) return;
    currentSection = active;

    navLinks.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href === "#" + active) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  /* ------------------------------------------------------------------
     Scroll listeners (throttled with requestAnimationFrame)
     ------------------------------------------------------------------ */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      onScrollHeader();
      updateSpy();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  /* Initial paint */
  onScrollHeader();
  updateSpy();
})();

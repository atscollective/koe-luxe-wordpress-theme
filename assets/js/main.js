/* KOE LUXE — site behaviour. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cfg = window.KOE_CONFIG || {};

  /* ---------------------------------------------------------- header */
  var header = document.querySelector(".site-header");
  var dock = document.querySelector(".dock");
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-solid", y > 40);
      var hide = y > 480 && y > lastY + 4 && !body.classList.contains("menu-open") && !header.matches(":focus-within");
      if (y < lastY - 4 || y < 480) header.classList.remove("is-hidden");
      else if (hide) header.classList.add("is-hidden");
    }
    if (dock) dock.classList.toggle("is-shown", y > window.innerHeight * 0.55);
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------------- mobile menu */
  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("mmenu");
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".menu-btn__label").textContent = open ? "Close" : "Menu";
    body.classList.toggle("menu-open", open);
    if (open) {
      menu.hidden = false;
      menu.classList.add("is-open");
      var first = menu.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    } else {
      menu.classList.remove("is-open");
      menu.hidden = true;
    }
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && body.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); }
      if (e.key === "Tab" && body.classList.contains("menu-open")) {
        var items = [menuBtn].concat(Array.prototype.slice.call(menu.querySelectorAll("a, button")));
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1023 && body.classList.contains("menu-open")) setMenu(false); });
  }

  /* ---------------------------------------------------------- reveal on scroll */
  var revealables = document.querySelectorAll(".reveal, .reveal-img");
  if ("IntersectionObserver" in window && !reduceMotion) {
    doc.classList.add("reveal-ready");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------------------------------------------------------- video clips: play only while on screen */
  document.querySelectorAll("[data-vid]").forEach(function (box) {
    var v = box.querySelector("video"), btn = box.querySelector(".vid__toggle"), label = btn.querySelector(".sr");
    var userPaused = reduceMotion; // reduced motion: never start on its own
    function sync() {
      var playing = !v.paused;
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      label.textContent = playing ? "Pause video" : "Play video";
    }
    function play() { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () { sync(); }); }
    v.addEventListener("play", sync); v.addEventListener("pause", sync);
    btn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { if (!userPaused) play(); } else if (!v.paused) { v.pause(); }
        });
      }, { threshold: 0.35 }).observe(box);
    }
    sync();
  });

  /* ---------------------------------------------------------- vehicle index stage */
  document.querySelectorAll("[data-vindex]").forEach(function (wrap) {
    var imgs = wrap.querySelectorAll(".vindex__stage img");
    var cap = wrap.querySelector(".vindex__stage figcaption");
    wrap.querySelectorAll(".vrow").forEach(function (row, i) {
      function activate() {
        imgs.forEach(function (im, j) { im.classList.toggle("is-active", i === j); });
        if (cap) cap.textContent = row.getAttribute("data-caption") || "";
      }
      row.addEventListener("mouseenter", activate);
      row.addEventListener("focus", activate);
    });
  });


  /* ---------------------------------------------------------- tabs (service selector) */
  document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.classList.toggle("is-active", on);
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") n = tabs[0];
        if (e.key === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------------------------------------------------------- rails */
  document.querySelectorAll("[data-rail]").forEach(function (section) {
    var rail = section.querySelector(".rail");
    var btns = section.querySelectorAll(".rail-ctrl button");
    if (!rail || btns.length < 2) return;
    function step() { var c = rail.querySelector(".rail__card"); return c ? c.getBoundingClientRect().width + 20 : 320; }
    btns[0].addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" }); });
    btns[1].addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" }); });
  });

  /* ---------------------------------------------------------- date helpers */
  function todayISO() {
    var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  document.querySelectorAll('input[type="date"][data-future]').forEach(function (el) { el.min = todayISO(); });

  /* ---------------------------------------------------------- prefill from URL (?service=&vehicle=&date=&passengers=) */
  var params = new URLSearchParams(window.location.search);
  document.querySelectorAll("form[data-enquiry]").forEach(function (form) {
    params.forEach(function (value, key) {
      var field = form.elements[key];
      if (!field || field.type === "hidden" || key === "company_website") return;
      if (field.tagName === "SELECT") {
        var match = Array.prototype.find.call(field.options, function (o) { return o.value === value; });
        if (match) field.value = value;
      } else if (field.type !== "checkbox" && field.type !== "radio" && !field.length) {
        field.value = value.slice(0, 200);
      }
    });
  });

  /* ---------------------------------------------------------- enquiry forms */
  function labelFor(form, field) {
    var lab = form.querySelector('label[for="' + field.id + '"]');
    return lab ? lab.textContent.replace("*", "").trim() : field.name;
  }
  function fieldWrap(el) { return el.closest(".field") || el.closest(".check"); }

  function validate(form) {
    var problems = [];
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === "hidden" || el.type === "submit" || el.closest(".hp")) return;
      var wrap = fieldWrap(el);
      var msg = "";
      if (el.type === "tel" && el.value.trim()) {
        var digits = el.value.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15 || /[^0-9+()\-\s.]/.test(el.value)) msg = el.getAttribute("data-err-format") || "Please enter a valid telephone number.";
      }
      if (!el.checkValidity()) {
        var v = el.validity;
        if (v.valueMissing) msg = el.getAttribute("data-err") || "Please complete this field.";
        else if (v.typeMismatch) msg = el.getAttribute("data-err-format") || "Please check the format.";
        else if (v.rangeUnderflow) msg = el.type === "date" ? "Please choose a date from today onwards." : "Please enter a higher number.";
        else if (v.rangeOverflow) msg = "Please enter a smaller number.";
        else msg = el.getAttribute("data-err-format") || "Please check this field.";
      }
      if (wrap) {
        wrap.classList.toggle("is-invalid", !!msg);
        var err = wrap.querySelector(".err");
        if (err) err.textContent = msg;
      }
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) problems.push({ el: el, msg: msg, label: labelFor(form, el) });
    });
    return problems;
  }

  function collect(form) {
    var rows = [];
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === "hidden" || el.type === "submit" || el.closest(".hp") || el.type === "checkbox") return;
      if (el.type === "radio" && !el.checked) return;
      var val = el.tagName === "SELECT" ? (el.selectedOptions[0] ? el.selectedOptions[0].text : "") : el.value.trim();
      if (el.type === "date" && val) {
        var p = val.split("-"); val = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
      }
      if (!val || /^(-- |Select|Choose)/.test(val)) return;
      var label = el.type === "radio" ? (el.closest("fieldset, .field").querySelector(".label") || {}).textContent || el.name : labelFor(form, el);
      rows.push([label.replace("*", "").trim(), val]);
    });
    return rows;
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function showResult(form, mode, rows, mailHref, emailHref, appHref) {
    var result = document.getElementById(form.getAttribute("data-result"));
    if (!result) return;
    var first = (form.elements.name && form.elements.name.value.trim().split(" ")[0]) || "";
    var kind = form.getAttribute("data-enquiry") === "booking" ? "quotation request" : "message";
    var summary = "<dl>" + rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>";
    var phone = '<a href="' + (cfg.phoneHref || "tel:+447777635978") + '">' + esc(cfg.phoneDisplay || "+44 7777 635978") + "</a>";
    var html;
    if (mode === "sent") {
      html =
        '<p class="result__status">Enquiry received — not yet a booking</p>' +
        '<h2 class="h2" tabindex="-1">Thank you' + (first ? ", " + esc(first) : "") + ".</h2>" +
        "<p>Your " + kind + " has been sent to KOE LUXE. <strong>This is not a confirmed booking.</strong> A member of the team will contact you to confirm availability" + (kind === "quotation request" ? " and your personalised quotation" : "") + ". Your journey is confirmed only once you receive written confirmation from KOE LUXE.</p>" +
        "<p>For anything urgent, please call " + phone + ".</p>" + summary +
        '<div class="btn-row"><a class="btn btn--line" href="/">Return home</a><a class="btn btn--line" href="/our-cars/">View the fleet</a></div>';
    } else if (mode === "whatsapp") {
      html =
        '<p class="result__status">One more step — press send in WhatsApp</p>' +
        '<h2 class="h2" tabindex="-1">Your enquiry is ready' + (first ? ", " + esc(first) : "") + ".</h2>" +
        "<p>WhatsApp should now have opened with this " + kind + " to KOE LUXE, already typed out. <strong>We receive it once you press send.</strong></p>" +
        (appHref
          ? "<p><strong>On a computer and WhatsApp is showing a QR code?</strong> That browser is not logged in to WhatsApp Web. Use <em>Open in WhatsApp app</em> below if WhatsApp is installed on this computer, scan the QR code with your phone (WhatsApp &rarr; Linked devices), or send your " + kind + " by email.</p>"
          : "") +
        "<p>Sending it is a request, not a confirmed booking: KOE LUXE will reply to confirm availability" + (kind === "quotation request" ? " and your personalised quotation" : "") + ". If WhatsApp did not open, use the buttons below or call " + phone + ".</p>" + summary +
        '<div class="btn-row">' +
        (appHref ? '<a class="btn btn--solid" href="' + esc(appHref) + '">Open in WhatsApp app</a><a class="btn btn--line" href="' + esc(mailHref) + '" target="_blank" rel="noopener">Open WhatsApp Web</a>'
                 : '<a class="btn btn--solid" href="' + esc(mailHref) + '" target="_blank" rel="noopener">Open WhatsApp</a>') +
        '<a class="btn btn--line" href="' + esc(emailHref || "") + '">Send by email instead</a><button class="btn btn--line" type="button" data-copy>Copy enquiry text</button></div>';
    } else {
      html =
        '<p class="result__status">One more step — please send the email</p>' +
        '<h2 class="h2" tabindex="-1">Your enquiry is ready to send.</h2>' +
        "<p>Your email app should now have opened with this " + kind + " addressed to <a href=\"mailto:" + esc(cfg.enquiryEmail || "info@koeluxe.co.uk") + "\">" + esc(cfg.enquiryEmail || "info@koeluxe.co.uk") + "</a>. <strong>We receive it only once you press send.</strong></p>" +
        "<p>Sending it is a request, not a confirmed booking: KOE LUXE will reply to confirm availability" + (kind === "quotation request" ? " and your personalised quotation" : "") + ". If your email app did not open, call " + phone + " or use the buttons below.</p>" + summary +
        '<div class="btn-row"><a class="btn btn--solid" href="' + esc(mailHref) + '">Open email again</a><button class="btn btn--line" type="button" data-copy>Copy enquiry text</button></div>';
    }
    result.innerHTML = html;
    result.classList.add("is-shown");
    form.hidden = true;
    var intro = document.querySelector("[data-form-intro]");
    if (intro) intro.hidden = true;
    var copyBtn = result.querySelector("[data-copy]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var text = rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n");
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { copyBtn.textContent = "Copied"; }, function () { copyBtn.textContent = "Copy not available"; });
    });
    var h = result.querySelector("h2");
    result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    if (h) h.focus({ preventScroll: true });
  }

  document.querySelectorAll("form[data-enquiry]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    var summaryBox = form.querySelector(".err-summary");
    var submitBtn = form.querySelector('[type="submit"]');

    form.addEventListener("input", function (e) {
      var wrap = fieldWrap(e.target);
      if (wrap && wrap.classList.contains("is-invalid") && e.target.checkValidity()) {
        wrap.classList.remove("is-invalid"); e.target.setAttribute("aria-invalid", "false");
      }
    });
    form.addEventListener("change", function (e) {
      var wrap = fieldWrap(e.target);
      if (wrap && wrap.classList.contains("is-invalid") && e.target.checkValidity()) wrap.classList.remove("is-invalid");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var problems = validate(form);
      if (problems.length) {
        if (summaryBox) {
          summaryBox.innerHTML = "<strong>Please check " + (problems.length === 1 ? "one detail" : problems.length + " details") + ":</strong><ul>" +
            problems.map(function (p) { return '<li><a href="#' + p.el.id + '">' + esc(p.label) + "</a> — " + esc(p.msg) + "</li>"; }).join("") + "</ul>";
          summaryBox.classList.add("is-shown");
          summaryBox.querySelectorAll("a").forEach(function (a) {
            a.addEventListener("click", function (ev) { ev.preventDefault(); var t = document.getElementById(a.getAttribute("href").slice(1)); if (t) t.focus(); });
          });
        }
        // Also say it right next to the button, where the visitor is looking.
        var near = form.querySelector(".form-msg");
        if (!near && submitBtn) {
          near = document.createElement("p");
          near.className = "form-msg";
          near.setAttribute("role", "status");
          submitBtn.parentNode.appendChild(near);
        }
        if (near) {
          near.textContent = "Not sent yet — please fill in " + (problems.length === 1 ? "1 highlighted field" : problems.length + " highlighted fields") + ": " +
            problems.map(function (p) { return p.el.type === "checkbox" ? "the consent tick box" : String(p.label).replace(/\*/g, "").replace(/\.\s*$/, "").trim(); }).join(", ") + ".";
          near.hidden = false;
        }
        problems[0].el.focus({ preventScroll: true });
        (problems[0].el.closest(".field, .check, fieldset") || problems[0].el).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        return;
      }
      var nearOk = form.querySelector(".form-msg");
      if (nearOk) nearOk.hidden = true;
      if (summaryBox) summaryBox.classList.remove("is-shown");
      var hp = form.querySelector(".hp input");
      if (hp && hp.value) return; // automated submission: ignore quietly

      var rows = collect(form);
      var kindLabel = form.getAttribute("data-enquiry") === "booking" ? "Quotation request" : "Website enquiry";
      var svc = form.elements.service && form.elements.service.value ? form.elements.service.selectedOptions[0].text : "";
      var subject = kindLabel + (svc ? " — " + svc : "") + (form.elements.name ? " — " + form.elements.name.value.trim() : "");
      var bodyText = rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n") + "\n\n(Sent from koeluxe.co.uk — please confirm availability and quotation.)";
      var mailHref = "mailto:" + (cfg.enquiryEmail || "info@koeluxe.co.uk") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(bodyText);

      // WhatsApp: open a chat with KOE LUXE, enquiry typed out, in the same click (so it is never blocked).
      // A backup copy goes to the form endpoint (WordPress saves it and emails it) without holding the visitor up.
      if (cfg.whatsapp) {
        var waText = "*" + subject + "*\n\n" + rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n") +
          "\n\n(Sent from the KOE LUXE website. Please confirm availability and quotation.)";
        // Phones and tablets: wa.me opens the WhatsApp app. Laptops/desktops: go straight to WhatsApp Web
        // (wa.me on a computer stops at a "Continue to chat" page first).
        var waNumber = String(cfg.whatsapp).replace(/\D/g, "");
        var ua = navigator.userAgent || "";
        var isMobile = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
        var waHref = isMobile
          ? "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(waText)
          : "https://web.whatsapp.com/send?phone=" + waNumber + "&text=" + encodeURIComponent(waText);
        var waWin = window.open(waHref, "_blank");
        if (waWin) { try { waWin.opener = null; } catch (err) {} }
        else { setTimeout(function () { window.location.href = waHref; }, 600); } // new tab blocked: go in this tab
        if (cfg.formEndpoint) {
          var backup = new FormData(form);
          backup.append("_subject", subject);
          backup.append("_summary", bodyText);
          try { fetch(cfg.formEndpoint, { method: "POST", body: backup, keepalive: true, headers: { Accept: "application/json" } }).catch(function () {}); } catch (err) {}
        }
        var appHref = "whatsapp://send?phone=" + waNumber + "&text=" + encodeURIComponent(waText);
        showResult(form, "whatsapp", rows, waHref, mailHref, isMobile ? "" : appHref);
        return;
      }

      if (cfg.formEndpoint) {
        submitBtn.disabled = true;
        var original = submitBtn.textContent;
        submitBtn.textContent = "Sending…";
        var data = new FormData(form);
        data.append("_subject", subject);
        fetch(cfg.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (res) { if (!res.ok) throw new Error(res.status); showResult(form, "sent", rows); })
          .catch(function () {
            submitBtn.disabled = false; submitBtn.textContent = original;
            if (summaryBox) {
              summaryBox.innerHTML = "<strong>Sorry — your enquiry could not be sent just now.</strong><p style=\"margin:8px 0 0\">Nothing has been submitted. Please try again, call <a href=\"" + (cfg.phoneHref || "tel:+447777635978") + "\">" + esc(cfg.phoneDisplay || "+44 7777 635978") + "</a>, or <a href=\"" + esc(mailHref) + "\">send it by email instead</a>.</p>";
              summaryBox.classList.add("is-shown");
              summaryBox.scrollIntoView({ block: "center" });
            }
          });
      } else {
        window.location.href = mailHref;
        showResult(form, "mailto", rows, mailHref);
      }
    });
  });
})();

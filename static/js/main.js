/* Tony Wrestling – piccoli comportamenti (il contenuto e' tutto HTML statico) */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header: diventa solido quando si scorre
  var header = document.querySelector(".header");
  function onScroll() {
    if (header) header.classList.toggle("is-solid", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Menu mobile
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("menu");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
      if (header) header.classList.toggle("is-solid", !open || window.scrollY > 40);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        btn.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        btn.focus();
      }
    });
  }

  // Caroselli: frecce su desktop, swipe nativo su mobile
  Array.prototype.forEach.call(document.querySelectorAll(".row__wrap"), function (wrap) {
    var track = wrap.querySelector(".row__track");
    var prev = wrap.querySelector(".row__arrow--prev");
    var next = wrap.querySelector(".row__arrow--next");
    if (!track || !prev || !next) return;
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.hidden = track.scrollLeft <= 2;
      next.hidden = track.scrollLeft >= max;
    }
    function go(dir) {
      track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
    }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // Bottoni "Presto disponibile": niente salto in cima alla pagina
  Array.prototype.forEach.call(document.querySelectorAll("[data-soon]"), function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); });
  });

  // Copia link
  Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (b) {
    b.addEventListener("click", function () {
      var url = b.getAttribute("data-copy");
      var ok = b.parentNode.querySelector(".share__ok");
      function done(msg) { if (ok) { ok.textContent = msg; setTimeout(function () { ok.textContent = ""; }, 2500); } }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(function () { done("Link copiato!"); }, function () { done(url); });
      } else {
        var t = document.createElement("textarea");
        t.value = url; t.setAttribute("readonly", ""); t.style.position = "absolute"; t.style.left = "-9999px";
        document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done("Link copiato!"); } catch (err) { done(url); }
        document.body.removeChild(t);
      }
    });
  });

  // Video in sovrimpressione: il player youtube-nocookie si carica solo al clic
  var lastFocus = null;
  function closeVideo() {
    var m = document.querySelector(".vmodal");
    if (!m) return;
    m.parentNode.removeChild(m);
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-ytmodal]"), function (b) {
    b.addEventListener("click", function () {
      if (b.closest(".billboard") && "IntersectionObserver" in window) return;  // in copertina parte li' (player che ti segue)
      lastFocus = b;
      var vert = b.hasAttribute("data-vertical");
      var id = encodeURIComponent(b.getAttribute("data-ytmodal"));
      var m = document.createElement("div");
      m.className = "vmodal" + (vert ? " vmodal--v" : "");
      m.setAttribute("role", "dialog");
      m.setAttribute("aria-modal", "true");
      m.setAttribute("aria-label", b.getAttribute("aria-label") || "Video");
      m.innerHTML = '<div class="vmodal__box"><a class="vmodal__yt" href="https://www.youtube.com/watch?v=' + id +
        '" target="_blank" rel="noopener">Apri su YouTube ↗</a><button class="vmodal__x" type="button" aria-label="Chiudi il video">×</button>' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="Video YouTube" ' +
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
      m.addEventListener("click", function (e) { if (e.target === m) closeVideo(); });
      m.querySelector(".vmodal__x").addEventListener("click", closeVideo);
      document.body.appendChild(m);
      document.body.style.overflow = "hidden";
      requestAnimationFrame(function () { m.classList.add("is-open"); });
      m.querySelector(".vmodal__x").focus();
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeVideo(); });

  // ---------- Player che ti segue (stile YouTube) ----------
  // Un video che sta suonando, quando esce dallo schermo scorrendo, si rimpicciolisce in basso a destra e continua.
  var YT_ALLOW = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
  function ytFrame(id, title) {
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&playsinline=1";
    f.title = title || "Video YouTube"; f.allow = YT_ALLOW; f.allowFullscreen = true;
    return f;
  }
  var mini = null;  // il player rimpicciolito in questo momento
  function follow(outer, inner, onClose) {
    var bar = document.createElement("div");
    bar.className = "ytf__bar";
    bar.innerHTML = '<button class="ytf__up" type="button" aria-label="Torna al video">⤢</button>' +
      '<button class="ytf__x" type="button" aria-label="Chiudi il video">×</button>';
    inner.appendChild(bar);
    var docked = false, closed = false;
    function dock(on) {
      if (on === docked || closed) return;
      docked = on;
      if (on) {
        if (mini && mini !== api) mini.close();
        outer.style.height = outer.offsetHeight + "px";
        inner.classList.add("is-mini"); mini = api; document.body.classList.add("ytf-on");
      } else {
        inner.classList.remove("is-mini"); outer.style.height = "";
        if (mini === api) { mini = null; document.body.classList.remove("ytf-on"); }
      }
    }
    var api = {
      close: function () {
        if (closed) return;
        dock(false); closed = true; io.disconnect();
        if (bar.parentNode) bar.parentNode.removeChild(bar);
        onClose();
      }
    };
    var io = new IntersectionObserver(function (en) {
      dock(!en[0].isIntersecting || en[0].intersectionRatio < 0.35);
    }, { threshold: [0, 0.35, 1] });
    io.observe(outer);
    bar.querySelector(".ytf__x").addEventListener("click", api.close);
    bar.querySelector(".ytf__up").addEventListener("click", function () {
      outer.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
    return api;
  }

  // Video negli articoli: si carica solo al clic (youtube-nocookie) e poi ti segue
  Array.prototype.forEach.call(document.querySelectorAll("[data-yt]"), function (b) {
    b.addEventListener("click", function () {
      var outer = b.parentNode, inner = document.createElement("div");
      inner.className = "ytf__in";
      inner.appendChild(ytFrame(b.getAttribute("data-yt"), b.getAttribute("aria-label")));
      outer.replaceChild(inner, b);
      if ("IntersectionObserver" in window) follow(outer, inner, function () { outer.replaceChild(b, inner); });
    });
  });

  // Copertina della home: anteprima muta in movimento; "Guarda il video" lo fa partire li', grande, e poi ti segue
  Array.prototype.forEach.call(document.querySelectorAll(".billboard__vid"), function (v) {
    var save = navigator.connection && navigator.connection.saveData;
    var ferma = function () { v.removeAttribute("autoplay"); v.pause(); v.style.display = "none"; };  // resta la foto (con zoom lento)
    if (save) return ferma();
    v.muted = true;
    var p = v.play && v.play();
    if (p && p.catch) p.catch(ferma);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".billboard [data-ytmodal]"), function (b) {
    b.addEventListener("click", function (e) {
      if (!("IntersectionObserver" in window)) return;  // browser vecchi: resta la finestra in sovrimpressione
      var bb = b.closest(".billboard");
      if (bb.classList.contains("is-playing")) return;
      var outer = document.createElement("div"), inner = document.createElement("div");
      outer.className = "billboard__player"; inner.className = "ytf__in";
      inner.appendChild(ytFrame(b.getAttribute("data-ytmodal"), b.getAttribute("aria-label")));
      outer.appendChild(inner); bb.appendChild(outer);
      bb.classList.add("is-playing");
      var vid = bb.querySelector(".billboard__vid"); if (vid) vid.pause();
      var stop = document.createElement("button");
      stop.className = "billboard__stop"; stop.type = "button"; stop.setAttribute("aria-label", "Chiudi il video"); stop.textContent = "×";
      bb.appendChild(stop);
      var ctl = follow(outer, inner, function () {
        bb.removeChild(outer); bb.removeChild(stop); bb.classList.remove("is-playing");
        if (vid && vid.style.display !== "none") { var q = vid.play(); if (q && q.catch) q.catch(function () {}); }
        b.focus();
      });
      stop.addEventListener("click", ctl.close);
    });
  });

  // Mini player in basso a destra (tutte le pagine): l'ultimo video di Tony in movimento, si mette in play li'
  var mp = document.querySelector(".minip");
  if (mp) {
    var mid = mp.getAttribute("data-minip"), key = "minip-chiuso";
    var chiuso = false;
    try { chiuso = sessionStorage.getItem(key) === mid; } catch (e) {}
    var mv = mp.querySelector(".minip__vid");
    var mostra = function () {
      if (window.scrollY > window.innerHeight * 0.6) {
        window.removeEventListener("scroll", mostra);
        mp.classList.add("is-on");
        var save = navigator.connection && navigator.connection.saveData;
        if (mv && !save && mv.getAttribute("data-src")) {
          mv.src = mv.getAttribute("data-src"); mv.muted = true;
          var q = mv.play(); if (q && q.catch) q.catch(function () {});
        }
      }
    };
    if (!chiuso) { window.addEventListener("scroll", mostra, { passive: true }); mostra(); }
    mp.querySelector(".minip__play").addEventListener("click", function () {
      var scr = mp.querySelector(".minip__screen");
      if (mv) { mv.pause(); mv.removeAttribute("src"); }
      scr.innerHTML = "";
      scr.appendChild(ytFrame(mid, "Ultimo video di Tony Wrestling"));
      mp.classList.add("is-on", "is-playing");
    });
    mp.querySelector(".minip__x").addEventListener("click", function () {
      mp.classList.remove("is-on", "is-playing");
      mp.querySelector(".minip__screen").innerHTML = "";
      try { sessionStorage.setItem(key, mid); } catch (e) {}
    });
  }

  // Animazioni allo scorrimento
  if ("IntersectionObserver" in window && !reduce) {
    var targets = document.querySelectorAll(".rows > .row, .rubsec, .vsec, .shop-sec, .about__sec, .faq, .related, .parere, .prose > h2, .prose > .table-wrap, .prose > figure, .doclist, .rgrid, .grid, .pgrid");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(targets, function (el) {
      var grid = el.matches(".rgrid, .grid, .pgrid, .doclist");
      el.classList.add(grid ? "reveal-stagger" : "reveal");
      if (grid) Array.prototype.forEach.call(el.children, function (c, i) { c.style.transitionDelay = Math.min(i, 10) * 60 + "ms"; });
      io.observe(el);
    });
  }

  // Pop-up merch: una volta per visita, dopo 25 secondi o a metà pagina
  var pop = document.querySelector(".mpop");
  if (pop && typeof pop.showModal === "function") {
    var seen = false;
    try { seen = sessionStorage.getItem("tw-mpop") === "1"; } catch (err) {}
    var items = pop.querySelectorAll(".mpop__item");
    if (items.length) items[Math.floor(Math.random() * items.length)].hidden = false;
    var shown = false;
    var show = function () {
      if (shown || seen || document.querySelector(".vmodal") || document.querySelector("dialog[open]")) return;
      shown = true;
      try { sessionStorage.setItem("tw-mpop", "1"); } catch (err) {}
      pop.showModal();
    };
    if (!seen) {
      setTimeout(show, 25000);
      window.addEventListener("scroll", function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        if (h > 600 && window.scrollY / h > 0.55) show();
      }, { passive: true });
    }
    pop.addEventListener("click", function (e) {
      var r = pop.getBoundingClientRect();
      var fuori = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if ((e.target === pop && fuori) || e.target.hasAttribute("data-mpop-close")) pop.close();
    });
  }
  // Pagina prodotto: scelta colore e taglia -> link Stripe della variante giusta
  var pick = document.querySelector(".pick[data-varianti]");
  if (pick) {
    var vars = JSON.parse(pick.getAttribute("data-varianti"));
    var img = document.getElementById("pdp-img"), price = document.getElementById("pdp-price");
    var buy = document.getElementById("pdp-buy"), note = document.getElementById("pdp-note");
    var lc = document.getElementById("pdp-color"), ls = document.getElementById("pdp-size");
    var colorBtns = pick.querySelectorAll("[data-color]"), sizeBtns = pick.querySelectorAll("[data-size]");
    var color = colorBtns.length ? colorBtns[0].getAttribute("data-color") : "", size = "";
    function find() {
      for (var i = 0; i < vars.length; i++) if (vars[i].c === color && (vars[i].t || "") === size) return vars[i];
      return null;
    }
    function refresh() {
      Array.prototype.forEach.call(sizeBtns, function (b) {
        var t = b.getAttribute("data-size"), ok = vars.some(function (v) { return v.c === color && v.t === t; });
        b.disabled = !ok;
        if (!ok && size === t) size = "";
        b.setAttribute("aria-pressed", String(t === size));
      });
      if (ls) ls.textContent = size || "scegli";
      var v = (size || !sizeBtns.length) ? find() : null;
      if (v) {
        price.textContent = v.p; buy.href = v.u; buy.removeAttribute("aria-disabled");
        buy.textContent = "Compra ora · " + v.p; note.textContent = color + (size ? " / " + size : "") + ": paghi in sicurezza su Stripe.";
      } else {
        buy.href = "#"; buy.setAttribute("aria-disabled", "true"); buy.textContent = "Scegli la taglia";
        note.textContent = "Scegli colore e taglia, poi paghi su Stripe.";
      }
    }
    Array.prototype.forEach.call(colorBtns, function (b) {
      b.addEventListener("click", function () {
        color = b.getAttribute("data-color");
        Array.prototype.forEach.call(colorBtns, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        if (lc) lc.textContent = color;
        var th = document.getElementById("pdp-thumbs"), foto = [];
        try { foto = JSON.parse(b.getAttribute("data-foto") || "[]"); } catch (err) {}
        if (th) {
          th.innerHTML = foto.length > 1 ? foto.map(function (u, i) {
            return '<button class="pdp__thumb" type="button" data-src="' + u + '" aria-label="Foto ' + (i + 1) + '" aria-pressed="' + (i === 0) + '"><img src="' + u + '" alt="" loading="lazy" decoding="async"></button>';
          }).join("") : "";
        }
        if (img && img.getAttribute("src") !== b.getAttribute("data-img")) {
          img.classList.add("is-loading");
          img.onload = function () { img.classList.remove("is-loading"); };
          img.src = b.getAttribute("data-img");
        }
        refresh();
      });
    });
    Array.prototype.forEach.call(sizeBtns, function (b) {
      b.addEventListener("click", function () { size = b.getAttribute("data-size"); refresh(); });
    });
    var thb = document.getElementById("pdp-thumbs");
    if (thb) thb.addEventListener("click", function (e) {
      var t = e.target.closest(".pdp__thumb"); if (!t) return;
      Array.prototype.forEach.call(thb.children, function (x) { x.setAttribute("aria-pressed", String(x === t)); });
      img.src = t.getAttribute("data-src");
    });
    buy.addEventListener("click", function (e) {
      if (buy.getAttribute("aria-disabled") === "true") { e.preventDefault(); note.textContent = "Prima scegli la taglia."; }
    });
    refresh();
  }
  // Shorts: anteprime mute che partono da sole quando sono sullo schermo
  var clips = document.querySelectorAll("video.vcard__clip[data-src]");
  if (clips.length && "IntersectionObserver" in window && !reduce) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (!v.src) v.src = v.getAttribute("data-src");
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
        } else if (!v.paused) v.pause();
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(clips, function (v) { vio.observe(v); });
  }
  // Griglie filtrabili (articoli, rubriche): cerca nel testo + federazione + rubrica, "Mostra altri"
  Array.prototype.forEach.call(document.querySelectorAll(".filters"), function (box) {
    var grid = box.nextElementSibling, more = grid.nextElementSibling.querySelector("button"), empty = grid.nextElementSibling.nextElementSibling;
    var items = Array.prototype.slice.call(grid.children), input = box.querySelector("input"), count = box.querySelector(".filters__count");
    var state = { fed: "", rub: "" }, shown = 24, label = box.getAttribute("data-label") || "articoli";
    function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
    function apply() {
      var terms = norm(input.value.trim()).split(/\s+/).filter(Boolean), ok = [];
      items.forEach(function (li) {
        var t = norm(li.getAttribute("data-txt"));
        var m = (!state.fed || li.getAttribute("data-fed") === state.fed) && (!state.rub || li.getAttribute("data-rub") === state.rub) &&
                terms.every(function (w) { return t.indexOf(w) >= 0; });
        if (m) ok.push(li);
        li.hidden = true;
      });
      ok.forEach(function (li, i) { li.hidden = i >= shown; });
      more.hidden = ok.length <= shown;
      empty.hidden = ok.length > 0;
      count.textContent = ok.length + " " + label;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".fchip"); if (!b) return;
      var f = b.getAttribute("data-f");
      state[f] = b.getAttribute("data-v"); shown = 24;
      Array.prototype.forEach.call(box.querySelectorAll('.fchip[data-f="' + f + '"]'), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      apply();
    });
    input.addEventListener("input", function () { shown = 24; apply(); });
    more.addEventListener("click", function () { shown += 24; apply(); });
    apply();
  });
})();

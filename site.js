/* Сайт «Тёплая бумага»: шапка, появление блоков, карусель, часы, согласие, голос. */
(function () {
  "use strict";
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------------- шапка --- */
  var bar = $("#bar");
  if (bar) {
    var tick = function () { bar.classList.toggle("is-scrolled", window.scrollY > 24); };
    tick(); window.addEventListener("scroll", tick, { passive: true });
  }

  /* ------------------------------------------------------------- появление --- */
  var els = $$(".reveal");
  if (RM || !("IntersectionObserver" in window)) els.forEach(function (el) { el.classList.add("is-in"); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px 120px 0px", threshold: 0.01 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* -------------------------------------------------------------- карусель --- */
  var car = $("[data-carousel]");
  if (car) {
    var slides = $$(".car__slide", car), count = $("[data-count]", car), line = $("[data-line]", car);
    var i = 0, timer = null, t0 = 0, raf = null, DUR = 5200;
    car.classList.add("car--js");
    slides[0].classList.add("is-on");
    var paint = function () {
      if (count) count.textContent = String(i + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
      if (line) line.style.transform = "scaleX(" + ((i + 1) / slides.length) + ")";
    };
    var go = function (n) {
      slides[i].classList.remove("is-on");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("is-on");
      paint();
    };
    var step = function (ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / DUR, 1);
      if (line) line.style.transform = "scaleX(" + ((i + p) / slides.length).toFixed(4) + ")";
      if (p >= 1) { t0 = ts; go(i + 1); }
      if (!RM && timer) raf = requestAnimationFrame(step);
    };
    var start = function () { if (RM || timer) return; timer = 1; t0 = 0; raf = requestAnimationFrame(step); };
    var stop = function () { timer = null; if (raf) cancelAnimationFrame(raf); };
    paint(); start();
    car.addEventListener("pointerenter", stop);
    car.addEventListener("pointerleave", start);
    car.addEventListener("click", function () { t0 = 0; go(i + 1); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  }

  /* ------------------------------------------------------------------ часы --- */
  var block = $("[data-clock]");
  if (block) {
    var digits = $$(".clock__dg", block), progress = $("[data-progress]", block), prev = "0800", busy = false;
    var stageWrap = $("[data-stages]"), stages = stageWrap ? $$(".frame", stageWrap) : [];
    var showStage = function (k) { stages.forEach(function (s, i) { s.classList.toggle("is-on", i === k); }); };
    if (stageWrap) stageWrap.classList.add("strip--js");
    var setDigit = function (el, ch) {
      if (el._target === ch) return;
      el._target = ch;
      if (el._t) clearTimeout(el._t);
      el.classList.remove("is-turn");
      void el.offsetWidth;
      if (RM) { el.textContent = ch; return; }
      el.classList.add("is-turn");
      el._t = setTimeout(function () { if (el._target === ch) el.textContent = ch; }, 150);
    };
    var show = function (mins) {
      var s = String(Math.floor(mins / 60)).padStart(2, "0") + String(mins % 60).padStart(2, "0");
      if (s === prev) return;
      prev = s;
      for (var k = 0; k < 4; k++) setDigit(digits[k], s.charAt(k));
    };
    var frame = function () {
      busy = false;
      var r = block.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * 0.82 - r.top) / (r.height + vh * 0.35)));
      if (progress) progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if (stages.length) showStage(p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.8 ? 2 : 3);
      show(480 + Math.round((p * 240) / 15) * 15);
    };
    if (RM) { show(720); if (progress) progress.style.transform = "scaleX(1)"; if (stages.length) showStage(3); }
    else {
      var ask = function () { if (!busy) { busy = true; requestAnimationFrame(frame); } };
      window.addEventListener("scroll", ask, { passive: true });
      window.addEventListener("resize", ask);
      frame();
    }
  }

  /* -------------------------------------------------------------- согласие --- */
  var box = $("#consent-152"), plate = $("#blok-soglasia");
  var recBtn = $("[data-rec]");
  var consentOk = function () { return !!(box && box.checked); };
  var sync = function () {
    var ok = consentOk();
    $$("[data-msg]").forEach(function (a) { a.setAttribute("aria-disabled", ok ? "false" : "true"); });
    if (recBtn) { recBtn.disabled = !ok; recBtn.setAttribute("aria-disabled", ok ? "false" : "true"); }
  };
  var attention = function () {
    if (!plate) return;
    plate.classList.add("is-attention");
    setTimeout(function () { plate.classList.remove("is-attention"); }, 2200);
  };
  if (box) {
    box.addEventListener("change", sync);
    sync();
    $$("[data-msg]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (!consentOk()) {
          e.preventDefault();
          if (plate) plate.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
          box.focus({ preventScroll: true });
          attention();
        }
      });
    });
  }

  /* ------------------------------------------------------- голосовая заявка --- */
  if (recBtn) {
    var status = $("[data-status]"), timerEl = $("[data-timer]"), audio = $("[data-audio]");
    var shareBtn = $("[data-share]"), dlBtn = $("[data-download]");
    var media = null, chunks = [], blob = null, url = null, startedAt = 0, tickId = null, rec = null;

    var fmt = function (s) { return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
    var say = function (text, bad) { if (status) { status.textContent = text; status.classList.toggle("is-error", !!bad); } };

    var reset = function () {
      chunks = []; blob = null;
      if (url) { URL.revokeObjectURL(url); url = null; }
      if (audio) { audio.hidden = true; audio.removeAttribute("src"); }
      if (shareBtn) shareBtn.hidden = true;
      if (dlBtn) dlBtn.hidden = true;
      if (timerEl) timerEl.textContent = "00:00";
      if (recBtn) { recBtn.textContent = "Записать голосом"; recBtn.classList.remove("btn--quiet"); }
    };

    var stopRec = function () {
      if (rec && rec.state !== "inactive") rec.stop();
      if (media) media.getTracks().forEach(function (t) { t.stop(); });
      if (tickId) clearInterval(tickId);
      tickId = null;
    };

    recBtn.addEventListener("click", function () {
      if (!consentOk()) {
        if (plate) plate.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
        if (box) box.focus({ preventScroll: true });
        attention();
        return;
      }
      if (rec && rec.state === "recording") { stopRec(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        say("Браузер не умеет записывать звук. Позвоните или напишите в мессенджер.", true);
        return;
      }
      reset();
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        media = stream;
        var type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
        try { rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); }
        catch (err) { say("Не удалось включить запись: " + err.message, true); return; }
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          var ext = (rec.mimeType || type || "audio/webm").indexOf("mp4") >= 0 ? "m4a" : "webm";
          blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          url = URL.createObjectURL(blob);
          if (audio) { audio.src = url; audio.hidden = false; }
          var file = null;
          try { file = new File([blob], "zayavka." + ext, { type: blob.type }); } catch (e) { file = null; }
          if (dlBtn) { dlBtn.href = url; dlBtn.download = "zayavka." + ext; dlBtn.hidden = false; }
          if (shareBtn && file && navigator.canShare && navigator.canShare({ files: [file] })) {
            shareBtn.hidden = false;
            shareBtn.onclick = function (ev) {
              ev.preventDefault();
              navigator.share({ files: [file], title: "Голосовая заявка", text: "Заявка с сайта ЦВЕТЫ ДЛЯ СЧАСТЬЯ" })
                .catch(function () { say("Отправка отменена. Можно скачать запись и переслать её самим."); });
            };
          }
          say("Запись готова: " + (Math.round(blob.size / 1024)) + " КБ. Прослушайте и отправьте удобным способом.");
          recBtn.textContent = "Записать заново";
        };
        rec.start();
        startedAt = Date.now();
        recBtn.textContent = "Остановить запись";
        say("Идёт запись. Говорите ближе к микрофону, до 60 секунд.");
        tickId = setInterval(function () {
          var s = Math.floor((Date.now() - startedAt) / 1000);
          if (timerEl) timerEl.textContent = fmt(s);
          if (s >= 60) { stopRec(); say("Запись остановлена: больше минуты не нужно."); }
        }, 250);
      }).catch(function (err) {
        var msg = err && err.name === "NotAllowedError"
          ? "Доступ к микрофону запрещён. Разрешите его в настройках браузера или позвоните нам."
          : "Микрофон недоступен: " + (err && err.message ? err.message : "неизвестная ошибка") + ". Позвоните или напишите в мессенджер.";
        say(msg, true);
      });
    });
  }
})();

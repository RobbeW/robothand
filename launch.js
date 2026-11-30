/* Copyright (c) 2026 Robbe Wulgaert */
/* Project Robothand launch mark. Load synchronously in <head>, after launch.css.
   Options on the <script> tag:
     data-title-nl / data-title-en  title per language
     data-language-source="stored"  follow ?lang= or the stored platform language instead of <html lang> */
(() => {
  const SHOWN_KEY = "robothand:launch-shown";
  const LANGUAGE_KEY = "aiindeklas:index-language";
  const HOLD_MS = 1300;
  const LEAVE_MS = 240;
  const PENDING_CLASS = "rh-launch-pending";
  const SKIP_EVENTS = ["keydown", "pointerdown", "dragenter", "drop"];

  const root = document.documentElement;
  const options = (document.currentScript && document.currentScript.dataset) || {};

  let alreadyShown = false;
  try {
    alreadyShown = window.sessionStorage.getItem(SHOWN_KEY) === "1";
  } catch (error) {}
  if (alreadyShown || document.visibilityState === "hidden") return;

  function pickLanguage() {
    if (options.languageSource === "stored") {
      try {
        const requested = new URLSearchParams(window.location.search).get("lang");
        const stored = requested || window.localStorage.getItem(LANGUAGE_KEY);
        if (stored) return stored === "en" ? "en" : "nl";
      } catch (error) {}
      return "nl";
    }
    return (root.lang || "nl").toLowerCase().startsWith("en") ? "en" : "nl";
  }

  const language = pickLanguage();
  const title = (language === "en" ? options.titleEn : options.titleNl) || "Project Robothand";

  root.classList.add(PENDING_CLASS);
  const safetyTimer = window.setTimeout(() => root.classList.remove(PENDING_CLASS), 3000);

  function buildPanel() {
    const panel = document.createElement("div");
    panel.className = "rh-launch";
    panel.setAttribute("aria-hidden", "true");
    panel.innerHTML =
      '<div class="rh-launch__content">' +
      '<svg class="rh-launch__mark" viewBox="0 0 100 100" focusable="false">' +
      '<rect class="rh-launch__finger rh-launch__finger--1" x="28" y="24" width="12" height="34" rx="6"></rect>' +
      '<rect class="rh-launch__finger rh-launch__finger--2" x="44" y="14" width="12" height="44" rx="6"></rect>' +
      '<rect class="rh-launch__finger rh-launch__finger--3" x="60" y="22" width="12" height="36" rx="6"></rect>' +
      '<rect class="rh-launch__palm" x="26" y="52" width="48" height="36" rx="12"></rect>' +
      '<circle class="rh-launch__sensor" cx="50" cy="70" r="6"></circle>' +
      "</svg>" +
      '<p class="rh-launch__title"></p>' +
      "</div>";
    panel.querySelector(".rh-launch__title").textContent = title;
    return panel;
  }

  function mount() {
    window.clearTimeout(safetyTimer);
    if (document.visibilityState === "hidden" || !document.body) {
      root.classList.remove(PENDING_CLASS);
      return;
    }

    const panel = buildPanel();
    const inerted = [];
    Array.from(document.body.children).forEach((element) => {
      if (!element.inert) {
        element.inert = true;
        inerted.push(element);
      }
    });
    document.body.appendChild(panel);
    root.classList.remove(PENDING_CLASS);
    try {
      window.sessionStorage.setItem(SHOWN_KEY, "1");
    } catch (error) {}

    let finished = false;
    const holdTimer = window.setTimeout(() => finish(true), HOLD_MS);

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") finish(false);
    }

    function onSkip() {
      finish(true);
    }

    function finish(fade) {
      if (finished) return;
      finished = true;
      window.clearTimeout(holdTimer);
      SKIP_EVENTS.forEach((type) => window.removeEventListener(type, onSkip, true));
      document.removeEventListener("visibilitychange", onVisibilityChange);
      // Release the page first, so the key or press that skipped the launch is not lost.
      inerted.forEach((element) => {
        element.inert = false;
      });
      if (!fade) {
        panel.remove();
        return;
      }
      panel.classList.add("is-leaving");
      window.setTimeout(() => panel.remove(), LEAVE_MS);
    }

    SKIP_EVENTS.forEach((type) => window.addEventListener(type, onSkip, true));
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();

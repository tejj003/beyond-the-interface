"use strict";

const app = document.querySelector("#app");
const stage = document.querySelector("#stage");
const slides = [...stage.querySelectorAll(".slide")];
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const counter = document.querySelector("#counter");
const fill = document.querySelector("#progress-fill");
const notes = document.querySelector("#notes");
const notesButton = document.querySelector("#notes-button");
const closeNotes = document.querySelector("#close-notes");
const noteTitle = document.querySelector("#note-title");
const noteTime = document.querySelector("#note-time");
const notesBody = document.querySelector("#notes-body");
const announcement = document.querySelector("#announcement");
const indexDialog = document.querySelector("#index-dialog");
const sourcesDialog = document.querySelector("#sources-dialog");
const indexButton = document.querySelector("#index-button");
const sourcesButton = document.querySelector("#sources-button");
const presentButton = document.querySelector("#present-button");
const presentText = document.querySelector("#present-text");
const presenterButton = document.querySelector("#presenter-button");
const glyphMotion = createGlyphMotion();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const presenterView = new URLSearchParams(location.search).get("view") === "presenter";
const messageOrigin = location.protocol === "file:" ? "*" : location.origin;
const channel = "beyond-the-interface";
const minutes = slides.map((slide) => Number(slide.dataset.minutes));
const endsAt = minutes.map((_, index) => minutes.slice(0, index + 1).reduce((total, value) => total + value, 0));
const titles = slides.map((slide) => slide.querySelector("h1, h2").innerText.trim().replace(/\s+/g, " "));
const slideIndex = document.querySelector("#slide-index");
let position = -1;
let presenterWindow = null;
let gesture = null;
let slideTransition = null;

function pad(number) {
  return String(number).padStart(2, "0");
}

function findSlide() {
  const fragment = location.hash.slice(1);
  return Math.max(0, slides.findIndex((slide) => slide.id === fragment || slide.dataset.alias === fragment));
}

function shareSlide(index) {
  const target = presenterView ? window.opener : presenterWindow;
  if (target && !target.closed) {
    target.postMessage({ channel, type: "slide", index }, messageOrigin);
  }
}

function updateNotes() {
  noteTitle.textContent = titles[position];
  noteTime.textContent = `Slide ${position + 1} of ${slides.length} · ${minutes[position]} min · ${pad(endsAt[position - 1] ?? 0)}:00–${pad(endsAt[position])}:00 planned`;
  const original = slides[position].querySelector(".speaker-notes");
  notesBody.replaceChildren(...[...original.children].map((item) => item.cloneNode(true)));
  notesBody.scrollTop = 0;
}

function playSlideMotion() {
  if (presenterView) return;
  const slide = slides[position];
  glyphMotion.show(slide);
  if (reducedMotion.matches || !slide.querySelector("[data-glyph]:not([data-still])")) return;
  slide.classList.remove("motion-playing");
  // Commit the reset so a full title sequence can replay on demand.
  void slide.offsetWidth;
  slide.classList.add("motion-playing");
}

function finishSlideTransition() {
  if (!slideTransition) return;
  const { outgoing, animations } = slideTransition;
  slideTransition = null;
  for (const animation of animations) animation.cancel();
  outgoing.hidden = true;
  outgoing.inert = false;
  outgoing.removeAttribute("aria-hidden");
  outgoing.classList.remove("slide-departing");
  outgoing.style.removeProperty("--departure-height");
}

function transitionSlides(outgoing, incoming, height) {
  if (!outgoing || presenterView || reducedMotion.matches || typeof outgoing.animate !== "function" || !("inert" in outgoing)) return;
  outgoing.style.setProperty("--departure-height", `${height}px`);
  outgoing.classList.add("slide-departing");
  outgoing.inert = true;
  outgoing.setAttribute("aria-hidden", "true");
  outgoing.hidden = false;

  const options = { duration: 380, easing: "cubic-bezier(.2, .75, .26, 1)" };
  const exit = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], options);
  const entrance = incoming.animate(
    [{ opacity: .7, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
    options
  );
  slideTransition = { outgoing, animations: [exit, entrance] };
  exit.onfinish = () => {
    if (slideTransition?.animations[0] === exit) finishSlideTransition();
  };
}

function goTo(index, { sync = true, writeHash = true } = {}) {
  if (!Number.isInteger(index) || index < 0 || index >= slides.length) return;
  const changed = position !== index;
  finishSlideTransition();
  const outgoing = changed && position >= 0 ? slides[position] : null;
  const outgoingHeight = outgoing?.getBoundingClientRect().height;
  position = index;
  for (const [slideIndex, slide] of slides.entries()) {
    slide.hidden = slideIndex !== position;
  }
  if (changed) transitionSlides(outgoing, slides[position], outgoingHeight);
  for (const [rowIndex, row] of slideIndex.querySelectorAll(".index-row").entries()) {
    if (rowIndex === position) row.setAttribute("aria-current", "step");
    else row.removeAttribute("aria-current");
  }
  previous.disabled = position === 0;
  next.disabled = position === slides.length - 1;
  counter.textContent = `${pad(position + 1)} / ${pad(slides.length)}`;
  fill.style.transform = `scaleX(${(position + 1) / slides.length})`;
  announcement.textContent = `Slide ${position + 1} of ${slides.length}. ${titles[position]}`;
  if (writeHash && location.hash !== `#${slides[position].id}`) {
    const hash = `#${slides[position].id}`;
    try {
      history.replaceState(null, "", hash);
    } catch {
      location.hash = hash;
    }
  }
  if (changed) playSlideMotion();
  if (!notes.hidden) updateNotes();
  if (changed && !presenterView && matchMedia("(max-width: 790px), (max-aspect-ratio: 6/5)").matches) {
    app.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  if (sync) shareSlide(position);
}

reducedMotion.addEventListener("change", (event) => {
  if (event.matches) finishSlideTransition();
});

function showNotes(open) {
  if (presenterView) return;
  notes.hidden = !open;
  app.classList.toggle("notes-open", open);
  notesButton.setAttribute("aria-expanded", String(open));
  if (open) {
    updateNotes();
    notes.focus({ preventScroll: true });
  } else if (notes.contains(document.activeElement)) {
    notesButton.focus({ preventScroll: true });
  }
}

function setPresenting(active) {
  app.classList.toggle("is-presenting", active);
  presentText.textContent = active ? "Exit" : "Present";
  presentButton.setAttribute("aria-label", active ? "Exit presentation" : "Present fullscreen");
}

async function togglePresenting() {
  if (presenterView) return;
  if (app.classList.contains("is-presenting")) {
    if (document.fullscreenElement) await document.exitFullscreen();
    setPresenting(false);
    return;
  }
  showNotes(false);
  setPresenting(true);
  presentButton.blur();
  try {
    if (app.requestFullscreen) await app.requestFullscreen();
  } catch {
    // The fitted view still works when the browser blocks its Fullscreen API.
  }
  playSlideMotion();
}

function openPresenter() {
  if (presenterWindow && !presenterWindow.closed) {
    presenterWindow.focus();
    shareSlide(position);
    return;
  }
  const url = new URL(location.href);
  url.searchParams.set("view", "presenter");
  presenterWindow = window.open(url.href, "BeyondTheInterfacePresenter", "popup,width=730,height=840");
  if (presenterWindow) {
    showNotes(false);
  } else {
    announcement.textContent = "The presenter window was blocked. Speaker notes are open here.";
  }
}

function buildIndex() {
  document.querySelector("#duration").textContent = `${slides.length} slides · ${endsAt.at(-1)} minutes including Q&A`;
  for (const section of new Set(slides.map((slide) => slide.dataset.section))) {
    const group = document.createElement("section");
    group.className = "index-group";
    const heading = document.createElement("h3");
    const total = document.createElement("span");
    heading.textContent = section;
    total.textContent = `${slides.reduce((sum, slide, index) => sum + (slide.dataset.section === section ? minutes[index] : 0), 0)} min`;
    heading.append(total);
    group.append(heading);

    slides.forEach((slide, index) => {
      if (slide.dataset.section !== section) return;
      const button = document.createElement("button");
      button.className = "index-row";
      button.type = "button";
      for (const label of [pad(index + 1), titles[index], `${minutes[index]} min`]) {
        const cell = document.createElement("span");
        cell.textContent = label;
        button.append(cell);
      }
      button.addEventListener("click", () => {
        goTo(index);
        indexDialog.close();
      });
      group.append(button);
    });

    slideIndex.append(group);
  }
}

function buildSources() {
  const list = document.createElement("ul");
  const seen = new Set();
  for (const link of stage.querySelectorAll("a[href^='https://']")) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    const item = document.createElement("li");
    item.append(link.cloneNode(true));
    list.append(item);
  }
  document.querySelector("#source-links").append(list);
}

function showIndex() {
  indexDialog.showModal();
  const active = indexDialog.querySelector("[aria-current='step']");
  active?.focus();
  active?.scrollIntoView({ block: "nearest" });
}

function handleKeys(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest("input, textarea, select, [contenteditable]")) return;
  if (document.querySelector("dialog[open]")) return;
  const key = event.key.toLowerCase();
  if (key === " " && event.target.closest("button, a")) return;
  switch (key) {
    case "arrowright":
    case "pagedown":
    case " ":
      goTo(position + (event.shiftKey && key === " " ? -1 : 1));
      break;
    case "arrowleft":
    case "pageup":
      goTo(position - 1);
      break;
    case "home":
      goTo(0);
      break;
    case "end":
      goTo(slides.length - 1);
      break;
    case "i":
      showIndex();
      break;
    case "n":
      showNotes(notes.hidden);
      break;
    case "f":
      togglePresenting();
      break;
    case "r":
      if (presenterView || event.repeat || !slides[position].querySelector("[data-glyph]:not([data-still])")) return;
      playSlideMotion();
      break;
    case "escape":
      if (!notes.hidden && !presenterView) showNotes(false);
      else if (app.classList.contains("is-presenting") && !document.fullscreenElement) setPresenting(false);
      else return;
      break;
    default:
      return;
  }
  event.preventDefault();
}

previous.addEventListener("click", () => goTo(position - 1));
next.addEventListener("click", () => goTo(position + 1));
notesButton.addEventListener("click", () => showNotes(notes.hidden));
closeNotes.addEventListener("click", () => showNotes(false));
indexButton.addEventListener("click", showIndex);
sourcesButton.addEventListener("click", () => sourcesDialog.showModal());
presentButton.addEventListener("click", togglePresenting);
presenterButton.addEventListener("click", openPresenter);
document.addEventListener("keydown", handleKeys);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && app.classList.contains("is-presenting")) setPresenting(false);
});
window.addEventListener("hashchange", () => goTo(findSlide(), { writeHash: false }));
window.addEventListener("message", (event) => {
  const target = presenterView ? window.opener : presenterWindow;
  if (!target || event.source !== target || event.data?.channel !== channel) return;
  if (messageOrigin !== "*" && event.origin !== messageOrigin) return;
  if (!presenterView && event.data.type === "ready") shareSlide(position);
  if (event.data.type === "slide") goTo(event.data.index, { sync: false });
});

stage.addEventListener("touchstart", (event) => {
  if (event.touches.length !== 1 || event.target.closest("a")) return;
  const point = event.touches[0];
  gesture = { x: point.clientX, y: point.clientY };
}, { passive: true });
stage.addEventListener("touchcancel", () => { gesture = null; });
stage.addEventListener("touchend", (event) => {
  if (!gesture) return;
  const point = event.changedTouches[0];
  const dx = point.clientX - gesture.x;
  const dy = point.clientY - gesture.y;
  gesture = null;
  if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.7) goTo(position + (dx < 0 ? 1 : -1));
}, { passive: true });

buildIndex();
buildSources();
app.classList.add("is-ready");
if (presenterView) {
  document.title = "Presenter notes — Beyond the Interface";
  app.classList.add("presenter-view");
  notes.hidden = false;
}
goTo(findSlide(), { sync: false, writeHash: false });
if (presenterView && window.opener) window.opener.postMessage({ channel, type: "ready" }, messageOrigin);

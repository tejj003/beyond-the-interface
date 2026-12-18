const D = window.SLIDES;
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const audienceMode = params.get("mode") === "audience";
const presentationId = params.get("presentation") || (
  crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)
);
const presentationChannel = "BroadcastChannel" in window
  ? new BroadcastChannel("beyond-interface-" + presentationId)
  : null;
const images = {
  portrait: "portrait",
  swiggy: "swiggy",
  figma: "figma",
  figmaprot: "figmaprot",
  maps: "maps",
  rescue: "rescue",
  spotify: "spotify"
};
const alt = {
  portrait: "Portrait of Ravi Tejj",
  swiggy: "Swiggy food ordering promotional visual",
  figma: "Figma design agent creative workflow",
  figmaprot: "Figma design agent in a mobile design file",
  maps: "Ask Maps conversational search on a mobile phone",
  rescue: "Zomato Food Rescue discounted order screen",
  spotify: "Spotify Prompted Playlist input screen"
};
const flightLevels = [
  ["A mobile boarding pass", `
    <g transform="rotate(-13 70 55)">
      <rect x="40" y="6" width="60" height="98" rx="10" fill="#264e94"/>
      <path d="M62 13h16M64 97h12"/>
      <rect x="46" y="21" width="48" height="68" rx="4" fill="#e3efff" stroke="none"/>
      <path d="M46 43V25q0-4 4-4h40q4 0 4 4v18" fill="#fff" stroke="none"/>
      <path stroke="#183459" d="M53 32h10m14 0h10M53 53h15m-15 6h9m16-6h9m-9 6h5M53 72v10m4-10v10m6-10v10m3-10v10m5-10v10m6-10v10m3-10v10m6-10v10"/>
      <path stroke="#7991bd" stroke-dasharray="2 4" d="M47 66h46"/>
    </g>`],
  ["From check-in to the gate", `
    <path d="M17 86L8 41l37-13 43 13 39-13 6 52-40 14-44-13Z" fill="#224586" stroke="#8bbdff"/>
    <path d="M45 28l4 53 44 13-5-53Z" fill="#3363aa" stroke="#8bbdff"/>
    <path d="M29 65C44 24 62 98 98 57" stroke-dasharray="4 6" stroke-width="3"/>
    <circle cx="29" cy="65" r="6" fill="#fff"/>
    <path d="M103 53Q85 34 85 24a18 18 0 1 1 36 0q0 10-18 29Z" fill="#fff" stroke="#fff"/>
    <circle cx="103" cy="24" r="7" fill="#182d56" stroke="none"/>`],
  ["Gate and flight updates", `
    <path d="M14 96h112M26 96V72h88v24" fill="#264b86"/>
    <path d="M55 96l6-45h18l6 45" fill="#98c7ff"/>
    <path d="M50 50L40 27h60L90 50Z" fill="#3265b1"/>
    <path d="M58 27l4 23m20-23-4 23M70 10v11M48 55h44M35 81h10m50 0h10M35 88h10m50 0h10"/>
    <path d="M42 22h56M30 28q-5 10 1 19m78-19q5 10-1 19M20 23q-8 16 1 29m98-29q8 16-1 29" stroke="#fff" stroke-width="3"/>`],
  ["Passengers catch their flight", `
    <circle cx="78" cy="53" r="39" fill="#fff" stroke="none"/>
    <path d="M20 88h98M36 96h64M10 80h27m63 0h30" stroke="#88baff"/>
    <g transform="rotate(-28 70 52)">
      <path d="M14 51l-4-19h8l13 13h29L43 13h11l31 32h29q17 0 19 9-3 6-18 6H32Z" fill="#ebf5ff" stroke="#142d56"/>
      <path d="M60 55L39 81h13l34-26" fill="#a8ceff" stroke="#142d56"/>
      <path d="M93 52h16" stroke="#142d56" stroke-dasharray="1 5" stroke-width="3"/>
    </g>`]
];

function flightDiagram(subtitle) {
  return '<ol class="flight-levels">' + subtitle.split(" → ").map((name, i) => {
    const [example, art] = flightLevels[i];
    return `<li style="--step-index: ${i}"><svg viewBox="0 0 140 110" aria-hidden="true" fill="none" stroke="#d8eaff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${art}</svg>
      <strong>${esc(name)}</strong><span>${example}</span></li>`;
  }).join("") + "</ol>";
}

const g = {
  intent: '<div class="label">A fictional food assistant</div><div class="g-big">Dinner for four.<br><span class="g-accent">Under ₹800.</span></div><div class="g-chip">Vegetarian preferences?</div><div class="g-chip">Delivery charges included?</div><div class="g-chip">Arrive before 8 PM?</div>',
  exercise: '<div class="label">Fictional order exception</div><div class="g-big">One dish is<br>unavailable.</div><div class="g-chip"><b>A</b> Cancel the order</div><div class="g-chip"><b>B</b> Replace automatically</div><div class="g-chip"><b>C</b> Offer alternatives</div>',
  skills: '<div class="label">What to invest in</div>' + ["Human understanding", "Systems & business thinking", "Visual & interaction craft", "Technical fluency", "Critical judgment"].map((value, i) => '<div class="g-step"><i>' + (i + 1) + "</i>" + value + "</div>").join(""),
  portfolio: [
    ["Context", "The problem, audience and constraints"],
    ["Judgment", "Your role, trade-offs and key decisions"],
    ["Evidence", "Tests and any AI use and checks"],
    ["Outcome", "Results, limitations and what you learned"]
  ].map(([label, detail]) =>
    '<div class="g-row"><b>' + label + '</b><span>' + detail + '</span></div>'
  ).join("")
};

if (audienceMode) {
  document.body.classList.add("audience-mode");
  document.title = "Beyond the Interface | Audience";
}

let idx = Math.max(0, Math.min(D.length - 1, Number(location.hash.slice(1)) - 1 || 0));
let elapsed = 0;
let tick = null;
let startAt = 0;
let audienceWindow = null;

const fmt = value => String(value).padStart(2, "0");
const cumulative = index => D.slice(0, index).reduce((total, slide) => total + slide[1], 0);
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[char]));

const prototypeGallery = `
  <div class="prototype-gallery">
    <div class="wireframes" role="img" aria-label="Animated teacher and student role selection screen">
      <img src="assets/teacher-student.gif" alt="" decoding="sync">
    </div>
    <div class="meal-demo" role="img" aria-label="Animated event setup screen with event details, invited friends and price selection">
      <img src="assets/event-invite.gif" alt="" decoding="sync">
    </div>
    <div class="route-demo" role="img" aria-label="Animated promotions screen showing an inbox of saved offers">
      <img src="assets/promotions.gif" alt="" decoding="sync">
    </div>
  </div>`;

const groceryExample = `
  <figure class="grocery-list" aria-label="Example grocery controls in four different states">
    <figcaption>Shopping list</figcaption>
    <div>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path fill="#95c8ff" d="M18 23 29 9V4h30v6l7 13v47l-18 6-30-6z"/>
        <path fill="#2356be" d="M18 23h30v53l-30-6zM29 4h30v6H29z"/>
        <path fill="#477ed7" d="m48 23 11-13 7 13z"/>
        <path fill="white" d="M33 34q-17 22 0 24 17-2 0-24"/>
      </svg>
      <p>Fresh milk<small>1 L · ₹60</small></p>
      <b>Add ＋</b>
    </div>
    <div>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path fill="#aa573b" d="M7 45Q2 30 16 24L43 12Q70 5 76 29l-3 20-33 19L8 62Z"/>
        <path fill="#dc8456" d="M7 45Q2 30 16 24L43 12Q72 5 76 29L42 46Z"/>
        <path d="M28 20q12 1 17 11M42 14q12 1 17 11" fill="none" stroke="#a65438" stroke-width="5" stroke-linecap="round"/>
        <path fill="#ffe1c6" stroke="#ad5837" stroke-width="4" d="M9 61V47C-7 19 52 21 41 50l-1 17Z"/>
      </svg>
      <p>Whole wheat bread<small>400 g · Out of stock</small></p>
      <b class="outline">Notify me</b>
    </div>
    <div>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="50" cy="32" r="24" fill="#c6392e"/>
        <circle cx="30" cy="48" r="26" fill="#ef5143"/>
        <path fill="#237452" d="m47 16-9-9 13 4L59 3l-2 11 12 5-15 1-7 9 1-10-14 1ZM24 27 13 17l14 5 4-11 4 12 13 3-13 4-8 10v-9l-13 1Z"/>
        <path d="M13 46q0-4 4-7" fill="none" stroke="#ffa193" stroke-width="4" stroke-linecap="round"/>
      </svg>
      <p>Tomatoes<small>Price changed · <s>₹30</s> ₹38</small></p>
      <b class="outline">Review</b>
    </div>
    <div>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M39 29Q43 7 31 4" stroke="#694630" stroke-width="5" fill="none"/>
        <path fill="#247659" d="M40 21Q41 1 66 6 63 22 40 21"/>
        <path fill="#c82644" d="M40 25C5 6-5 54 22 73Q29 77 40 72 56 79 64 66C84 31 62 12 40 25"/>
        <path fill="#ed4259" d="M40 25C8 6-6 54 22 73Q35 76 42 56T40 25"/>
        <path d="M18 42q0-6 6-9" stroke="#ffa7ad" stroke-width="5" stroke-linecap="round" fill="none"/>
      </svg>
      <p>Apples<small>500 g · ₹120</small></p>
      <b class="quantity">−　1　+</b>
    </div>
  </figure>`;

const paymentExample = `
  <figure class="image-figure payment-reference">
    <img src="assets/upi-pending-paytm-redacted.png" width="720" height="1520" alt="Paytm Payment Pending screen warning against paying again, with transaction details redacted" decoding="sync">
    <span class="visual-error" role="status">Image unavailable</span>
  </figure>`;

const evaluation = `
  <dl class="evaluation">
    <div><dt>Customer</dt><dd>Task success</dd><dd>Did people get a meal they wanted?</dd></div>
    <div><dt>Business</dt><dd>Order completion</dd><dd>How many orders were completed without a refund?</dd></div>
    <div><dt>System</dt><dd>Recovery</dd><dd>Could customers fix a missing item without calling support?</dd></div>
  </dl>`;

function workflow(steps) {
  const descriptions = [
    "Use AI to group interview notes by theme.",
    "Ask AI to flag assumptions in your problem statement.",
    "Generate options with AI and weigh the trade-offs.",
    "Turn a sketch into a clickable flow with AI.",
    "Use AI to spot where users struggled in tests.",
    "Ask AI for fixes, then retest with users."
  ];
  return '<ol class="workflow">' + steps.split(". ").map((step, i) =>
    `<li><span aria-hidden="true">${fmt(i + 1)}</span><strong>${esc(step.replace(/\.$/, ""))}</strong><p style="--step-index: ${i}">${descriptions[i]}</p></li>`
  ).join("") + '</ol>';
}

function render(transition) {
  const [, mins, title, sub, support, topic, credit, source, note, cue] = D[idx];
  const key = topic === "process-overview" ? "process" : topic;
  const media = idx === 0
    ? '<figure class="image-figure cover-figure"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/opening-road-still.png"><img src="assets/opening-road.gif" alt="" fetchpriority="high"></picture></figure>'
    : key === "price" ? '<figure class="image-figure"><img class="asset-price" src="assets/design-magic.gif" alt="Animated showcase of AI-powered design tools creating SVG icons and visuals" decoding="sync"><span class="visual-error" role="status">Image unavailable</span></figure>'
    : key === "handoff" ? '<img class="handoff-photo" src="assets/handoff.png" alt="A restaurant worker hands a takeaway bag to a delivery rider in the rain in Hyderabad">'
    : key === "market" ? '<img class="handoff-photo market-photo" src="assets/old-delhi-market.jpg" alt="A man takes a phone call beside a fruit stall on a busy Old Delhi street">'
    : key === "process" ? workflow(sub)
    : key === "recap" ? `
      <dl class="recap-studies">
        <div><dt>Survey / 906 digital designers</dt>
          <dd><strong>89<span>%</span></strong>${esc(sub)}</dd></div>
        <div><dt>Heuristic review / 3 tools</dt>
          <dd><strong>138</strong>${esc(support)}</dd></div>
      </dl>
      <footer>${esc(credit)}</footer>`
    : key === "metrics" ? evaluation
    : key === "states" ? groceryExample
    : key === "upi" ? paymentExample
    : key === "journey" ? flightDiagram(sub)
    : key === "figma" ? prototypeGallery
    : images[key]
    ? '<figure class="image-figure"><img class="asset-' + esc(key) + '" src="assets/' + images[key] + '.webp" alt="' + esc(alt[key]) + '" decoding="sync"><span class="visual-error" role="status">Image unavailable</span></figure>'
    : '<div class="graphic graphic-' + esc(key) + '">' + g[key] + '</div>';
  const practice = key === "metrics" || key === "process";
  const dark = practice || idx === 0 || key === "journey" || key === "exercise" || idx === D.length - 1;
  const comparison = key === "maps" && sub.match(/^Search: (.+) Intent: (.+)$/);
  const interaction = key === "maps" && !comparison;
  const layout = key === "recap" ? "recap" : practice ? "practice" : ["handoff", "upi", "market", "states"].includes(key) || interaction ? "handoff" : key === "journey" ? "flight" : idx === 0 ? "cover" : idx === D.length - 1 ? "closing" : key === "figma" ? "gallery" : images[key] ? "photo" : "concept";
  const subtitle = key === "upi" ? esc(sub).replace(". ", ".<br>") : comparison
    ? '<span class="query-label">Search</span>' + esc(comparison[1]) +
      '<span class="query-label">Intent</span><span class="intent-example">' + esc(comparison[2]) + '</span>'
    : esc(sub);
  const heading = idx === 0 ? esc(title).replace(/Interface$/, "<span>Interface</span>")
    : key === "metrics" ? esc(title).replace("Measure what", "Measure&nbsp;what")
    : key === "handoff" ? esc(title).replace("whole system", "<em>whole system</em>")
    : key === "figma" ? esc(title).replace("became easier", "<em>became easier</em>")
    : key === "price"
    ? esc(title).replace(/ moved$/, ' <em>moved.</em>')
    : key === "figmaprot"
    ? esc(title).replace(/ collaborating$/, ' <em>collaborating.</em>')
    : key === "journey"
    ? esc(title).replace(" to ", " <span>to ") + "</span>"
    : esc(title);
  const details = key === "metrics" || key === "portfolio" ? "" : key === "market"
    ? '<dl class="order-roles">' + support.split(" · ").map((label, i) =>
      '<div><dt>' + esc(label) + '</dt><dd>' + ["Can I order in Telugu?", "What if I lose signal?", "Can I use a screen reader?", "Can I check at a glance?"][i] + '</dd></div>').join("") + '</dl>'
    : key === "portrait"
    ? '<p class="support">' + esc(support) + '</p><p class="support portrait-contact">To connect or know more, visit: <a href="https://www.tejj.in" target="_blank" rel="noreferrer">www.tejj.in</a></p>'
    : key === "upi"
    ? '<dl class="order-roles">' + support.split(" · ").map((label, i) =>
      '<div><dt>' + esc(label) + '</dt><dd>' + ["What’s pending?", "Should I pay again?", "Where can I get help?"][i] + '</dd></div>').join("") + '</dl>'
    : interaction
    ? '<dl class="order-roles">' + support.split(" · ").map((action, i) =>
      '<div><dt>' + esc(action) + '</dt><dd>' + ["Explore nearby places", "Find a specific café", "Ask for directions", "Check travel times", "Start navigation"][i] + '</dd></div>').join("") + '</dl>'
    : key === "handoff"
    ? '<dl class="order-roles">' + support.split(" → ").map((role, i) =>
      '<div><dt>' + esc(role) + '</dt><dd>' + ["When will it arrive?", "When can we pack it?", "Where do I wait?", "Who needs an update?"][i] + '</dd></div>').join("") + '</dl>'
    : key === "figmaprot"
    ? '<ul class="prototype-actions">' + support.split(" · ").map(action => '<li>' + esc(action) + '</li>').join("") + '</ul>'
    : '<p class="support">' + esc(support) + '</p>';
  const titleLength = title.length > 30 ? " long-title" : "";
  $("slide").className = "slide layout-" + layout + " topic-" + key + (comparison ? " query-comparison" : "") + titleLength + (dark ? " dark" : "");
  $("slide").classList.toggle("process-overview", topic === "process-overview");
  $("slide").classList.toggle("process-reveal", transition === "workflow");
  $("slide").classList.toggle("story-advance", transition === "advance");
  $("slide").innerHTML = key === "recap"
    ? `<div class="slide-body"><h1>${heading}</h1>${media}</div>`
    : '<div class="slide-body"><div class="copy">' +
    (key === "portfolio" ? '<p class="portfolio-eyebrow">' + esc(support) + '</p>' : '') +
    '<h1>' + heading + '</h1>' +
    (key === "journey" || key === "process" || !sub ? "" : '<p class="sub">' + subtitle + '</p>') + details + "</div><div class=\"visual\">" + media + "</div></div>";

  $("slide").querySelectorAll(".image-figure img").forEach(image => {
    image.addEventListener("error", () => image.classList.add("failed"), { once: true });
  });
  $("ntitle").textContent = title;
  $("time").textContent = mins + " min · " + cumulative(idx) + "–" + cumulative(idx + 1) + " min";
  $("script").textContent = note;
  $("cue").textContent = cue;
  $("source").innerHTML = source
    ? '<a class="source" href="' + esc(source) + '" target="_blank" rel="noreferrer">' + (key === "market" ? esc(credit) : "Read the supporting source") + '</a>'
    : "";
  $("progress").textContent = (idx + 1) + " of " + D.length;
  $("bar").style.width = ((idx + 1) / D.length * 100) + "%";
  $("prev").disabled = idx === 0;
  $("next").disabled = idx === D.length - 1;
  history.replaceState(null, "", "#" + (idx + 1));
  $("notes").scrollTop = 0;
  document.querySelectorAll(".jump").forEach((button, index) => {
    button.classList.toggle("active", index === idx);
  });
  syncAudienceWindow();
}

function syncAudienceWindow() {
  if (audienceMode) return;
  const message = { type: "slide-change", index: idx };
  if (presentationChannel) presentationChannel.postMessage(message);
  else if (audienceWindow && !audienceWindow.closed) audienceWindow.postMessage(message, "*");
}

function move(delta) {
  if (audienceMode && (presentationChannel || window.opener)) {
    const message = { type: "navigate", delta };
    if (presentationChannel) presentationChannel.postMessage(message);
    else window.opener.postMessage(message, "*");
    return;
  }
  setSlide(idx + delta);
}

function setSlide(index) {
  const next = Math.min(D.length - 1, Math.max(0, index));
  if (next === idx) return;
  const advancing = next === idx + 1;
  const previousTopic = D[idx][5];
  idx = next;
  const revealWorkflow = previousTopic === "process-overview" && D[idx][5] === "process";
  render(advancing ? (revealWorkflow ? "workflow" : "advance") : undefined);
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

function present() {
  if (audienceMode) {
    toggleFullscreen();
    return;
  }
  const status = $("presentStatus");
  if (audienceWindow && !audienceWindow.closed) {
    audienceWindow.focus();
    status.textContent = "Audience view is open.";
    syncAudienceWindow();
    return;
  }
  const url = new URL(location.href);
  url.searchParams.set("mode", "audience");
  url.searchParams.set("presentation", presentationId);
  url.hash = String(idx + 1);
  audienceWindow = window.open(
    url.href,
    "beyond-interface-audience",
    "popup=yes,width=1440,height=810,resizable=yes,menubar=no,toolbar=no,location=no,status=no"
  );
  if (!audienceWindow) {
    status.textContent = "The audience window was blocked. Allow pop-ups and try again.";
    return;
  }
  status.textContent = "Audience view is open.";
  audienceWindow.focus();
}

$("prev").onclick = () => move(-1);
$("next").onclick = () => move(1);
$("notesBtn").onclick = () => {
  const hidden = $("main").classList.toggle("no-notes");
  $("notesBtn").setAttribute("aria-pressed", String(!hidden));
};
$("present").onclick = present;
$("overview").onclick = () => $("dialog").showModal();
$("dismiss").onclick = () => $("dialog").close();

D.forEach(([part, mins, title], index) => {
  const button = document.createElement("button");
  button.className = "jump";
  button.type = "button";
  button.innerHTML = "<small>" + fmt(index + 1) + " · " + esc(part) + " · " + mins + " min</small><strong>" + esc(title) + "</strong>";
  button.onclick = () => {
    setSlide(index);
    $("dialog").close();
  };
  $("grid").append(button);
});

function handlePresenterMessage(data) {
  if (!data) return;
  if (data.type === "navigate" && Number.isInteger(data.delta)) move(data.delta);
  if (data.type === "audience-ready") syncAudienceWindow();
  if (data.type === "audience-closed") {
    audienceWindow = null;
    $("presentStatus").textContent = "";
  }
}

if (presentationChannel) {
  presentationChannel.addEventListener("message", event => {
    if (audienceMode) {
      if (event.data?.type === "slide-change" && Number.isInteger(event.data.index)) {
        setSlide(event.data.index);
      }
    } else {
      handlePresenterMessage(event.data);
    }
  });
}

window.addEventListener("message", event => {
  if (presentationChannel || !event.data) return;
  if (audienceMode) {
    if (event.source === window.opener && event.data.type === "slide-change" && Number.isInteger(event.data.index)) {
      setSlide(event.data.index);
    }
  } else if (event.source === audienceWindow) {
    handlePresenterMessage(event.data);
  }
});

if (audienceMode) {
  if (presentationChannel) presentationChannel.postMessage({ type: "audience-ready" });
  else window.opener?.postMessage({ type: "audience-ready" }, "*");
}

document.addEventListener("keydown", event => {
  if ($("dialog").open || ["INPUT", "TEXTAREA"].includes(event.target.tagName) || event.target.isContentEditable) return;
  if (event.key === "ArrowRight" || (event.key === " " && event.target === document.body)) {
    event.preventDefault();
    move(1);
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    move(-1);
  }
  if (event.key.toLowerCase() === "n" && !audienceMode) $("notesBtn").click();
  if (event.key.toLowerCase() === "f") present();
});

$("slide").addEventListener("click", event => {
  if (audienceMode && !event.target.closest("a")) move(1);
});

window.addEventListener("beforeunload", () => {
  if (!audienceMode) return;
  if (presentationChannel) presentationChannel.postMessage({ type: "audience-closed" });
  else window.opener?.postMessage({ type: "audience-closed" }, "*");
});

function displayClock() {
  const seconds = Math.floor((elapsed + (tick ? Date.now() - startAt : 0)) / 1000);
  $("clock").textContent = fmt(Math.floor(seconds / 60)) + ":" + fmt(seconds % 60);
}

$("start").onclick = () => {
  if (tick) {
    elapsed += Date.now() - startAt;
    clearInterval(tick);
    tick = null;
    $("start").textContent = "Resume";
  } else {
    startAt = Date.now();
    tick = setInterval(displayClock, 250);
    $("start").textContent = "Pause";
  }
  displayClock();
};

$("reset").onclick = () => {
  if (tick) clearInterval(tick);
  tick = null;
  elapsed = 0;
  $("start").textContent = "Start";
  displayClock();
};

render();

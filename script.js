
/* =====================================
   PROLYOT TRAVEL & HOLIDAYS
   Main website JavaScript
===================================== */


/* =====================================
   1. MOBILE NAVIGATION
===================================== */

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

function closeMobileMenu() {
  if (!menuToggle || !mainNav) return;

  menuToggle.classList.remove("active");
  mainNav.classList.remove("active");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = !mainNav.classList.contains("active");

    mainNav.classList.toggle("active", isOpen);
    menuToggle.classList.toggle("active", isOpen);

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  // Close menu after selecting a navigation link.
  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMobileMenu);
  });

  // Close menu when tapping outside it.
  document.addEventListener("click", event => {
    if (
      mainNav.classList.contains("active") &&
      !mainNav.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMobileMenu();
    }
  });

  // Close menu with Escape.
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  // Close mobile menu when switching to desktop width.
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) {
      closeMobileMenu();
    }
  });
}


/* =====================================
   2. AUTOMATIC COPYRIGHT YEAR
===================================== */

const yearElement = document.querySelector("#year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


/* =====================================
   3. LATEST UPDATES TICKER
   Continuous movement + manual dragging
===================================== */

const newsWindow = document.querySelector(".news-window");
const newsTrack = document.querySelector(".news-track");
const newsGroup = newsTrack
  ? newsTrack.querySelector(".news-group")
  : null;

if (newsWindow && newsTrack && newsGroup) {
  // Use JavaScript movement instead of CSS animation.
  newsTrack.style.animation = "none";

  newsWindow.style.touchAction = "pan-y";
  newsWindow.style.cursor = "grab";

  let tickerOffset = 0;
  let groupWidth = 0;
  let previousFrameTime = 0;

  let isDragging = false;
  let isHovering = false;
  let dragStartX = 0;
  let dragStartOffset = 0;
  let activePointerId = null;

  const tickerSpeed = 42; // Pixels per second.

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function measureTicker() {
    groupWidth = newsGroup.getBoundingClientRect().width;

    if (groupWidth > 0) {
      tickerOffset = tickerOffset % groupWidth;
      updateTickerPosition();
    }
  }

  function updateTickerPosition() {
    newsTrack.style.transform =
      `translate3d(${-tickerOffset}px, 0, 0)`;
  }

  function animateTicker(timestamp) {
    if (!previousFrameTime) {
      previousFrameTime = timestamp;
    }

    const elapsed = Math.min(
      (timestamp - previousFrameTime) / 1000,
      0.05
    );

    previousFrameTime = timestamp;

    const shouldPause =
      isDragging ||
      isHovering ||
      reducedMotion.matches;

    if (!shouldPause && groupWidth > 0) {
      tickerOffset += tickerSpeed * elapsed;
      tickerOffset %= groupWidth;

      updateTickerPosition();
    }

    requestAnimationFrame(animateTicker);
  }

  newsWindow.addEventListener("mouseenter", () => {
    isHovering = true;
  });

  newsWindow.addEventListener("mouseleave", () => {
    isHovering = false;
  });

  newsWindow.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (groupWidth <= 0) return;

    isDragging = true;
    activePointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartOffset = tickerOffset;

    newsWindow.style.cursor = "grabbing";

    try {
      newsWindow.setPointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture may not be available in every browser.
    }
  });

  newsWindow.addEventListener("pointermove", event => {
    if (!isDragging || event.pointerId !== activePointerId) {
      return;
    }

    const distance = dragStartX - event.clientX;

    tickerOffset =
      (dragStartOffset + distance) % groupWidth;

    if (tickerOffset < 0) {
      tickerOffset += groupWidth;
    }

    updateTickerPosition();
  });

  function stopTickerDragging(event) {
    if (!isDragging) return;

    if (
      event &&
      activePointerId !== null &&
      event.pointerId !== activePointerId
    ) {
      return;
    }

    isDragging = false;
    activePointerId = null;
    newsWindow.style.cursor = "grab";
  }

  newsWindow.addEventListener("pointerup", stopTickerDragging);
  newsWindow.addEventListener("pointercancel", stopTickerDragging);
  newsWindow.addEventListener(
    "lostpointercapture",
    stopTickerDragging
  );

  // Recalculate width if the screen or text layout changes.
  window.addEventListener("resize", measureTicker);

  if ("ResizeObserver" in window) {
    const tickerObserver = new ResizeObserver(measureTicker);
    tickerObserver.observe(newsGroup);
  }

  // Wait for fonts and layout before measuring.
  window.addEventListener("load", measureTicker);
  measureTicker();

  requestAnimationFrame(animateTicker);
}


/* =====================================
   4. WORLD CLOCKS
===================================== */

const clockFormatters = new Map();

function updateWorldClocks() {
  document.querySelectorAll("[data-clock]").forEach(clock => {
    const timezone = clock.dataset.clock;

    try {
      if (!clockFormatters.has(timezone)) {
        clockFormatters.set(
          timezone,
          new Intl.DateTimeFormat("en", {
            timeZone: timezone,
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          })
        );
      }

      clock.textContent = clockFormatters
        .get(timezone)
        .format(new Date());

    } catch (error) {
      clock.textContent = "Unavailable";
    }
  });
}

updateWorldClocks();

// Refresh clocks periodically.
setInterval(updateWorldClocks, 15000);


/* =====================================
   5. CURRENCY CONVERTER
   Indicative daily exchange rates
===================================== */

const amountInput = document.querySelector("#currency-amount");
const fromSelect = document.querySelector("#currency-from");
const toSelect = document.querySelector("#currency-to");
const resultElement = document.querySelector("#currency-result");
const statusElement = document.querySelector("#currency-status");
const swapButton = document.querySelector("#currency-swap");

let currencyRates = null;
let currencyRateDate = "";

function setCurrencyStatus(message) {
  if (statusElement) {
    statusElement.textContent = message;
  }
}

function convertCurrency() {
  if (
    !amountInput ||
    !fromSelect ||
    !toSelect ||
    !resultElement
  ) {
    return;
  }

  if (!currencyRates) return;

  const amount = Number(amountInput.value);
  const from = fromSelect.value;
  const to = toSelect.value;

  if (!Number.isFinite(amount) || amount < 0) {
    resultElement.textContent = "Enter a valid amount";

    setCurrencyStatus(
      "Please enter an amount greater than or equal to zero."
    );

    return;
  }

  const fromRate = Number(currencyRates[from]);
  const toRate = Number(currencyRates[to]);

  if (
    !Number.isFinite(fromRate) ||
    !Number.isFinite(toRate) ||
    fromRate <= 0 ||
    toRate <= 0
  ) {
    resultElement.textContent = "Conversion unavailable";

    setCurrencyStatus(
      "The selected currency is currently unavailable."
    );

    return;
  }

  // Rates are based on USD.
  const converted = (amount / fromRate) * toRate;

  const formatted = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2
  }).format(converted);

  resultElement.textContent = `${formatted} ${to}`;

  setCurrencyStatus(
    `Indicative rates last updated: ${currencyRateDate}. Rates are not guaranteed transaction prices.`
  );
}


async function loadCurrencyRates() {
  if (!amountInput || !fromSelect || !toSelect) {
    return;
  }

  setCurrencyStatus("Loading exchange rates...");

  try {
    const response = await fetch(
      "https://open.er-api.com/v6/latest/USD",
      { cache: "default" }
    );

    if (!response.ok) {
      throw new Error("Exchange rate service unavailable");
    }

    const data = await response.json();

    if (
      data.result !== "success" ||
      !data.rates ||
      !data.rates.USD
    ) {
      throw new Error("Invalid exchange rate data");
    }

    currencyRates = data.rates;

    currencyRateDate =
      data.time_last_update_utc || "Date unavailable";

    convertCurrency();

  } catch (error) {
    currencyRates = null;

    if (resultElement) {
      resultElement.textContent = "Rates unavailable";
    }

    setCurrencyStatus(
      "Exchange rates could not be loaded. Please try again later."
    );
  }
}


// Recalculate when the amount or currencies change.
if (amountInput && fromSelect && toSelect) {
  amountInput.addEventListener("input", convertCurrency);
  fromSelect.addEventListener("change", convertCurrency);
  toSelect.addEventListener("change", convertCurrency);

  loadCurrencyRates();
}


// Swap From and To currencies.
if (swapButton && fromSelect && toSelect) {
  swapButton.addEventListener("click", () => {
    const previousFrom = fromSelect.value;

    fromSelect.value = toSelect.value;
    toSelect.value = previousFrom;

    convertCurrency();
  });
}

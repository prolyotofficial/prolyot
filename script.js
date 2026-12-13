
// MOBILE NAVIGATION
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
    });
  });
}

// AUTOMATIC COPYRIGHT YEAR
const yearElement = document.querySelector("#year");
if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

// WORLD CLOCK
function updateWorldClocks() {
  document.querySelectorAll("[data-clock]").forEach(clock => {
    const timezone = clock.dataset.clock;

    try {
      clock.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(new Date());
    } catch (error) {
      clock.textContent = "Unavailable";
    }
  });
}

updateWorldClocks();
setInterval(updateWorldClocks, 1000);

// CURRENCY CONVERTER
const amountInput = document.querySelector("#currency-amount");
const fromSelect = document.querySelector("#currency-from");
const toSelect = document.querySelector("#currency-to");
const resultElement = document.querySelector("#currency-result");
const statusElement = document.querySelector("#currency-status");

let currencyRates = null;
let currencyRateDate = "";

async function loadCurrencyRates() {
  try {
    statusElement.textContent = "Fetching the latest available rates...";

    const response = await fetch(
      "https://open-rates.currencyfreaks.com/rates",
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("Rate service unavailable");
    }

    const data = await response.json();

    if (!data.rates || !data.rates.INR || !data.rates.AED) {
      throw new Error("Currency data is incomplete");
    }

    currencyRates = data.rates;
    currencyRateDate = data.date || "Date unavailable";

    convertCurrency();
  } catch (error) {
    resultElement.textContent = "Rates unavailable";
    statusElement.textContent =
      "We couldn't load exchange rates. Please try again later.";
  }
}

function convertCurrency() {
  if (!currencyRates) return;

  const amount = Number(amountInput.value);
  const from = fromSelect.value;
  const to = toSelect.value;

  if (!Number.isFinite(amount) || amount < 0) {
    resultElement.textContent = "Enter a valid amount";
    statusElement.textContent = "Please enter an amount greater than or equal to zero.";
    return;
  }

  const fromRate = Number(currencyRates[from]);
  const toRate = Number(currencyRates[to]);

  if (!fromRate || !toRate) {
    resultElement.textContent = "Conversion unavailable";
    statusElement.textContent = "This currency is not currently available.";
    return;
  }

  // Rates are quoted against USD. Convert through USD.
  const converted = (amount / fromRate) * toRate;

  const formatted = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2
  }).format(converted);

  resultElement.textContent = `${formatted} ${to}`;

  statusElement.textContent =
    `Indicative rate data dated ${currencyRateDate}. Base currency: USD.`;
}

if (amountInput && fromSelect && toSelect) {
  amountInput.addEventListener("input", convertCurrency);
  fromSelect.addEventListener("change", convertCurrency);
  toSelect.addEventListener("change", convertCurrency);

  loadCurrencyRates();
}

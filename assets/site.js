"use strict";

document.body.classList.add("js");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
if (menuButton && navigation) {
  menuButton.hidden = false;
  const closeMenu = (restoreFocus = false) => {
    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.textContent = "Menu";
    if (restoreFocus) menuButton.focus();
  };
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    navigation.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.textContent = open ? "Close" : "Menu";
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menuButton.getAttribute("aria-expanded") === "true"
    )
      closeMenu(true);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  matchMedia("(min-width: 761px)").addEventListener("change", () =>
    closeMenu(),
  );
}

const filterBar = document.querySelector(".filters");
const gameGrid = document.querySelector(".game-grid");
const moreButton = document.querySelector("#more-games");
if (filterBar && gameGrid && moreButton) {
  filterBar.hidden = false;
  const cards = [...gameGrid.querySelectorAll(".game-card")];
  let category = "all";
  let expanded = false;
  const updateGames = () => {
    const matching = cards.filter(
      (card) => category === "all" || card.dataset.category === category,
    );
    for (const card of cards)
      card.hidden =
        !matching.includes(card) ||
        (category === "all" && !expanded && cards.indexOf(card) >= 5);
    moreButton.hidden = category !== "all" || expanded;
    gameGrid.classList.toggle("filtered", category !== "all");
    document.querySelector("#game-count").textContent =
      `${matching.filter((card) => !card.hidden).length} of ${matching.length} games`;
  };
  filterBar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    category = button.dataset.filter;
    for (const filter of filterBar.querySelectorAll("button"))
      filter.setAttribute("aria-pressed", String(filter === button));
    updateGames();
  });
  moreButton.addEventListener("click", () => {
    expanded = true;
    updateGames();
    cards[5]?.focus({ preventScroll: true });
    cards[5]?.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
  updateGames();
}

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.12 },
  );
  document
    .querySelectorAll(".reveal")
    .forEach((element) => observer.observe(element));
}

const statsElements = [...document.querySelectorAll("[data-game-stat]")];
if (statsElements.length) {
  const number = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  let pending = false;
  const resetStats = () => {
    for (const element of statsElements) element.textContent = "Free to play";
    const total = document.querySelector("#live-total");
    if (total) total.textContent = "Find your next favorite.";
  };
  const loadStats = async () => {
    if (pending || document.hidden) return;
    pending = true;
    try {
      const response = await fetch("/api/roblox-stats", {
        signal: AbortSignal.timeout(6500),
        credentials: "omit",
      });
      if (!response.ok) throw new Error("Stats unavailable");
      const data = await response.json();
      const games = data?.games;
      if (!games || typeof games !== "object")
        throw new Error("Stats unavailable");
      resetStats();
      for (const element of statsElements) {
        const game = games[element.dataset.gameStat];
        if (Number.isSafeInteger(game?.visits) && game.visits >= 0)
          element.textContent = `${number.format(game.visits)} visits`;
      }
      const available = Object.values(games).filter(
        (game) => Number.isSafeInteger(game?.playing) && game.playing >= 0,
      );
      const total = available.reduce((sum, game) => sum + game.playing, 0);
      if (total > 0)
        document.querySelector("#live-total").textContent =
          `${number.format(total)} playing across our Roblox worlds`;
    } catch {
      resetStats();
    } finally {
      pending = false;
    }
  };
  if ("IntersectionObserver" in window) {
    const statsObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadStats();
          statsObserver.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    statsObserver.observe(gameGrid);
  } else loadStats();
  let timer;
  const schedule = () => {
    clearInterval(timer);
    if (!document.hidden) timer = setInterval(loadStats, 120000);
  };
  document.addEventListener("visibilitychange", () => {
    schedule();
    if (!document.hidden) loadStats();
  });
  schedule();
}

const imageDialog = document.querySelector("#image-dialog");
if (imageDialog && typeof imageDialog.showModal === "function") {
  let opener;
  document.querySelectorAll(".screenshot").forEach((link) =>
    link.addEventListener("click", (event) => {
      event.preventDefault();
      opener = link;
      imageDialog.querySelector("img").src = link.href;
      imageDialog.querySelector("img").alt = link.querySelector("img").alt;
      imageDialog.querySelector("p").textContent =
        link.querySelector("img").alt;
      imageDialog.showModal();
    }),
  );
  imageDialog
    .querySelector(".dialog-close")
    .addEventListener("click", () => imageDialog.close());
  imageDialog.addEventListener("click", (event) => {
    if (event.target === imageDialog) imageDialog.close();
  });
  imageDialog.addEventListener("close", () => opener?.focus());
}

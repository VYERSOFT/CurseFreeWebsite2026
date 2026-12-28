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
if (filterBar && gameGrid) {
  filterBar.hidden = false;
  const cards = [...gameGrid.querySelectorAll(".game-card")];
  let category = "all";
  const updateGames = () => {
    const matching = cards.filter(
      (card) => category === "all" || card.dataset.category === category,
    );
    for (const card of cards) card.hidden = !matching.includes(card);
    gameGrid.classList.toggle("filtered", category !== "all");
    document.querySelector("#game-count").textContent =
      category === "all"
        ? `All ${cards.length} games · Free to play`
        : `${matching.length} ${matching.length === 1 ? "game" : "games"} · Free to play`;
  };
  filterBar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    category = button.dataset.filter;
    for (const filter of filterBar.querySelectorAll("button"))
      filter.setAttribute("aria-pressed", String(filter === button));
    updateGames();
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
  const screenshots = [...document.querySelectorAll(".screenshot")];
  const image = imageDialog.querySelector("img");
  const caption = imageDialog.querySelector("#dialog-caption");
  const count = imageDialog.querySelector(".dialog-count");
  let current = 0;
  let opener;
  const showImage = (index) => {
    current = (index + screenshots.length) % screenshots.length;
    const link = screenshots[current];
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    caption.textContent = image.alt;
    count.textContent = `${current + 1} of ${screenshots.length}`;
  };
  screenshots.forEach((link, index) =>
    link.addEventListener("click", (event) => {
      event.preventDefault();
      opener = link;
      showImage(index);
      imageDialog.showModal();
    }),
  );
  imageDialog
    .querySelector(".dialog-previous")
    .addEventListener("click", () => showImage(current - 1));
  imageDialog
    .querySelector(".dialog-next")
    .addEventListener("click", () => showImage(current + 1));
  imageDialog.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const destinations = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: screenshots.length - 1,
    };
    if (Object.hasOwn(destinations, event.key)) {
      event.preventDefault();
      showImage(destinations[event.key]);
    }
  });
  let gesture;
  image.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.pointerType === "mouse") return;
    gesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  image.addEventListener("pointerup", (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
      showImage(current + (dx < 0 ? 1 : -1));
  });
  image.addEventListener("pointercancel", () => {
    gesture = null;
  });
  imageDialog
    .querySelector(".dialog-close")
    .addEventListener("click", () => imageDialog.close());
  imageDialog.addEventListener("click", (event) => {
    if (event.target !== imageDialog) return;
    const bounds = imageDialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      imageDialog.close();
  });
  imageDialog.addEventListener("close", () => {
    gesture = null;
    opener?.focus({ preventScroll: true });
  });
}

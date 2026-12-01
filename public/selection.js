(() => {
  const shell = document.querySelector(".app-shell");
  const chooseSnake = document.getElementById("choose-snake");
  if (!shell || !chooseSnake) return;
  chooseSnake.addEventListener("click", () => {
    shell.classList.add("game-selected");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
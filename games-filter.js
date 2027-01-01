const form = document.querySelector("#game-filters");
const rows = [...document.querySelectorAll("[data-game]")];
const groups = [...document.querySelectorAll("[data-game-group]")];
const count = document.querySelector("#game-count");

if (form) {
  form.hidden = false;
  const apply = () => {
    const query = form.q.value.trim().toLowerCase();
    let shown = 0;
    for (const row of rows) {
      const visible = (!query || row.dataset.name.includes(query))
        && ["system", "board", "result"].every((key) => !form[key].value || row.dataset[key] === form[key].value);
      row.hidden = !visible;
      if (visible) shown += 1;
    }
    for (const group of groups) {
      group.hidden = ![...group.querySelectorAll("[data-game]")].some((row) => !row.hidden);
    }
    count.textContent = shown === 0 ? "No tests match these filters." : `${shown} ${shown === 1 ? "test" : "tests"}`;
  };
  form.addEventListener("input", apply);
  form.addEventListener("change", apply);
  apply();
}

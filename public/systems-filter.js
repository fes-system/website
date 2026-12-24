const form = document.querySelector("#system-filters");
const cards = [...document.querySelectorAll("[data-system-card]")];
const count = document.querySelector("#filter-count");

if (form) {
  form.hidden = false;
  const apply = () => {
    const query = form.q.value.trim().toLowerCase();
    const board = form.board.value;
    const status = form.status.value;
    const type = form.type.value;
    let shown = 0;
    for (const card of cards) {
      const pairs = card.dataset.pairs.split("|").map((pair) => {
        const [pairBoard, pairStatus] = pair.split(":");
        return { board: pairBoard, status: pairStatus };
      });
      const boardOk = !board || pairs.some((pair) => pair.board === board);
      const statusOk = !status || pairs.some((pair) => pair.status === status && (!board || pair.board === board));
      const typeOk = !type || card.dataset.type === type;
      const nameOk = !query || card.dataset.name.includes(query);
      const visible = boardOk && statusOk && typeOk && nameOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    if (count) {
      count.textContent = shown === 0
        ? "No systems match these filters."
        : `${shown} ${shown === 1 ? "system" : "systems"}`;
    }
  };
  form.addEventListener("input", apply);
  form.addEventListener("change", apply);
}

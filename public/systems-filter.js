const form = document.querySelector("#system-filters");
const systems = [...document.querySelectorAll("[data-system]")];
const groups = [...document.querySelectorAll("[data-browse-group]")];
const count = document.querySelector("#filter-count");

if (form) {
  form.hidden = false;
  const apply = () => {
    const query = form.q.value.trim().toLowerCase();
    const board = form.board.value;
    const status = form.status.value;
    const type = form.type.value;
    let shown = 0;
    for (const card of systems) {
      const pairs = card.dataset.pairs.split("|").filter(Boolean).map((pair) => {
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
    for (const group of groups) {
      const any = [...group.querySelectorAll("[data-system]")].some((card) => !card.hidden);
      group.hidden = !any;
    }
    for (const link of document.querySelectorAll("[data-jump]")) {
      const target = document.getElementById(link.dataset.jump);
      link.hidden = !target || target.hidden;
    }
    for (const row of document.querySelectorAll("[data-jump-group]")) {
      const typeHref = row.querySelector("a:not([data-jump])")?.getAttribute("href") || "";
      const typeSection = document.getElementById(typeHref.slice(1));
      row.hidden = !typeSection || typeSection.hidden;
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

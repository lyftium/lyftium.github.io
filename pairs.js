// Columns after ID and label count come in pairs of matched and unmatched predictions.
(() => {
  const root = document.querySelector("#per-image");
  const select = root.querySelector("select");
  const bars = root.querySelector(".buckets");
  const summary = root.querySelector("output");
  const body = root.querySelector("tbody");
  const next = root.querySelector(".next-image");
  const title = root.querySelector("caption");
  let group = [], at = 0;

  function inspect() {
    const row = group[at];
    title.textContent = `COCO #${row[0]} · ${row[1]} labelled · ${at + 1} of ${group.length} in this group`;
    body.replaceChildren(...["FP32", "Mixed INT8", "Full INT8"].map((name, i) => {
      const tr = document.createElement("tr");
      const index = 2 + i * 2;
      [name, row[index], row[index + 1], row[1] - row[index]].forEach((value, j) => {
        const cell = document.createElement(j ? "td" : "th");
        if (!j) cell.scope = "row";
        cell.textContent = value;
        tr.appendChild(cell);
      });
      return tr;
    }));
    next.disabled = group.length === 1;
  }

  function choose(button, bucket) {
    Array.from(bars.children).forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    group = bucket;
    at = 0;
    inspect();
  }

  function update() {
    const col = Number(select.value);
    const delta = r => r[col] - r[2];
    const sorted = pairedCounts.slice().sort((a,b) => delta(a) - delta(b) || a[0] - b[0]);
    const groups = [sorted.filter(r => delta(r) < 0), sorted.filter(r => !delta(r)),
      sorted.filter(r => delta(r) > 0).reverse()];
    const difference = sorted.reduce((total,r) => total + delta(r), 0);
    summary.textContent = `${Math.abs(difference)} ${difference < 0 ? "fewer" : "more"} matches across ${sorted.length} images`;
    bars.replaceChildren();
    groups.forEach((bucket,i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${bucket.length} ${["images with fewer matches", "images with the same count", "images with more matches"][i]}`;
      b.disabled = !bucket.length;
      b.style.setProperty("--width", (100 * bucket.length / sorted.length) + "%");
      b.addEventListener("click", () => choose(b,bucket));
      bars.appendChild(b);
    });
    choose(bars.firstElementChild, groups[0]);
  }

  next.addEventListener("click", () => { at = (at + 1) % group.length; inspect(); });
  select.addEventListener("change", update);
  update();
  root.querySelector(".pair-grid").hidden = false;
})();

const lab = document.getElementById("yuma-lab");
const slider = lab.querySelector("#stake-c");
const carry = lab.querySelector("#carry-bonds");
const presets = lab.querySelectorAll("button");

function sum(values) {
  return values.reduce((a, b) => a + b, 0);
}

function normalize(values) {
  const total = sum(values);
  return values.map((x) => x / total);
}

// 每列只有两个候选分数。占比按整数百分点调节，50% 已超过 32767/65535。
function roundInputs(percent) {
  const stake = [(70 - percent) / 100, 0.3, percent / 100];
  const capA = percent >= 50 ? 0.9 : 0.2;
  const capB = percent <= 50 ? 0.8 : 0.1;
  const columns = [
    [0.2, 0.2, capA],
    [capB, capB, 0.1],
  ];
  const weighted = columns.map((col) => col.map((x, i) => x * stake[i]));
  return {
    stake,
    capA,
    capB,
    incentive: normalize(weighted.map(sum)),
    classic: weighted.map(normalize),
    modern: columns,
  };
}

function blend(current, old) {
  return current.map((col, j) => normalize(col.map((x, i) => 0.1 * x + 0.9 * (old?.[j][i] ?? 0))));
}

function draw(id, names, values) {
  const bar = document.createElement("div");
  bar.className = "segments";
  bar.setAttribute("aria-hidden", "true");
  const legend = document.createElement("div");
  legend.className = "legend";
  values.forEach((value, i) => {
    const segment = document.createElement("i");
    segment.style.flex = value;
    bar.append(segment);
    const label = document.createElement("span");
    label.textContent = names[i] + " " + (100 * value).toFixed(2) + "%";
    legend.append(label);
  });
  lab.querySelector(id).replaceChildren(bar, legend);
}

function update() {
  const percent = slider.valueAsNumber;
  const { stake, capA, capB, incentive, classic, modern } = roundInputs(percent);
  const old = carry.checked ? roundInputs(20) : null;
  const scores = (columns) =>
    stake.map((_, i) => sum(columns.map((col, j) => col[i] * incentive[j])));
  const yc2 = scores(blend(classic, old?.classic));
  const yc3 = scores(blend(modern, old?.modern)).map((x, i) => x * stake[i]);

  lab.querySelector("#stake-value").value = percent + "%";
  lab.querySelector("#caps").textContent =
    `质押比 ${70 - percent} / 30 / ${percent}　共识上限 A ${capA}、B ${capB}`;
  for (const button of presets) {
    button.setAttribute("aria-pressed", String(button.value === slider.value));
  }
  draw("#miners", "AB", incentive);
  draw("#classic", "甲乙丙", normalize(yc2));
  draw("#modern", "甲乙丙", normalize(yc3));
}

for (const button of presets) {
  button.addEventListener("click", () => {
    slider.value = button.value;
    update();
  });
}
lab.addEventListener("input", update);
update();
lab.hidden = false;

"use strict";

const state = {
  nodes: [
    { id: 1, x: 0, y: 0, fixX: true, fixY: true },
    { id: 2, x: 0, y: 1000, fixX: true, fixY: true },
    { id: 3, x: 1000, y: 0, fixX: false, fixY: false },
    { id: 4, x: 1000, y: 1000, fixX: false, fixY: false },
    { id: 5, x: 2000, y: 0, fixX: false, fixY: false },
    { id: 6, x: 2000, y: 1000, fixX: false, fixY: false },
    { id: 7, x: 3000, y: 0, fixX: false, fixY: false }
  ],
  bars: [
    { from: 3, to: 1, area: 2827, E: 210000 },
    { from: 3, to: 2, area: 2827, E: 210000 },
    { from: 2, to: 4, area: 2827, E: 210000 },
    { from: 3, to: 4, area: 2827, E: 210000 },
    { from: 3, to: 5, area: 2827, E: 210000 },
    { from: 4, to: 5, area: 2827, E: 210000 },
    { from: 4, to: 6, area: 2827, E: 210000 },
    { from: 5, to: 6, area: 2827, E: 210000 },
    { from: 5, to: 7, area: 2827, E: 210000 },
    { from: 6, to: 7, area: 2827, E: 210000 }
  ],
  loads: [{ node: 7, fx: 0, fy: -30000 }],
  result: null
};

const $ = (selector) => document.querySelector(selector);
const nodesBody = $("#nodes-body");
const barsBody = $("#bars-body");
const loadsBody = $("#loads-body");
const numberFormat = new Intl.NumberFormat("sl-SI", { maximumFractionDigits: 3 });
const preciseFormat = new Intl.NumberFormat("sl-SI", { maximumFractionDigits: 6 });

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function numberInput(value, field, min = "") {
  return `<input type="number" step="any" ${min ? `min="${min}"` : ""} value="${esc(value)}" data-field="${field}" aria-label="${field}">`;
}

function nodeOptions(selected) {
  return state.nodes.map((node) =>
    `<option value="${node.id}" ${node.id === Number(selected) ? "selected" : ""}>V${node.id}</option>`
  ).join("");
}

function renderTables() {
  nodesBody.innerHTML = state.nodes.map((node, index) => `
    <tr data-index="${index}">
      <td>V${node.id}</td>
      <td>${numberInput(node.x, "x")}</td>
      <td>${numberInput(node.y, "y")}</td>
      <td class="support-cell"><input type="checkbox" data-field="fixX" aria-label="Podpora x za vozlišče ${node.id}" ${node.fixX ? "checked" : ""}></td>
      <td class="support-cell"><input type="checkbox" data-field="fixY" aria-label="Podpora y za vozlišče ${node.id}" ${node.fixY ? "checked" : ""}></td>
      <td><button class="delete-row" type="button" data-action="delete-node" aria-label="Izbriši vozlišče ${node.id}">×</button></td>
    </tr>`).join("");

  barsBody.innerHTML = state.bars.map((bar, index) => `
    <tr data-index="${index}">
      <td>P${index + 1}</td>
      <td><select data-field="from" aria-label="Začetno vozlišče palice ${index + 1}">${nodeOptions(bar.from)}</select></td>
      <td><select data-field="to" aria-label="Končno vozlišče palice ${index + 1}">${nodeOptions(bar.to)}</select></td>
      <td>${numberInput(bar.area, "area", "0")}</td>
      <td>${numberInput(bar.E, "E", "0")}</td>
      <td><button class="delete-row" type="button" data-action="delete-bar" aria-label="Izbriši palico ${index + 1}">×</button></td>
    </tr>`).join("");

  loadsBody.innerHTML = state.loads.map((load, index) => `
    <tr data-index="${index}">
      <td><select data-field="node" aria-label="Vozlišče sile">${nodeOptions(load.node)}</select></td>
      <td>${numberInput(load.fx, "fx")}</td>
      <td>${numberInput(load.fy, "fy")}</td>
      <td><button class="delete-row" type="button" data-action="delete-load" aria-label="Izbriši silo">×</button></td>
    </tr>`).join("");
}

function clearResult() {
  state.result = null;
  $("#results").hidden = true;
  $("#message").hidden = true;
  $("#graph-empty").hidden = false;
  drawGraph();
}

function syncTable(event, collection, redraw = false) {
  const field = event.target.dataset.field;
  if (!field) return;
  const row = event.target.closest("tr");
  if (!row) return;
  const item = state[collection][Number(row.dataset.index)];
  if (!item) return;
  item[field] = event.target.type === "checkbox"
    ? event.target.checked
    : event.target.value === "" ? "" : Number(event.target.value);
  if (redraw) renderTables();
  clearResult();
}

nodesBody.addEventListener("input", (event) => syncTable(event, "nodes"));
nodesBody.addEventListener("change", (event) => syncTable(event, "nodes", true));
barsBody.addEventListener("input", (event) => syncTable(event, "bars"));
barsBody.addEventListener("change", (event) => syncTable(event, "bars", true));
loadsBody.addEventListener("input", (event) => syncTable(event, "loads"));
loadsBody.addEventListener("change", (event) => syncTable(event, "loads", true));

function deleteRow(event, collection, action) {
  const button = event.target.closest(`[data-action="${action}"]`);
  if (!button) return;
  const index = Number(button.closest("tr").dataset.index);
  const deletedNode = collection === "nodes" ? state.nodes[index].id : null;
  state[collection].splice(index, 1);
  if (deletedNode !== null) {
    state.bars = state.bars.filter((bar) => bar.from !== deletedNode && bar.to !== deletedNode);
    state.loads = state.loads.filter((load) => load.node !== deletedNode);
  }
  renderTables();
  clearResult();
}

nodesBody.addEventListener("click", (event) => deleteRow(event, "nodes", "delete-node"));
barsBody.addEventListener("click", (event) => deleteRow(event, "bars", "delete-bar"));
loadsBody.addEventListener("click", (event) => deleteRow(event, "loads", "delete-load"));

$("#add-node").addEventListener("click", () => {
  const nextId = state.nodes.reduce((max, node) => Math.max(max, node.id), 0) + 1;
  const x = state.nodes.length ? Math.max(...state.nodes.map((node) => node.x)) + 1000 : 0;
  state.nodes.push({ id: nextId, x, y: 0, fixX: false, fixY: false });
  renderTables();
  clearResult();
});

$("#add-bar").addEventListener("click", () => {
  if (state.nodes.length < 2) {
    showMessage("Za dodajanje palice sta potrebni vsaj dve vozlišči.", "error");
    return;
  }
  state.bars.push({ from: state.nodes[0].id, to: state.nodes[1].id, area: 1000, E: 210000 });
  renderTables();
  clearResult();
});

$("#add-load").addEventListener("click", () => {
  if (!state.nodes.length) {
    showMessage("Najprej dodaj vozlišče, na katero bo delovala sila.", "error");
    return;
  }
  state.loads.push({ node: state.nodes[state.nodes.length - 1].id, fx: 0, fy: -1000 });
  renderTables();
  clearResult();
});

$("#scale-factor").addEventListener("input", () => {
  if (state.result) drawGraph();
});

function showMessage(text, kind) {
  const message = $("#message");
  message.textContent = text;
  message.className = `message ${kind}`;
  message.hidden = false;
}

function validateInput() {
  if (state.nodes.length < 2) throw new Error("Paličje mora imeti vsaj dve vozlišči.");
  if (!state.bars.length) throw new Error("Dodaj vsaj eno palico.");
  const ids = new Set(state.nodes.map((node) => node.id));
  const dofs = [];
  state.nodes.forEach((node) => {
    if (![node.x, node.y].every(Number.isFinite)) throw new Error(`Koordinati vozlišča V${node.id} morata biti števili.`);
    if (!node.fixX) dofs.push({ node: node.id, axis: 0 });
    if (!node.fixY) dofs.push({ node: node.id, axis: 1 });
  });
  state.bars.forEach((bar, index) => {
    if (!ids.has(bar.from) || !ids.has(bar.to)) throw new Error(`Palica P${index + 1} se sklicuje na neobstoječe vozlišče.`);
    if (bar.from === bar.to) throw new Error(`Palica P${index + 1} mora povezovati različni vozlišči.`);
    if (!(Number.isFinite(bar.area) && bar.area > 0 && Number.isFinite(bar.E) && bar.E > 0)) {
      throw new Error(`Palica P${index + 1}: presek A in modul E morata biti pozitivni števili.`);
    }
    const from = state.nodes.find((node) => node.id === bar.from);
    const to = state.nodes.find((node) => node.id === bar.to);
    if (Math.hypot(to.x - from.x, to.y - from.y) <= 1e-12) {
      throw new Error(`Palica P${index + 1} ima ničelno začetno dolžino.`);
    }
  });
  state.loads.forEach((load) => {
    if (!ids.has(load.node) || ![load.fx, load.fy].every(Number.isFinite)) {
      throw new Error("Vsaka sila mora imeti veljavno izbrano vozlišče ter številski komponenti Fx in Fy.");
    }
  });
  const fixedCount = state.nodes.reduce((sum, node) => sum + Number(node.fixX) + Number(node.fixY), 0);
  if (state.bars.length + fixedCount !== state.nodes.length * 2) {
    throw new Error(`Sistem ni statično določen: število palic (${state.bars.length}) + podprtih smeri (${fixedCount}) mora biti enako 2 × število vozlišč (${state.nodes.length * 2}).`);
  }
  if (dofs.length !== state.bars.length) throw new Error("Število prostih pomikov se ne ujema s številom palic.");
  return dofs;
}

function solveLinear(matrix, vector) {
  const n = vector.length;
  if (matrix.length !== n || matrix.some((row) => row.length !== n)) {
    throw new Error("Sistem enačb ni kvadraten.");
  }
  const a = matrix.map((row, i) => [...row, vector[i]]);
  const scale = Math.max(1, ...a.flat().map(Math.abs));
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12 * scale) {
      throw new Error("Sistem je singularen ali paličje ni geometrijsko stabilno. Preveri geometrijo, povezave in podpore.");
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    for (let j = col; j <= n; j += 1) a[col][j] /= divisor;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = col; j <= n; j += 1) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map((row) => row[n]);
}

function buildModel() {
  const dofs = validateInput();
  const nodeIndex = new Map(state.nodes.map((node, index) => [node.id, index]));
  const supportDofs = [];
  state.nodes.forEach((node) => {
    if (node.fixX) supportDofs.push({ node: node.id, axis: 0 });
    if (node.fixY) supportDofs.push({ node: node.id, axis: 1 });
  });
  const equationCount = state.nodes.length * 2;
  const unknownCount = state.bars.length + supportDofs.length;
  if (unknownCount !== equationCount) throw new Error("Število neznank in enačb ravnovesja se ne ujema.");
  const matrix = Array.from({ length: equationCount }, () => Array(unknownCount).fill(0));
  const rhs = Array(equationCount).fill(0);
  const initial = state.nodes.map((node) => [node.x, node.y]);
  const lengths = [];

  state.loads.forEach((load) => {
    const index = nodeIndex.get(load.node) * 2;
    rhs[index] -= load.fx;
    rhs[index + 1] -= load.fy;
  });
  state.bars.forEach((bar, index) => {
    const fromIndex = nodeIndex.get(bar.from);
    const toIndex = nodeIndex.get(bar.to);
    const dx = initial[toIndex][0] - initial[fromIndex][0];
    const dy = initial[toIndex][1] - initial[fromIndex][1];
    const length = Math.hypot(dx, dy);
    const ux = dx / length;
    const uy = dy / length;
    matrix[fromIndex * 2][index] = ux;
    matrix[fromIndex * 2 + 1][index] = uy;
    matrix[toIndex * 2][index] = -ux;
    matrix[toIndex * 2 + 1][index] = -uy;
    lengths.push(length);
  });
  supportDofs.forEach((dof, index) => {
    matrix[nodeIndex.get(dof.node) * 2 + dof.axis][state.bars.length + index] = 1;
  });
  const solution = solveLinear(matrix, rhs);
  const forces = solution.slice(0, state.bars.length);
  const reactions = new Map();
  supportDofs.forEach((dof, index) => {
    const reaction = reactions.get(dof.node) || [0, 0];
    reaction[dof.axis] = solution[state.bars.length + index];
    reactions.set(dof.node, reaction);
  });
  const targetLengths = state.bars.map((bar, index) => {
    const strain = forces[index] / (bar.E * bar.area);
    if (!(1 + strain > 0)) throw new Error(`Palica P${index + 1} bi se po izračunu skrčila na ničelno ali negativno dolžino.`);
    return lengths[index] * (1 + strain);
  });
  return { dofs, nodeIndex, initial, lengths, targetLengths, forces, reactions };
}

function residualAt(values, model) {
  const coordinates = model.initial.map((point) => [...point]);
  model.dofs.forEach((dof, index) => { coordinates[model.nodeIndex.get(dof.node)][dof.axis] = values[index]; });
  return state.bars.map((bar, index) => {
    const from = coordinates[model.nodeIndex.get(bar.from)];
    const to = coordinates[model.nodeIndex.get(bar.to)];
    return (Math.hypot(to[0] - from[0], to[1] - from[1]) - model.targetLengths[index]) / model.lengths[index];
  });
}

function solveNonlinear(model) {
  const values = model.dofs.map((dof) => model.initial[model.nodeIndex.get(dof.node)][dof.axis]);
  let residual = residualAt(values, model);
  const norm = (vector) => Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  let error = norm(residual);
  const geometryScale = Math.max(1, ...model.lengths);
  for (let iteration = 0; iteration < 60; iteration += 1) {
    if (error < 1e-10) return { values, iterations: iteration, error };
    const jacobian = state.bars.map(() => Array(model.dofs.length).fill(0));
    for (let col = 0; col < model.dofs.length; col += 1) {
      const step = 1e-6 * Math.max(geometryScale, Math.abs(values[col]));
      const shifted = [...values];
      shifted[col] += step;
      const next = residualAt(shifted, model);
      for (let row = 0; row < next.length; row += 1) jacobian[row][col] = (next[row] - residual[row]) / step;
    }
    let direction;
    try {
      direction = solveLinear(jacobian, residual.map((value) => -value));
    } catch {
      throw new Error("Newtonova metoda je naletela na singularen Jacobijev sistem. Preveri začetno obliko, povezave in podpore.");
    }
    let accepted = false;
    for (let damping = 1; damping >= 1 / 4096; damping /= 2) {
      const candidate = values.map((value, index) => value + damping * direction[index]);
      const candidateResidual = residualAt(candidate, model);
      const candidateError = norm(candidateResidual);
      if (Number.isFinite(candidateError) && candidateError < error) {
        for (let i = 0; i < values.length; i += 1) values[i] = candidate[i];
        residual = candidateResidual;
        error = candidateError;
        accepted = true;
        break;
      }
    }
    if (!accepted) throw new Error("Newtonova metoda ni našla izboljšane rešitve. Začni z manjšo obtežbo ali preveri stabilnost paličja.");
  }
  throw new Error(`Newtonova metoda v 60 iteracijah ni konvergirala (ostanek ${error.toExponential(2)}).`);
}

function finishCoordinates(model, nonlinear) {
  const coordinates = model.initial.map((point) => [...point]);
  model.dofs.forEach((dof, index) => { coordinates[model.nodeIndex.get(dof.node)][dof.axis] = nonlinear.values[index]; });
  return coordinates;
}

function format(value) {
  return numberFormat.format(value);
}

function displayResults(model, nonlinear, deformed) {
  $("#bar-results").innerHTML = state.bars.map((bar, index) => {
    const force = model.forces[index];
    const extension = model.targetLengths[index] - model.lengths[index];
    const stateName = Math.abs(force) < 1e-7 ? "Brez sile" : force > 0 ? "Nateg" : "Tlak";
    const className = force > 1e-7 ? "force-tension" : force < -1e-7 ? "force-compression" : "";
    return `<tr><td>P${index + 1}</td><td class="${className}">${format(force)}</td><td class="${className}">${stateName}</td><td>${preciseFormat.format(extension)}</td></tr>`;
  }).join("");

  const supportNodes = state.nodes.filter((node) => model.reactions.has(node.id));
  $("#reaction-results").innerHTML = supportNodes.map((node) => {
    const reaction = model.reactions.get(node.id);
    return `<tr><td>V${node.id}</td><td>${format(reaction[0])}</td><td>${format(reaction[1])}</td></tr>`;
  }).join("");

  const maxDisplacement = Math.max(...deformed.map((point, index) => Math.hypot(
    point[0] - model.initial[index][0], point[1] - model.initial[index][1]
  )));
  const maxForce = Math.max(...model.forces.map(Math.abs));
  $("#result-summary").innerHTML = `
    <div class="summary-item"><span>NAJVEČJA SILA V PALICI</span><strong>${format(maxForce)} N</strong></div>
    <div class="summary-item"><span>NAJVEČJI POMIK</span><strong>${preciseFormat.format(maxDisplacement)} mm</strong></div>
    <div class="summary-item"><span>PREOSTANEK SISTEMA</span><strong>${nonlinear.error.toExponential(2)}</strong></div>`;
  $("#iteration-count").textContent = `Newton · ${nonlinear.iterations} iteracij`;
  $("#results").hidden = false;
  $("#graph-empty").hidden = true;
}

function solve() {
  $("#message").hidden = true;
  try {
    const model = buildModel();
    const nonlinear = solveNonlinear(model);
    const deformed = finishCoordinates(model, nonlinear);
    state.result = { model, nonlinear, deformed };
    displayResults(model, nonlinear, deformed);
    showMessage("Izračun je konvergiral. Deformirana oblika je prikazana s trenutno izbrano povečavo.", "success");
    drawGraph();
  } catch (error) {
    state.result = null;
    $("#results").hidden = true;
    $("#graph-empty").hidden = false;
    drawGraph();
    showMessage(error.message || "Izračuna ni bilo mogoče dokončati.", "error");
  }
}

function drawGraph() {
  const canvas = $("#truss-graph");
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);
  if (!state.result || !state.nodes.length) return;

  const { model, deformed } = state.result;
  const scaleFactor = Math.max(1, Number($("#scale-factor").value) || 1);
  const displayPoints = model.initial.map((point, index) => [
    point[0] + (deformed[index][0] - point[0]) * scaleFactor,
    point[1] + (deformed[index][1] - point[1]) * scaleFactor
  ]);
  const allPoints = model.initial.concat(displayPoints);
  let minX = Math.min(...allPoints.map((point) => point[0]));
  let maxX = Math.max(...allPoints.map((point) => point[0]));
  let minY = Math.min(...allPoints.map((point) => point[1]));
  let maxY = Math.max(...allPoints.map((point) => point[1]));
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const padding = 48;
  const zoom = Math.min((rect.width - 2 * padding) / spanX, (rect.height - 2 * padding) / spanY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const screen = (point) => [
    rect.width / 2 + (point[0] - centerX) * zoom,
    rect.height / 2 - (point[1] - centerY) * zoom
  ];

  const drawMember = (a, b, color, width, dash) => {
    const p1 = screen(a);
    const p2 = screen(b);
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);
  };

  state.bars.forEach((bar, index) => {
    const from = model.nodeIndex.get(bar.from);
    const to = model.nodeIndex.get(bar.to);
    drawMember(model.initial[from], model.initial[to], "#9aa7b4", 1.5, [5, 4]);
    const force = model.forces[index];
    const color = force > 1e-7 ? "#dc5d59" : force < -1e-7 ? "#3479c7" : "#8997a5";
    drawMember(displayPoints[from], displayPoints[to], color, 2.2);
    const p1 = screen(displayPoints[from]);
    const p2 = screen(displayPoints[to]);
    const center = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > 50) {
      ctx.font = "10px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = color;
      ctx.fillText(`P${index + 1} ${format(force)} N`, center[0], center[1] - 4);
    }
  });

  state.loads.forEach((load) => {
    const index = model.nodeIndex.get(load.node);
    const point = screen(displayPoints[index]);
    const length = Math.hypot(load.fx, load.fy);
    if (length === 0) return;
    const dx = load.fx / length;
    const dy = -load.fy / length;
    const start = [point[0] - dx * 40, point[1] - dy * 40];
    const end = [point[0] - dx * 9, point[1] - dy * 9];
    ctx.beginPath();
    ctx.moveTo(start[0], start[1]);
    ctx.lineTo(end[0], end[1]);
    ctx.strokeStyle = "#e19c47";
    ctx.lineWidth = 2;
    ctx.stroke();
    const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
    ctx.beginPath();
    ctx.moveTo(end[0], end[1]);
    ctx.lineTo(end[0] - 7 * Math.cos(angle - .45), end[1] - 7 * Math.sin(angle - .45));
    ctx.lineTo(end[0] - 7 * Math.cos(angle + .45), end[1] - 7 * Math.sin(angle + .45));
    ctx.closePath();
    ctx.fillStyle = "#e19c47";
    ctx.fill();
    ctx.font = "10px 'DM Mono', monospace";
    ctx.fillText(`${format(length)} N`, start[0] + 4, start[1] - 5);
  });

  model.initial.forEach((point, index) => {
    const original = screen(point);
    const displaced = screen(displayPoints[index]);
    const node = state.nodes[index];
    ctx.beginPath();
    ctx.arc(original[0], original[1], 3, 0, 2 * Math.PI);
    ctx.fillStyle = "#8c99a7";
    ctx.fill();
    if (node.fixX || node.fixY) {
      ctx.fillStyle = "#56738d";
      ctx.fillRect(displaced[0] - 4, displaced[1] + 5, 8, 3);
    }
    ctx.beginPath();
    ctx.arc(displaced[0], displaced[1], 4, 0, 2 * Math.PI);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1668d8";
    ctx.stroke();
    ctx.font = "10px 'DM Mono', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#40586d";
    ctx.fillText(`V${node.id}`, displaced[0] + 6, displaced[1] - 4);
  });
}

renderTables();
$("#solve").addEventListener("click", solve);
window.addEventListener("resize", drawGraph);
solve();

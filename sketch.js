let angle = 0;

// =====================
// データ
// =====================
let dotmap = [];
let dot_num_x = 50;
let dot_num_y = 50;

let dot_width;
let dot_height;

let sourceImg = null;
let tileImg = null;
let tileImgInverted = null; // 中心系方向のときに使う反転版

// =====================
// UI
// =====================
let panel;
let statusText;
let gridBadge;

// 画像→dotmap
let fileInput;
let xInput;
let yInput;
let thresholdInput;
let invertJudgeCheckbox;
let generateButton;

// 模様
let modeSelect;
let directionSelect;
let color1Picker;
let color2Picker;
let boundarySlider;
let boundaryValueText;
let autoUpdateCheckbox;
let updateTileButton;

// 操作
let invertMapButton;
let showJsonButton;
let downloadImageButton;

// =====================
// p5
// =====================
function setup() {
  let canvas = createCanvas(600, 600);
  canvas.parent("canvas-area");

  pixelDensity(1);

  gridBadge = select("#grid-badge");

  dotmap = makeEmptyDotmap(dot_num_x, dot_num_y, 1);
  updateDotSize();

  buildUI();
  updateTileImage();
  updateStats();
}

function draw() {
  background(230);

  if (!tileImg) return;

  noStroke();

  for (let y = 0; y < dot_num_y; y++) {
    for (let x = 0; x < dot_num_x; x++) {
      plot(
        x * dot_width + dot_width / 2,
        y * dot_height + dot_height / 2,
        dot_width,
        dot_height,
        dotmap[y][x]
      );
    }
  }
}

// =====================
// UI構築
// =====================
function buildUI() {
  panel = select("#ui-area");
  panel.html("");

  // ---------- ステータス ----------
  let statusCard = createDiv();
  statusCard.parent(panel);
  statusCard.addClass("status-card");

  let statusTitle = createElement("h2", "現在の状態");
  statusTitle.parent(statusCard);

  statusText = createP("画像を選択してください。");
  statusText.parent(statusCard);

  // ---------- 1. 画像→dotmap ----------
  let sec1 = createCard(
    "1. 画像 → dotmap",
    "画像を分割し、各ブロックの平均明度から0/1配列を作ります。"
  );

  addRow(sec1, (row) => {
    let field = createField(row, "画像ファイル");
    fileInput = createFileInput(handleFile);
    fileInput.parent(field);
  });

  addRow(sec1, (row) => {
    let fieldX = createField(row, "横 x");
    xInput = createInput(String(dot_num_x));
    xInput.attribute("type", "number");
    xInput.attribute("min", "1");
    xInput.parent(fieldX);

    let fieldY = createField(row, "縦 y");
    yInput = createInput(String(dot_num_y));
    yInput.attribute("type", "number");
    yInput.attribute("min", "1");
    yInput.parent(fieldY);

    let fieldT = createField(row, "しきい値");
    thresholdInput = createInput("128");
    thresholdInput.attribute("type", "number");
    thresholdInput.attribute("min", "0");
    thresholdInput.attribute("max", "255");
    thresholdInput.parent(fieldT);
  });

  addRow(sec1, (row) => {
    invertJudgeCheckbox = createCheckbox("白黒判定を反転して生成", false);
    invertJudgeCheckbox.parent(row);
    invertJudgeCheckbox.addClass("check-control");
  });

  addRow(sec1, (row) => {
    generateButton = createButton("dotmapを生成");
    generateButton.parent(row);
    generateButton.addClass("button-primary");
    generateButton.mousePressed(convertImageToDotmap);
  });

  // ---------- 2. 模様 ----------
  let sec2 = createCard(
    "2. タイル模様",
    "各マスに描く円形タイルの色・方向・分割方式を変更できます。"
  );

  addRow(sec2, (row) => {
    let fieldMode = createField(row, "種類");
    modeSelect = createSelect();
    modeSelect.parent(fieldMode);
    modeSelect.option("グラデーション");
    modeSelect.option("セパレート");
    modeSelect.selected("グラデーション");

    let fieldDir = createField(row, "方向");
    directionSelect = createSelect();
    directionSelect.parent(fieldDir);
    directionSelect.option("上→下");
    directionSelect.option("下→上");
    directionSelect.option("左→右");
    directionSelect.option("右→左");
    directionSelect.option("左上→右下");
    directionSelect.option("右下→左上");
    directionSelect.option("右上→左下");
    directionSelect.option("左下→右上");
    directionSelect.option("中心→外");
    directionSelect.option("外→中心");
    directionSelect.selected("上→下");
  });

  addRow(sec2, (row) => {
    let fieldColor1 = createField(row, "色1");
    color1Picker = createColorPicker("#000000");
    color1Picker.parent(fieldColor1);

    let fieldColor2 = createField(row, "色2");
    color2Picker = createColorPicker("#ffffff");
    color2Picker.parent(fieldColor2);
  });

  addRow(sec2, (row) => {
    createSpan("セパレート境界").parent(row);

    boundarySlider = createSlider(0, 100, 50, 1);
    boundarySlider.parent(row);

    boundaryValueText = createSpan("50%");
    boundaryValueText.parent(row);
    boundaryValueText.addClass("boundary-value");

    let note = createSpan("※ セパレート時のみ強く効きます");
    note.parent(row);
    note.addClass("mini-note");
  });

  addRow(sec2, (row) => {
    autoUpdateCheckbox = createCheckbox("模様変更を自動反映", true);
    autoUpdateCheckbox.parent(row);
    autoUpdateCheckbox.addClass("check-control");

    updateTileButton = createButton("模様を更新");
    updateTileButton.parent(row);
    updateTileButton.mousePressed(updateTileImage);
  });

  // ---------- 3. 操作 ----------
  let sec3 = createCard(
    "3. 操作",
    "作成済みdotmapの反転、配列の確認、画像保存を行います。"
  );

  addRow(sec3, (row) => {
    invertMapButton = createButton("現在のdotmapを反転");
    invertMapButton.parent(row);
    invertMapButton.addClass("button-danger");
    invertMapButton.mousePressed(invertCurrentDotmap);

    showJsonButton = createButton("dotmapをコンソールに表示");
    showJsonButton.parent(row);
    showJsonButton.mousePressed(() => {
      console.log(dotmap);
      console.log(JSON.stringify(dotmap));
      setStatus("dotmap をコンソールに出力しました。");
    });
  });

  addRow(sec3, (row) => {
    downloadImageButton = createButton("画像としてDL");
    downloadImageButton.parent(row);
    downloadImageButton.addClass("button-download");
    downloadImageButton.mousePressed(downloadCanvasImage);
  });

  // ---------- イベント ----------
  boundarySlider.input(() => {
    boundaryValueText.html(boundarySlider.value() + "%");
    maybeAutoUpdateTile();
  });

  modeSelect.changed(maybeAutoUpdateTile);
  directionSelect.changed(maybeAutoUpdateTile);
  color1Picker.input(maybeAutoUpdateTile);
  color2Picker.input(maybeAutoUpdateTile);
}

// =====================
// UIヘルパー
// =====================
function createCard(titleText, descriptionText) {
  let card = createDiv();
  card.parent(panel);
  card.addClass("control-card");

  let header = createDiv();
  header.parent(card);
  header.addClass("control-card-header");

  let title = createElement("h2", titleText);
  title.parent(header);

  let description = createP(descriptionText);
  description.parent(header);

  return card;
}

function addRow(parentDiv, callback) {
  let row = createDiv();
  row.parent(parentDiv);
  row.addClass("control-row");

  callback(row);
}

function createField(parentDiv, labelText) {
  let field = createDiv();
  field.parent(parentDiv);
  field.addClass("field");

  let label = createElement("label", labelText);
  label.parent(field);

  return field;
}

function setStatus(msg) {
  if (statusText) {
    statusText.html(msg);
  }
}

function updateStats() {
  if (gridBadge) {
    gridBadge.html(dot_num_x + " × " + dot_num_y);
  }
}

// =====================
// 画像読み込み
// =====================
function handleFile(file) {
  if (file.type !== "image") {
    setStatus("画像ファイルを選んでください。");
    return;
  }

  sourceImg = loadImage(file.data, () => {
    setStatus("画像を読み込みました。『dotmapを生成』を押してください。");
  });
}

// =====================
// dotmap関連
// =====================
function makeEmptyDotmap(xCount, yCount, value = 1) {
  let result = [];

  for (let y = 0; y < yCount; y++) {
    let row = [];

    for (let x = 0; x < xCount; x++) {
      row.push(value);
    }

    result.push(row);
  }

  return result;
}

function updateDotSize() {
  dot_width = width / dot_num_x;
  dot_height = height / dot_num_y;
}

function convertImageToDotmap() {
  if (!sourceImg) {
    setStatus("先に画像を選択してください。");
    return;
  }

  let xCount = int(xInput.value());
  let yCount = int(yInput.value());
  let threshold = int(thresholdInput.value());
  let invertJudge = invertJudgeCheckbox.checked();

  if (xCount <= 0 || yCount <= 0) {
    setStatus("x と y は 1 以上にしてください。");
    return;
  }

  if (threshold < 0 || threshold > 255) {
    setStatus("しきい値は 0〜255 の範囲にしてください。");
    return;
  }

  dotmap = imageToBinaryBlocks(sourceImg, xCount, yCount, threshold, invertJudge);

  dot_num_x = xCount;
  dot_num_y = yCount;

  updateDotSize();
  updateStats();

  console.log(dotmap);
  console.log(JSON.stringify(dotmap));

  setStatus("dotmap を作成しました。コンソールにも出力しています。");
}

function imageToBinaryBlocks(img, xCount, yCount, threshold = 128, invertJudge = false) {
  img.loadPixels();

  let result = [];

  for (let by = 0; by < yCount; by++) {
    let row = [];

    let yStart = floor(by * img.height / yCount);
    let yEnd = floor((by + 1) * img.height / yCount);

    for (let bx = 0; bx < xCount; bx++) {
      let xStart = floor(bx * img.width / xCount);
      let xEnd = floor((bx + 1) * img.width / xCount);

      let sumBrightness = 0;
      let pixelCount = 0;

      for (let py = yStart; py < yEnd; py++) {
        for (let px = xStart; px < xEnd; px++) {
          let index = 4 * (py * img.width + px);

          let r = img.pixels[index];
          let g = img.pixels[index + 1];
          let b = img.pixels[index + 2];
          let a = img.pixels[index + 3];

          let brightness;

          if (a === 0) {
            brightness = 255;
          } else {
            brightness = 0.299 * r + 0.587 * g + 0.114 * b;
          }

          sumBrightness += brightness;
          pixelCount++;
        }
      }

      let averageBrightness = sumBrightness / pixelCount;

      // 通常：黒に近い → 0、白に近い → 1
      let value = averageBrightness < threshold ? 0 : 1;

      if (invertJudge) {
        value = 1 - value;
      }

      row.push(value);
    }

    result.push(row);
  }

  return result;
}

function invertCurrentDotmap() {
  for (let y = 0; y < dotmap.length; y++) {
    for (let x = 0; x < dotmap[y].length; x++) {
      dotmap[y][x] = 1 - dotmap[y][x];
    }
  }

  setStatus("現在の dotmap を反転しました。");
}

// =====================
// 画像保存
// =====================
function downloadCanvasImage() {
  saveCanvas("dotmap_image", "png");
  setStatus("現在のプレビュー画像を PNG として保存しました。");
}

// =====================
// 模様関連
// =====================
function maybeAutoUpdateTile() {
  if (autoUpdateCheckbox && autoUpdateCheckbox.checked()) {
    updateTileImage();
  }
}

function updateTileImage() {
  let mode = modeSelect.value();
  let direction = directionSelect.value();
  let color1 = color1Picker.value();
  let color2 = color2Picker.value();
  let boundary = boundarySlider.value() / 100;

  // 通常版
  tileImg = createToneTile(255, mode, direction, color1, color2, boundary);

  // 中心系方向なら、色1と色2を入れ替えた反転版も作る
  if (isRadialDirection(direction)) {
    tileImgInverted = createToneTile(255, mode, direction, color2, color1, boundary);
  } else {
    tileImgInverted = null;
  }

  boundaryValueText.html(boundarySlider.value() + "%");
  setStatus("模様を更新しました。");
}

function isRadialDirection(direction) {
  return direction === "中心→外" || direction === "外→中心";
}

function createToneTile(size, mode, direction, color1Hex, color2Hex, boundary = 0.5) {
  let g = createGraphics(size, size);
  g.pixelDensity(1);
  g.clear();
  g.loadPixels();

  let c1 = color(color1Hex);
  let c2 = color(color2Hex);

  let cx = (size - 1) / 2;
  let cy = (size - 1) / 2;
  let radius = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = x - cx;
      let dy = y - cy;
      let distFromCenter = sqrt(dx * dx + dy * dy);

      let idx = 4 * (y * size + x);

      // 円の外は透明
      if (distFromCenter > radius) {
        g.pixels[idx] = 0;
        g.pixels[idx + 1] = 0;
        g.pixels[idx + 2] = 0;
        g.pixels[idx + 3] = 0;
        continue;
      }

      let t = getDirectionValue(x, y, size, direction);
      t = constrain(t, 0, 1);

      if (mode === "セパレート") {
        t = t < boundary ? 0 : 1;
      }

      let r = lerp(red(c1), red(c2), t);
      let gr = lerp(green(c1), green(c2), t);
      let b = lerp(blue(c1), blue(c2), t);

      g.pixels[idx] = r;
      g.pixels[idx + 1] = gr;
      g.pixels[idx + 2] = b;
      g.pixels[idx + 3] = 255;
    }
  }

  g.updatePixels();

  return g;
}

function getDirectionValue(x, y, size, direction) {
  let max = size - 1;
  let cx = max / 2;
  let cy = max / 2;
  let radius = max / 2;

  switch (direction) {
    case "上→下":
      return y / max;

    case "下→上":
      return 1 - y / max;

    case "左→右":
      return x / max;

    case "右→左":
      return 1 - x / max;

    case "左上→右下":
      return (x + y) / (2 * max);

    case "右下→左上":
      return 1 - (x + y) / (2 * max);

    case "右上→左下":
      return ((max - x) + y) / (2 * max);

    case "左下→右上":
      return 1 - ((max - x) + y) / (2 * max);

    case "中心→外": {
      let d = dist(x, y, cx, cy);
      return d / radius;
    }

    case "外→中心": {
      let d = dist(x, y, cx, cy);
      return 1 - d / radius;
    }

    default:
      return y / max;
  }
}

// =====================
// 描画本体
// =====================
function plot(x, y, size_x, size_y, n) {
  let direction = directionSelect.value();

  // 中心系方向は「回転」ではなく「色反転タイルの使い分け」
  if (isRadialDirection(direction)) {
    let imgToDraw = n === 0 ? tileImgInverted : tileImg;

    push();
    translate(x, y);
    imageMode(CENTER);
    image(imgToDraw, 0, 0, size_x, size_y);
    pop();

    return;
  }

  // それ以外は従来通り、0/1を回転で表現
  if (n === 0) {
    angle = PI;
  } else {
    angle = 0;
  }

  push();
  translate(x, y);
  rotate(angle);
  imageMode(CENTER);
  image(tileImg, 0, 0, size_x, size_y);
  pop();
}
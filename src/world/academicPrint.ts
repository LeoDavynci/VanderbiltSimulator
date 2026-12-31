// Original artwork on the common plan sheet. All coordinates are in print pixels.
import { vee } from "./arenaPrint";

type Paper = CanvasRenderingContext2D;
const gold = "#d4b474", ivory = "#f2e6c6", ink = "#23333a";

function rect(g: Paper, c: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function dot(g: Paper, c: string, x: number, y: number, r: number) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function shape(g: Paper, c: string, x: number, y: number, ...points: number[]) {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i]!, points[i + 1]!);
  g.fillStyle = c;
  g.fill();
}
function inset(g: Paper, w: number, h: number, step: number, ...colors: string[]) {
  colors.forEach((c, i) => rect(g, c, i * step, i * step, w - 2 * i * step, h - 2 * i * step));
}
function type(g: Paper, c: string, font: string, text: string, x: number, y: number, max: number) {
  g.fillStyle = c;
  g.font = font;
  g.fillText(text, x, y, max);
}

// A campus travel print in three seasons. Clustered tree crowns frame the clock tower.
export function campusPrint(g: Paper, hall: string, variant: number) {
  const fall = hall === "garland", spring = hall === "furman";
  const sky = fall ? "#99bac4" : spring ? "#86b6bc" : "#e0ae84";
  const dark = fall ? "#6b3630" : spring ? "#164447" : "#29384a";
  const light = fall ? "#d8833a" : spring ? "#a2b977" : "#ce7960";
  inset(g, 512, 320, 6, "#412b21", "#9c6a42", "#492d20", gold, ivory);
  g.save();
  g.beginPath();
  g.rect(41, 40, 430, 225);
  g.clip();
  rect(g, sky, 41, 40, 430, 225);
  dot(g, "#ffe3a9", spring ? 330 : 164, 106, 40);
  for (let i = 0; i < 8; i++) {
    const x = 40 + i * 63, y = 88 + (i * 17) % 37;
    shape(g, "#f7dec2", x - 20, y, x + 8, y - 5, x + 26, y - 4, x + 60, y);
  }
  if (variant === 1) {
    // Distant ridgelines reflected in the lake.
    for (let i = 0; i < 3; i++) {
      const h = 149 + i * 26, shift = i * 43;
      shape(g, [light, "#708271", dark][i]!, 39, h, 120 + shift, h - 24, 277, h + 2, 400 - shift, h - 29, 480, h, 480, 265, 39, 265);
    }
    rect(g, "#527f88", 40, 215, 434, 52);
    for (let i = 0; i < 42; i++) rect(g, i % 3 ? "#acc3b1" : ivory, 32 + (i * 93) % 437, 220 + (i * 11) % 48, 8 + i % 32, 2);
    for (let i = 0; i < 4; i++) {
      const x = 202 + i * 24, y = 79 + (i * 11) % 32;
      shape(g, dark, x - 14, y, x, y + 4, x + 14, y - 1, x, y + 8);
    }
  } else if (variant === 2) {
    // A pressed branch from the arboretum.
    rect(g, dark, 40, 40, 435, 226);
    g.save();
    g.translate(256, 154);
    g.rotate(-0.33);
    rect(g, ivory, -3, -80, 6, 216);
    for (const side of [-1, 1]) for (let j = 0; j < 4; j++) {
      const x = side * (63 + 12 * j), y = -44 + j * 38;
      g.fillStyle = j % 2 ? light : gold;
      g.beginPath();
      g.moveTo(0, y + 14);
      g.quadraticCurveTo(x * 0.2, y - 35, x, y - 42);
      g.quadraticCurveTo(x * 0.87, y + 1, 0, y + 14);
      g.fill();
      shape(g, ivory, 0, y + 15, x * 0.8, y - 30, 0, y + 11);
    }
    g.restore();
  } else {
    rect(g, "#7f945d", 40, 205, 433, 64);
    shape(g, ivory, 233, 224, 286, 224, 345, 267, 155, 267);
    rect(g, "#a0523f", 104, 171, 303, 54);
    shape(g, ink, 96, 173, 132, 145, 385, 145, 416, 173);
    for (const x of [155, 352]) {
      shape(g, "#c97e56", x - 24, 224, x - 24, 159, x, 130, x + 24, 159, x + 24, 224);
      shape(g, ink, x - 30, 162, x, 123, x + 30, 162, x, 134);
      dot(g, ink, x, 156, 6);
    }
    for (let x = 115; x < 407; x += 16) for (const y of [184, 206]) {
      rect(g, ink, x, y, 8, 12);
      rect(g, ivory, x - 1, y - 2, 10, 2);
      rect(g, "#d9ac6f", x + 4, y, 1, 12);
    }
    rect(g, "#c57758", 231, 117, 51, 108);
    rect(g, "#703f38", 268, 117, 14, 108);
    shape(g, ink, 226, 115, 239, 98, 256, 44, 274, 98, 287, 115);
    shape(g, "#587078", 234, 112, 256, 44, 251, 102);
    for (const y of [115, 149, 176, 220]) rect(g, ivory, 227, y, 59, 4);
    dot(g, ink, 255, 133, 13);
    dot(g, ivory, 255, 133, 10);
    rect(g, ink, 254, 124, 2, 10);
    rect(g, ink, 254, 133, 7, 2);
    for (const x of [238, 247, 256, 265]) rect(g, ink, x, 157, 5, 14);
    dot(g, ink, 255, 206, 14);
    rect(g, ink, 241, 206, 28, 19);
  }
  for (const x of variant === 2 ? [] : [64, 108, 408, 445]) {
    const side = x < 256 ? 1 : -1, h = (x * 37) % 67 + 72;
    shape(g, dark, x - 9, 244, x, h, x + 9, 244);
    shape(g, dark, x, 200, x + side * 44, h + 19, x, 174);
    for (let i = 0; i < 32; i++) {
      const a = Math.sin(i * 12 + x) * 53, b = Math.cos(i * 7) * 37;
      dot(g, b > 3 ? dark : light, x + a, h + b, 15 + (i * 19) % 21);
    }
    shape(g, dark, x - 83, 267, x, 230, x + 76, 267);
  }
  g.restore();
  g.textAlign = "center";
  type(g, ink, "bold 16px Georgia", ["V A N D E R B I L T", "T E N N E S S E E", "A R B O R E T U M"][variant]!, 256, 287, 285);
}

// Overlapping flyers, angled paper corners and tear-off slips.
export function noticeBoard(g: Paper, hall: string, variant: number) {
  inset(g, 512, 320, 7, "#3d271d", "#9b7743", "#553c2a", "#b88657");
  const events = hall === "furman" ? ["CINÉ CLUB", "Poetry", "Caffè", "LINGUA"] :
    hall === "calhoun" ? ["ECON CLUB", "Debate", "Markets", "POLICY"] : ["BRAIN LAB", "Memory", "Vision", "COGNITION"];
  const titles = [...events, "Study group", "BOOK SWAP", "Lost keys", "Open mic",
    "Club fair", "Recital", "Tutoring", "Film night", "YOGA", "Bike sale"];
  const colors = ["#faeed7", "#9fcfd0", "#b34534", "#ffc366", "#e3d9c3", "#28515a", "#debd98", "#ede6c3"];
  const sheets = [[37, 38, 110, 137], [157, 32, 96, 105], [268, 37, 104, 142], [391, 29, 82, 113],
    [47, 191, 126, 98], [180, 149, 101, 142], [299, 198, 83, 88], [374, 146, 104, 136]] as const;
  sheets.forEach(([x, y, w, h], i) => {
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(i * 7.1 - 0.7) * 0.089);
    const color = (i + variant * 3) % colors.length;
    const fg = color === 2 || color === 5 ? ivory : ink;
    rect(g, "#492c215a", 3, 5, w, h);
    rect(g, colors[color]!, 0, 0, w, h);
    g.textAlign = "center";
    type(g, fg, i % 2 ? "italic bold 22px Georgia" : "bold 16px Arial", titles[i + variant * 3]!, w / 2, 27, w - 12);
    rect(g, fg, 9, 33, w - 18, 1.5);
    if (i === 0 || i === 2 || i === 5 || i === 7) {
      const mid = w / 2;
      dot(g, i === 5 ? gold : "#dc9753", mid, 65, 24);
      if (i === 0) vee(g, mid, 65, 27, ink);
      else if (i === 5) {
        for (let j = 0; j < 4; j++) rect(g, ink, mid - 16 + j * 9, 52 - j % 2 * 3, 7, 27 + j % 2 * 3);
      } else for (let j = 0; j < 10; j++) rect(g, fg, mid - 20 + j * 4, 65, 2, 21 * Math.sin(j * 2.4));
    }
    for (let j = 0; j < 4; j++) rect(g, fg, 10, h - 41 + j * 6, w - 20 - (j * 17 % 32), 1.8);
    if (i === 4 || i === 6) for (let j = 7; j < w; j += 9) rect(g, "#b88657", j, h - 14, 1.5, 14);
    dot(g, "#64352b", w / 2, 6, 4);
    dot(g, "#e4bb86", w / 2, 5, 2);
    g.restore();
  });
}

export function directory(g: Paper, text: string) {
  inset(g, 384, 480, 7, "#33221e", "#a77947", "#492e24", gold, "#302d29");
  const [name, ...lines] = text.split("\n");
  vee(g, 192, 74, 44, gold);
  g.textAlign = "center";
  type(g, ivory, "bold 35px Georgia", name!, 192, 142, 306);
  type(g, gold, "bold 13px Arial", "D I R E C T O R Y", 192, 171, 242);
  const step = 226 / lines.length;
  lines.forEach((line, i) => {
    const y = 195 + step * i;
    rect(g, "#916e49", 43, y, 298, 2);
    g.textAlign = "left";
    const match = line.match(/^([B0-9]+)\s+(.+)/);
    if (match) type(g, gold, "bold 25px Georgia", match[1]!, 51, y + step / 2 + 8, 34);
    type(g, ivory, "21px Georgia", match?.[2] ?? line, match ? 95 : 51, y + step / 2 + 7, match ? 237 : 282);
  });
  rect(g, "#916e49", 43, 421, 298, 2);
}

export function wovenRug(g: Paper, hall: string) {
  const wool = hall === "garland" ? "#386768" : hall === "furman" ? "#873d34" : "#314557";
  const edge = "#292f36", flax = "#c0a475", dye = "#97523b";
  inset(g, 512, 320, 5, edge, flax, wool, edge, dye, edge, edge, flax, wool, edge, wool);
  function flower(x: number, y: number, r: number) {
    shape(g, flax, x - r, y, x, y - r, x + r, y, x, y + r);
    shape(g, edge, x - r * 0.75, y, x, y - r * 0.75, x + r * 0.75, y, x, y + r * 0.75);
    dot(g, dye, x, y, r * 0.41);
    dot(g, flax, x, y, r * 0.19);
  }
  for (const y of [25, 295]) for (let x = 24; x < 500; x += 29) flower(x, y, 11);
  for (const x of [24, 488]) for (let y = 52; y < 284; y += 27) flower(x, y, 11);
  for (const x of [86, 426]) for (const y of [84, 236]) flower(x, y, 29);
  for (const x of [132, 380]) for (const y of [119, 201]) flower(x, y, 16);
  for (const x of [98, 414]) flower(x, 160, 24);
  g.save();
  g.translate(256, 160);
  g.scale(1.32, 1);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    shape(g, flax, -31, 43, 0, 106, 31, 43);
    shape(g, edge, -26, 43, 0, 98, 26, 43);
    flower(0, 69, 13);
  }
  dot(g, flax, 0, 0, 62);
  dot(g, edge, 0, 0, 57);
  flower(0, 0, 51);
  g.restore();
  for (let y = 0; y < 320; y += 3) rect(g, "#14120022", 0, y, 512, 1);
}

export function woodPanel(g: Paper, hall: string) {
  const walnut = hall === "furman";
  const wood = walnut ? "#633b2f" : "#845335", light = walnut ? "#935e45" : "#ac7948";
  rect(g, wood, 0, 0, 256, 256);
  for (const offset of [21, 40]) {
    const end = 256 - offset;
    rect(g, "#37231c", offset, offset, end - offset, end - offset);
    shape(g, light, offset, end, end, offset, end, end);
    rect(g, wood, offset + 6, offset + 6, end - offset - 12, end - offset - 12);
  }
  for (let x = 0; x < 256; x += 2) {
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 9 * Math.cos(x / 24), 90, x - 7, 180, x, 256);
    g.strokeStyle = x % 6 ? "#351c111e" : "#dda76b20";
    g.stroke();
  }
  rect(g, "#41281c", 0, 0, 5, 256);
  rect(g, light, 5, 0, 3, 256);
}

import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { emptyMesh, tri, vert, type V, type MeshData } from "./buildingGeometry";

// One atlas per visit. The bottom half holds the woven tile, noticeboards and maple.
// Assign plaques lazily so we only draw the room numbers of the current college.
type Region = [number, number, number, number];
const cloth: Region = [0, 1024, 768, 768],
  oak: Region = [768, 1536, 512, 512];
const board: Region = [1280, 1024, 768, 448],
  notes: Region = [1280, 1472, 768, 448];
const veneer: Region = [260, 1800, 218, 240],
  painted: Region = [488, 1800, 270, 240];
const size = CONFIG.residence.atlasSize;
export function residencePrint() {
  const mesh = emptyMesh();
  const labels = new Map<string, Region>();
  function quad(region: Region, n: V, pos: (a: number, b: number) => V, du = 1, dv = 1) {
    const [x, y, w, h] = region;
    const v = (a: number, b: number) =>
      vert(mesh, pos(a, b), n, [(x + 3 + a * du * (w - 6)) / size, 1 - (y + 3 + (1 - b) * dv * (h - 6)) / size], [1, 1, 1, 1]);
    const a = v(0, 0),
      b = v(1, 0),
      c = v(1, 1),
      d = v(0, 1);
    tri(mesh, a, b, c, n);
    tri(mesh, a, c, d, n);
  }
  function regionFor(text: string): Region {
    let region = text === "board" ? board : text === "notes" ? notes : labels.get(text);
    if (!region) {
      const i = labels.size;
      region = [(i % 22) * 92, Math.floor(i / 22) * 44, 92, 44];
      labels.set(text, region);
    }
    return region;
  }
  function wallUV(u: number, v: number): [number, number] {
    return [(painted[0] + 4 + u * (painted[2] - 8)) / size, 1 - (painted[1] + 4 + (1 - v) * (painted[3] - 8)) / size];
  }
  // Number plates and maple rotate with the leaf, including when opening
  // from the room side. The material remains lit by the hallway lights.
  function leaf(data: MeshData, mid: number, width: number, h: number, name: string, normal: number) {
    for (let i = 0; i < data.positions.length / 3; i++) {
      if (Math.abs(data.normals[3 * i + 2]!) < 0.95) continue;
      const u = 0.5 + (data.positions[3 * i]! - mid) / width,
        v = data.positions[3 * i + 1]! / h;
      data.uvs[2 * i] = (veneer[0] + 4 + u * (veneer[2] - 8)) / size;
      data.uvs[2 * i + 1] = 1 - (veneer[1] + 4 + (1 - v) * (veneer[3] - 8)) / size;
    }
    if (!/^[AB]\d/.test(name)) return;
    const [x, y, w, t] = regionFor(name),
      n: V = [0, 0, normal];
    const pt = (a: number, b: number) =>
      vert(
        data,
        [mid - (a - 0.5) * normal * 0.195, 1.48 + b * 0.092, normal * 0.045],
        n,
        [(x + 2 + a * (w - 4)) / size, 1 - (y + 2 + (1 - b) * (t - 4)) / size],
        [1, 1, 1, 1],
      );
    const a = pt(0, 0),
      b = pt(1, 0),
      c = pt(1, 1),
      d = pt(0, 1);
    tri(data, a, b, c, n);
    tri(data, a, c, d, n);
  }
  function sign(grid: number, u: number, w: number, y: number, nu: number, nw: number, width: number, height: number, text: string) {
    const region = regionFor(text);
    const [nx, nz] = gridPoint(grid, nu, nw);
    quad(region, [nx, 0, nz], (a, b) => {
      const [x, z] = gridPoint(grid, u + (a - 0.5) * nw * width, w - (a - 0.5) * nu * width);
      return [x, y + b * height, z];
    });
  }
  function floor(grid: number, u0: number, u1: number, w0: number, w1: number, y: number, wood = false) {
    const pitch = wood ? 4.7 : 3.6;
    for (let u = u0; u < u1 - 0.001; u += pitch)
      for (let w = w0; w < w1 - 0.001; w += pitch) {
        const du = Math.min(u1 - u, pitch),
          dw = Math.min(w1 - w, pitch);
        quad(
          wood ? oak : cloth,
          [0, 1, 0],
          (a, b) => {
            const [x, z] = gridPoint(grid, u + a * du, w + b * dw);
            return [x, y + 0.007, z];
          },
          du / pitch,
          dw / pitch,
        );
      }
  }
  // Four or six slices of one continuous, stylised reflected courtyard.
  function view(grid: number, u: number, w: number, y: number, dir: number, width: number, height: number, index: number, count: number) {
    const [nx, nz] = gridPoint(grid, 0, dir);
    const part = 512 / count;
    quad([768 + index * part, 1024, part, 512], [nx, 0, nz], (a, b) => {
      const [x, z] = gridPoint(grid, u + (a - 0.5) * width, w);
      return [x, y + b * height, z];
    });
  }
  function paint(g: CanvasRenderingContext2D) {
    let seed = 573;
    const rnd = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };
    for (const [s, [x, y, w, h]] of labels) {
      const exit = s === "EXIT";
      rect(x, y, w, h, exit ? "#352928" : "#e4e1d8");
      rect(x, y + h - 10, w, 10, exit ? "#352928" : "#59605c");
      g.fillStyle = exit ? "#ff4940" : "#232934";
      g.font = "bold " + (exit ? 38 : 27) + "px Arial";
      g.textAlign = "center";
      g.fillText(s, x + w / 2, y + (exit ? 35 : 30), w - 15);
    }
    // Alternating warp direction and broken stripes on 45 cm squares.
    const shades = ["#444346", "#505054", "#45474a", "#544f48", "#515052", "#514c45", "#414348"];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        g.save();
        g.translate(48 + 96 * i, 1072 + 96 * j);
        if ((i + j) % 2) g.rotate(Math.PI / 2);
        rect(-48, -48, 96, 96, shades[Math.floor(rnd() * shades.length)]!);
        for (let k = 0; k < 96; k++) {
          rect(k - 48, -48, 1, 96, rnd() < 0.5 ? "#c4ced212" : "#0007131f");
          for (let t = 0; t < 5; t++) rect(k - 48, rnd() * 88 - 48, 1, rnd() * 8, "#ddd9cb1c");
        }
        for (let k = 0; k < 6; k++) rect(Math.floor(rnd() * 22) * 4 - 48, -46, 2, 92, rnd() < 0.5 ? "#b48b5340" : "#17191d3b");
        g.restore();
      }
    // Neutral margin at UV zero, fine roller stipple and quarter-cut grain.
    rect(0, 1792, 768, 256, "#ffffff");
    rect(...painted, "#f8f7f5");
    for (let i = 0; i < 17500; i++) {
      rect(488 + 269 * rnd(), 1800 + 239 * rnd(), 1, 1, i % 2 ? "#362f2412" : "#ffffffbc");
    }
    rect(...veneer, "#fff3dc");
    for (let i = 0; i < 255; i++) {
      const x = 264 + rnd() * 208;
      g.beginPath();
      g.moveTo(x, 1800);
      g.bezierCurveTo(x + 0.8, 1850, x + (rnd() - 0.5) * 8, 1984, x, 2040);
      g.strokeStyle = i % 4 ? "#722c080d" : "#ffffff50";
      g.lineWidth = 0.3 + 1.4 * rnd();
      g.stroke();
    }
    rect(...oak, "#ab7953");
    for (let x = 768; x < 1280; x += 16) {
      for (let y = 1536 - Math.floor(rnd() * 180); y < 2048; y += 180) {
        const top = Math.max(y, 1536),
          h = Math.min(y + 179, 2048) - top;
        rect(x, top, 15.6, h, ["#dba977", "#d8a572", "#d4a06d", "#dfb281"][Math.floor(rnd() * 4)]!);
        for (let j = 0; j < 14; j++) rect(x + rnd() * 15, top, 0.7, h, rnd() < 0.5 ? "#8543220c" : "#fff1bd1a");
      }
    }
    g.save();
    g.translate(768, 1024);
    g.beginPath();
    g.rect(0, 0, 512, 512);
    g.clip();
    const sky = g.createLinearGradient(0, 0, 0, 450);
    sky.addColorStop(0, "#486b96");
    sky.addColorStop(0.76, "#94b1c6");
    sky.addColorStop(1, "#415263");
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5; i++) {
      const x = i * 112 - 18,
        roof = 196 + Math.floor(55 * rnd());
      rect(x, roof, 112, 310, "#564f58");
      rect(x, roof - 4, 112, 5, "#81818b");
      rect(x + 12, roof - 22, 13, 22, "#565363");
      for (let f = 0; f < 5; f++)
        for (let a = 0; a < 3; a++) {
          const left = x + 9 + a * 37,
            base = roof + 18 + f * 46;
          rect(left, base, 18, 29, rnd() > 0.81 ? "#deb680" : "#29374b");
          rect(left - 2, base + 29, 22, 3, "#88858a");
          rect(left, base + 9, 18, 2, "#514854");
        }
    }
    for (const [cx, cy, r] of [
      [61, 286, 110],
      [397, 238, 89],
      [314, 363, 70],
      [504, 315, 85],
    ] as const) {
      rect(cx - 4, cy, 8, 290, "#2e3843");
      for (let k = 0; k < 260; k++) {
        const a = rnd() * 6.28,
          d = Math.sqrt(rnd()) * r;
        g.beginPath();
        g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 1.15, 5 + rnd() * 13, 0, Math.PI * 2);
        g.fillStyle = ["#263e43", "#324e50", "#385352", "#455d5b"][Math.floor(rnd() * 4)]!;
        g.fill();
      }
    }
    rect(0, 0, 512, 512, "#33577748");
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(50 + i * 140, 36 + i * 4);
      g.rotate(-0.24);
      rect(0, 0, 7, 126, "#fff4bc26");
      g.restore();
    }
    g.restore();
    for (const region of [board, notes]) {
      const [x, y, w, h] = region;
      rect(x, y, w, h, region === board ? "#24777e" : "#ba4935");
      rect(x + 14, y + 14, w - 28, h - 28, region === board ? "#302d36" : "#db6039");
      const paper = ["#faf3db", "#efb369", "#97c3cd", "#cbdc92", "#faf7f4", "#f4c1ab"];
      for (let i = 0; i < (region === board ? 14 : 43); i++) {
        g.save();
        if (region === board) {
          g.translate(x + 34 + (i % 7) * 101, y + 44 + Math.floor(i / 7) * 183 + rnd() * 36);
          g.rotate((rnd() - 0.5) * 0.17);
          rect(2, 4, 90, 128, "#171515");
          rect(0, 0, 90, 128, paper[i % 6]!);
          rect(8, 9, 74, 16, i % 2 ? "#a04040" : "#25595d");
          rect(16, 33, 58, 44, i % 3 ? "#8a9998" : "#d59f64");
          for (let line = 0; line < 6; line++) rect(10, 83 + line * 6, 40 + rnd() * 30, 2, "#565151");
          rect(41, -3, 7, 7, "#bb4040");
        } else {
          g.translate(x + 90 + rnd() * 548, y + 66 + rnd() * 286);
          g.rotate(rnd() - 0.5);
          rect(0, 0, 42, 42, paper[(i % 3) + 3]!);
          for (let k = 0; k < 4; k++) rect(4, 9 + k * 6, 16 + rnd() * 16, 1, "#695661");
        }
        g.restore();
      }
    }
  }
  return { sign, floor, view, wallUV, leaf, decals: { surfaceFinish: true, mesh, size, paint } };
}

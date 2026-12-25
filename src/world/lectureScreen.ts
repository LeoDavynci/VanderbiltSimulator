// The picture on the projection screen of Featheringill 134: a dark surround and a 16:9 picture in front of the white, which shows the waiting
// slide or the lecture's video. Nothing is downloaded until play() is first called, and close() lets go of the video.
import { Color3, DynamicTexture, Mesh, type Scene, StandardMaterial, VertexData, VideoTexture } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { screenCorners } from "../props/lecture";

const L = CONFIG.lecture;
type Corners = ReturnType<typeof screenCorners>;

function panel(scene: Scene, name: string, corners: Corners): { mesh: Mesh; mat: StandardMaterial } {
  const data = new VertexData(), [a, b, , d] = corners, u = [b[0] - a[0], b[2] - a[2]], n = Math.hypot(u[0]!, u[1]!);
  data.positions = corners.flat();
  data.normals = Array.from({ length: 4 }, () => [u[1]! / n, 0, -u[0]! / n]).flat();
  data.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  data.indices = [0, 1, 2, 0, 2, 3];
  const mesh = new Mesh(name, scene), mat = new StandardMaterial(name, scene);
  data.applyToMesh(mesh);
  mat.disableLighting = true; mat.backFaceCulling = false; mat.fogEnabled = false; mat.specularColor = Color3.Black();
  mesh.material = mat; mesh.isPickable = false; mesh.layerMask = CONFIG.render.interiorLayerMask;
  mesh.metadata = { height: d[1] - a[1] };
  mesh.freezeWorldMatrix();
  return { mesh, mat };
}

/** What the hall shows while there is no lecture to show. t: seconds the wait has lasted; null before anybody sat down. */
export function paintWait(c: CanvasRenderingContext2D, w: number, h: number, t: number | null): void {
  const lines = ["Lecture starts when the professor finds the HDMI cable", "It was the other HDMI cable", "The projector would like to install 14 updates", "Has anyone tried turning the professor off and on again", "This will not be on the exam. The cable will", "Attendance has been taken. So has the cable"];
  const at = t ?? 0, line = t === null ? "Take a seat. Any seat. Not that one" : lines[Math.floor(at / L.slide.lineSec) % lines.length]!, u = h / 100;
  const text = (s: string, x: number, y: number, px: number, color: string, align: CanvasTextAlign = "center", weight = 700): void => { c.font = `${weight} ${px * u}px Barlow, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y); };
  c.textBaseline = "middle";
  c.fillStyle = "#14213d"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#cfae70"; c.fillRect(0, 0, w, 2.2 * u); c.fillRect(0, h - 11 * u, w, 0.5 * u);
  text(L.title, 6 * u, 11 * u, 7, "#cfae70", "left"); text("Slide 1 of 94", w - 6 * u, 11 * u, 4.6, "#8fa3c8", "right", 500);
  // the cable: a cord that swings, a plug, and a socket it is not going into
  const mid = w / 2, sway = Math.sin(at * 1.3) * 9 * u, py = 40 * u + Math.sin(at * 2.1) * 2 * u, px = mid - 8 * u + sway;
  c.lineCap = "round"; c.strokeStyle = "#0a0f1c"; c.lineWidth = 2.6 * u;
  c.beginPath(); c.moveTo(-2 * u, 52 * u); c.bezierCurveTo(mid * 0.4, 66 * u, mid * 0.6, 22 * u, px - 9 * u, py); c.stroke();
  c.fillStyle = "#2b3550"; c.fillRect(px - 9 * u, py - 5 * u, 13 * u, 10 * u); c.fillStyle = "#c9d2e6"; c.fillRect(px + 4 * u, py - 3 * u, 6 * u, 6 * u);
  c.fillStyle = "#0a0f1c"; c.fillRect(mid + 21 * u, 31 * u, 20 * u, 18 * u); c.fillStyle = "#3a4668"; c.fillRect(mid + 22 * u, 36.5 * u, 4 * u, 7 * u);
  text("IN 1", mid + 33.5 * u, 40 * u, 4.4, "#8fa3c8");
  let size = 7.4; c.font = `700 ${size * u}px Barlow, sans-serif`; size *= Math.min(1, (w - 14 * u) / c.measureText(line).width);
  text(line, mid, 69 * u, size, "#ffffff");
  text(t === null ? "" : "Please wait" + ".".repeat(Math.floor(at * 2) % L.slide.dots), mid - 11 * u, 80 * u, 4.8, "#8fa3c8", "left", 500);
  text("Please silence your phone. It is louder than the lecture", mid, h - 5.3 * u, 3.8, "#8fa3c8", "center", 500);
}

export class LectureScreen {
  readonly video: { ready: () => void; failed: () => void; stuck: () => void };
  private readonly surround: Mesh;
  private readonly picture: Mesh;
  private readonly mat: StandardMaterial;
  private readonly slide: DynamicTexture;
  private film: { el: HTMLVideoElement; texture: VideoTexture } | null = null;
  private drawn = NaN;

  constructor(private readonly scene: Scene, on: LectureScreen["video"]) {
    this.video = on;
    const back = panel(scene, "lectureSurround", screenCorners(L.gap[0])), front = panel(scene, "lecturePicture", screenCorners(L.gap[1], L.aspect));
    back.mat.emissiveColor = Color3.FromHexString(L.surround); back.mat.diffuseColor = Color3.Black();
    this.surround = back.mesh; this.picture = front.mesh; this.mat = front.mat;
    this.slide = new DynamicTexture("lectureSlide", { width: L.slide.width, height: Math.round(L.slide.width / L.aspect) }, scene, true);
    this.mat.diffuseColor = Color3.Black(); this.mat.emissiveTexture = this.slide;
    this.wait(null);
  }

  /** The waiting slide, redrawn a few times a second while it runs. */
  wait(t: number | null): void {
    const step = t === null ? -1 : Math.floor(t / L.slide.everySec);
    if (step === this.drawn) return;
    this.drawn = step;
    const { width, height } = this.slide.getSize();
    paintWait(this.slide.getContext() as unknown as CanvasRenderingContext2D, width, height, t);
    this.slide.update();
  }

  /** Runs or pauses the video. The first run is what downloads it. at: seconds in to start from. */
  play(run: boolean, volume: number, at: number): void {
    if (!this.film && !run) return;
    const { el } = this.film ??= this.load(at);
    el.volume = volume;
    if (run === !el.paused) return;
    if (run) void el.play().catch((error: unknown) => { if (error instanceof DOMException && error.name === "NotAllowedError") this.video.stuck(); }); // a file that will not play reports itself through "error"
    else el.pause();
  }

  private load(at: number): { el: HTMLVideoElement; texture: VideoTexture } {
    const el = document.createElement("video");
    el.preload = "none"; el.playsInline = true; el.loop = false;
    el.addEventListener("loadedmetadata", () => { if (at > 0 && at < el.duration) el.currentTime = at; });
    el.addEventListener("playing", () => { if (this.film?.el === el) { this.mat.emissiveTexture = this.film.texture; this.video.ready(); } });
    el.addEventListener("error", () => { if (this.film?.el === el) { this.free(); this.video.failed(); } });
    el.src = `/${L.video}`;
    return { el, texture: new VideoTexture("lectureVideo", el, this.scene, false, true, undefined, { autoPlay: false, autoUpdateTexture: true, independentVideoSource: true }) };
  }

  /** Seconds into the lecture, and whether it is over. */
  get at(): number { return this.film?.el.currentTime ?? 0; }
  get ended(): boolean { return this.film?.el.ended ?? false; }
  rewind(): void { if (this.film) this.film.el.currentTime = 0; }

  /** Back to the slide, and the download and its memory with it. */
  free(): void {
    const film = this.film;
    if (!film) return;
    this.film = null;
    this.mat.emissiveTexture = this.slide;
    film.el.pause();
    film.texture.dispose();
    film.el.removeAttribute("src"); film.el.load(); // drops the download and what is buffered
  }

  close(): void {
    this.free();
    this.surround.material!.dispose(); this.surround.dispose();
    this.mat.dispose(); this.slide.dispose(); this.picture.dispose();
  }
}

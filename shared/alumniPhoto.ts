import type { Slab, SlabTone } from "./buildingSpecs";

// December field photos. Local x runs to the viewer's right and depth toward the camera.
export function alumniPhotoDetails(): Slab[] {
  const parts: Slab[] = [];
  const span = (c: number, width: number): [number, number] => [c - width / 2, c + width / 2];
  function wall(axis: "u" | "w", face: number, center: number, direction: 1 | -1 = 1) {
    return (x: number, y0: number, width: number, h: number, back: number, front: number, tone: SlabTone, turn = 0, brickTop?: true) => {
      const d: [number, number] = direction > 0 ? [face + back, face + front] : [face - front, face - back];
      const rect = axis === "w" ? { u: span(center + direction * x, width), w: d } : { u: d, w: span(center - direction * x, width) };
      parts.push({ ...rect, y0, h, tone, turn, ...(brickTop ? { brickTop } : tone === "alumniBrick" && !turn ? { facade: "brick_alumni_lawn_plain" } : {}) });
    };
  }
  type Face = ReturnType<typeof wall>;
  function lights(draw: Face, x: number, y: number, width: number, h: number, n: number, d: number) {
    draw(x, y, width, h, d - .1, d + .12, "stone");
    const pitch = (width - .24) / n;
    draw(x, y + .13, width - .24, h - .26, d + .12, d + .145, "glass");
    for (let i = 1; i < n * 3; ++i) {
      const post = i % 3 === 0;
      draw(x + (i / 3 - n / 2) * pitch, y + .12, post ? .094 : .016, h - .24, d + .14, d + (post ? .208 : .158), post ? "limestone" : "iron");
    }
    for (let i = 1; i < 10; ++i) {
      draw(x, y + .13 + (h - .26) * i / 10, width - .23, i === 6 ? .1 : .015, d + .145, d + (i === 6 ? .202 : .155), i === 6 ? "limestone" : "iron");
    }
    draw(x, y - .04, width + .1, .1, d, d + .23, "limestone");
  }
  function lamp(draw: Face, x: number, y: number, d: number) {
    draw(x, y, .23, .52, d, d + .26, "iron");
    draw(x, y + .07, .15, .36, d + .25, d + .27, "white");
    draw(x, y + .49, .31, .06, d, d + .31, "iron");
  }
  // 5626, 5627 and 5641. Two pairs of windows flanking the stair. The centre bay stands
  // on a stepped corbel above the glazed pair of doors.
  function endWall(east: Face, west: boolean) {
    const foot = west ? .96 : 2.21;
    const base = west ? .08 : 1.33;
    const offset = west ? .275 : 0;
    east(offset, 1.6, 19.09, 8.79, -.05, .11, "alumniBrick");
    for (const s of [-1, 1]) {
      east(s * 2.25, base - .23, .52, 1.38, 2.96, 3.54, "alumniBrick");
      east(s * 2.25, base + 1.15, .63, .14, 2.93, 3.57, "stone");
      east(s * 5.48 + offset / 2, 2.39, 8 + s * offset, .16, .1, .25, "limestone");
      for (const x of [3.82, 7.58]) {
        const outer = x > 7;
        lights(east, s * x + offset, 2.6, outer ? 1.76 : 2.48, 2.48, outer ? 2 : 3, .12);
        lights(east, s * x + offset, 6.46, 2.48, 3.63, 3, .12);
      }
      east(s * 5.76 + offset, 1.1, .12, 9.33, .16, .31, "verdigris");
      east(s * 5.76 + offset, 9.82, .25, .28, .1, .36, "verdigris");
      east(s * 1.21, foot, .15, 4.95 - foot, .32, .47, "limestone");
      east(s * .53, foot + .06, .93, 4.6 - foot, .4, .43, "divinityDark");
      for (const col of [.29, .74]) {
        for (const y of [3.47, 3.9, 4.33]) east(s * col, y, .35, .34, .43, .46, west ? "door" : "glass");
        for (const y of west ? [1.15, 1.76, 2.37, 2.91] : [2.39, 2.91]) east(s * col, y, .34, .41, .43, .46, "door");
      }
      east(s * .09, foot + 1.06, .04, .21, .43, .49, "garlandBronze");
      east(s * 1.04, 5.77, .84, 4.59, .31, .58, "alumniBrick", -s * 43);
      east(s * 1.15, 6.56, .72, 3.27, .5, .61, "stone", -s * 43);
      east(s * 1.22, 6.7, .51, 3.01, .6, .65, "glass", -s * 43);
    }
    if (west) {
      lights(east, 4.07, .21, 2.46, 1.24, 3, .08);
      east(5.33, .19, 5.74, .23, 1.51, 1.7, "stone");
      east(5.33, 1.08, 5.74, .05, 1.54, 1.61, "iron");
      for (let i = 0; i <= 24; ++i) east(2.51 + .235 * i, .42, .025, .68, 1.56, 1.61, "iron");
    }
    lamp(east, 1.98, 4.38, .11);
    east(0, 4.89, 2.67, .13, .35, .49, "limestone");
    for (let i = 0; i < 5; ++i) east(0, 5.18 + .12 * i, 1.39 + .32 * i, .13, .1, .48 + .12 * i, "stone");
    east(0, 5.78, 1.74, 4.99, .1, .84, "alumniBrick");
    lights(east, 0, 6.55, 1.78, 3.35, 2, .84);
    east(0, 10.39, 1.96, .12, .09, .97, "stone");
    east(0, 10.72, 1.78, .06, .10, .86, "alumniBrick", 0, true);
    east(0, 10.78, 1.91, .1, .11, .94, "limestone");
    east(0, 9.94, 4.49, 1.13, -.6, .19, "alumniBrick");
    east(0, 11.07, 4.53, .09, -.6, .22, "stone");

  }
  endWall(wall("w", 24.35, -57.27), false);
  endWall(wall("w", -26.15, -57, -1), true);

  // 5622, 5634, 5636–37 and 5644. The five-light bays stack over the
  // basement windows, with a glazed return on each side.
  function wingBay(bay: Face, basement: boolean) {
    if (basement) lights(bay, 0, .19, 3.26, 1.32, 5, .9);
    bay(0, 1.64, 10.16, 8.8, -.1, .1, "alumniBrick");
    bay(0, 10.02, 10.21, .19, .09, .18, "limestone");
    bay(0, 4.88, 3.8, 5.78, .01, .9, "alumniBrick");
    for (const s of [-1, 1]) {
      bay(s * 2.21, 4.89, 1.16, 5.78, .31, .54, "alumniBrick", -s * 52);
      for (const [base, height] of [[2.3, 2.25], [6.1, 3.35]] as const) {
        bay(s * 2.33, base, 1.04, height, .46, .62, "stone", -s * 52);
        bay(s * 2.39, base + .14, .73, height - .28, .59, .66, "glass", -s * 52);
      }
      bay(s * 3.18, 10.4, 1.9, .98, -.39, .13, "alumniBrick");
      bay(s * 3.18, 11.38, 1.96, .09, -.39, .18, "stone");
    }
    lights(bay, 0, 2.3, 3.68, 2.25, 5, .9);
    lights(bay, 0, 6.1, 3.68, 3.35, 5, .9);
    bay(0, 10.60, 3.84, .06, .01, .90, "alumniBrick", 0, true);
    bay(0, 10.60, 5.10, .06, .01, .38, "alumniBrick", 0, true);
    bay(0, 10.68, 3.94, .11, .76, .98, "limestone");
    for (const s of [-1, 1]) {
      bay(s * 2.21, 10.60, 1.18, .06, .31, .56, "alumniBrick", -s * 52, true);
      bay(s * 2.21, 10.68, 1.26, .11, .26, .62, "limestone", -s * 52);
    }
    bay(0, 2.08, 4.01, .18, .87, 1.08, "limestone");
    bay(0, 9.53, 3.94, .12, .88, 1.05, "limestone");
  }
  wingBay(wall("u", -47.73, 19.18), false);
  wingBay(wall("u", -47.73, -21.25), true);
  wingBay(wall("u", -66.82, 19.15, -1), true);
  wingBay(wall("u", -66.82, -21.3, -1), true);


  // 5635. Three projecting bays on a five-bay rhythm, with a row of short
  // double lights tucked between their flat caps and the copper eaves.
  function gallery(draw: Face, mid: number, width: number) {
    draw(mid, 5.07, width, 7.36, -.04, .115, "alumniBrick");
    for (const y of [5.38, 9.76]) draw(mid, y, width, .17, .11, .21, "limestone");
    for (const side of [-1, 1]) {
      draw(mid + side * (width / 2 - .64), 2.3, .11, 10.22, .18, .31, "verdigris");
      lamp(draw, side * 1.73, 4.21, .05);
      draw(side * 5.13, 2.25, 7.69, 2.84, -.04, .1, "alumniBrick");
    }
    for (const i of [-2, -1, 0, 1, 2]) {
      const x = 3.26 * i;
      if (i) lights(draw, x, 2.88, 1.55, 2.07, 2, .12);
      lights(draw, x, 10.76, 1.51, 1.44, 2, .13);
      if (i % 2) continue;
      draw(x, 5.44, 2.45, 5.02, .1, 1.01, "alumniBrick");
      draw(x, 5.48, 2.91, .17, .11, 1.18, "stone");
      draw(x, 6.32, 2.58, .14, .15, 1.13, "limestone");
      draw(x, 9.48, 2.65, .15, .12, 1.14, "limestone");
      draw(x, 10.40, 2.48, .06, .10, 1.02, "alumniBrick", 0, true);
      draw(x, 10.40, 3.24, .06, .10, .46, "alumniBrick", 0, true);
      draw(x, 10.48, 2.58, .10, .88, 1.12, "limestone");
      lights(draw, x, 6.43, 2.44, 3.01, 3, 1.01);
      for (const k of [-1, 0, 1]) {
        draw(x + k * .86, 5.06, .25, .2, .1, .64, "stone");
        draw(x + k * .86, 5.26, .37, .22, .1, .97, "limestone");
      }
      for (const k of [-1, 1]) {
        draw(x + k * 1.44, 5.65, 1.04, 4.81, .44, .7, "alumniBrick", -k * 58);
        draw(x + k * 1.44, 10.40, 1.06, .06, .44, .72, "alumniBrick", -k * 58, true);
        draw(x + k * 1.44, 10.48, 1.18, .10, .44, .80, "limestone", -k * 58);
        draw(x + k * 1.56, 6.42, 1.05, 3.09, .55, .73, "stone", -k * 58);
        draw(x + k * 1.67, 6.57, .79, 2.78, .67, .74, "glass", -k * 58);
        draw(x + k * 1.69, 8.15, .8, .085, .71, .76, "limestone", -k * 58);
      }
    }
  }
  gallery(wall("u", -62.1, -1.8, -1), .86, 19.96);
  gallery(wall("u", -52.45, -.7), .24, 19.96);

  // Twin hall cores on the lawn side have a deep panel between the two
  // stair windows and a wider clerestory beyond the eaves.
  for (const center of [-13.48, 11.615]) {
    const shaft = wall("u", -62, center, -1);
    shaft(0, 5.06, 5.11, 11.84, -.02, .13, "alumniBrick");
    for (const y of [12.41, 14.07]) shaft(0, y, 5.12, .21, .12, .22, "limestone");
    shaft(0, 8.78, 2.23, 1.66, .11, .23, "stone");
    for (const x of [-.99, -.33, .33, .99]) shaft(x, 8.84, .1, 1.57, .22, .31, "limestone");
    lights(shaft, 0, 6.08, 2.23, 2.79, 3, .14);
    lights(shaft, 0, 10.4, 2.23, 2.08, 3, .14);
    lights(shaft, 0, 14.32, 2.81, 1.82, 4, .14);
  }

  // 5622. Kirkland-side stair glazing spans two floors.
  const stair = wall("u", -46.13, -12.675);
  stair(0, 1.74, 5.97, 8.02, -.08, .12, "alumniBrick");
  stair(0, 9.76, 6.03, 1.3, -.08, .17, "stone");
  lights(stair, 0, 2.4, 2.46, 7.29, 3, .13);
  for (const y of [3.79, 5.05, 7.95]) stair(0, y, 2.29, .09, .27, .33, "limestone");
  for (const w of [-9.69, 7.77]) {
    const side = wall("w", w, w < 0 ? -47.51 : -46.98, w < 0 ? 1 : -1);
    lights(side, 0, 6.12, 2.06, 3.49, 2, .1);
  }

  const lift = wall("u", -45.06, 10.31);
  lift(-.48, 1.75, 6.04, 7.82, -.04, .06, "alumniBrick");
  lift(-.48, 9.57, 6.1, 1.49, -.23, .09, "stone");
  lift(-.48, 10.3, 6.19, .12, -.23, .14, "limestone");
  lights(lift, 0, 5.95, 2.48, 3.53, 3, .07);
  for (const s of [-1, 1]) {
    lamp(lift, s * 1.7, 4.62, .06);
    for (const offset of [.14, .78]) lift(s * offset, 2.03, .07, 2.53, .26, .31, "divinityDark");
    lift(s * .47, 3.13, .76, .11, .26, .31, "divinityDark");
  }
  // Black service enclosure immediately left of the lift landing.
  const screen = wall("u", -40.72, 15.81);
  screen(0, .8, 3.66, 2.65, -.12, 0, "iron");
  for (const side of [-1, 1]) {
    screen(side * 1.77, .8, .12, 2.65, -6, 0, "iron");
    screen(side * .89, 1.2, 1.7, 2.08, 0, .04, "stadiumCharcoal");
    screen(side * 1.76, .9, .17, 2.65, -.16, .1, "iron");
  }
  screen(0, 1.5, .12, .78, .04, .13, "iron");
  return parts;
}

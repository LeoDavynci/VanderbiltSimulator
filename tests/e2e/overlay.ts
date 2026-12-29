// Runs inside the sheet page. Edges show registration errors as separated red/cyan lines.
export function overlayRows(overlay: boolean): string[] {
  const figures = document.querySelectorAll("figure"), results: string[] = [];
  for (let j = 0; j < figures.length; j += 2) {
    const left = figures[j]!.querySelector("img"), right = figures[j + 1]!.querySelector("img");
    if (!left || !right) continue;
    const width = 1280, height = 720;
    const pixels = (image: HTMLImageElement) => {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const ctx = c.getContext("2d")!;
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      return ctx.getImageData(0, 0, width, height).data;
    };
    const a = pixels(left), b = pixels(right);
    let changed = 0;
    const edges = (data: Uint8ClampedArray, k: number): boolean =>
      k >= width * 4 && k % (width * 4) !== 0 &&
      Math.abs(data[k + 1]! - data[k - 3]!) + Math.abs(data[k + 1]! - data[k - width * 4 + 1]!) > 38;
    const blend = new ImageData(width, height), outline = new ImageData(width, height);
    for (let k = 0; k < a.length; k += 4) {
      let delta = 0;
      for (let c = k; c < k + 3; c++) {
        delta += Math.abs(a[c]! - b[c]!);
        blend.data[c] = (a[c]! + b[c]!) / 2;
      }
      if (delta > 75) changed++;
      if (!overlay) continue;
      outline.data[k] = edges(a, k) ? 255 : 0;
      outline.data[k + 1] = outline.data[k + 2] = edges(b, k) ? 255 : 0;
      outline.data[k + 3] = blend.data[k + 3] = 255;
    }
    results.push(right.previousElementSibling!.textContent + " | changed pixels " + (100 * changed / (width * height)).toFixed(2) + "%");
    if (overlay) for (const data of [blend, outline]) {
      const fig = document.createElement("figure"), caption = document.createElement("figcaption");
      caption.textContent = data === blend ? "50% blend" : "Reference edges red / render cyan / agreement white";
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      c.getContext("2d")!.putImageData(data, 0, 0);
      fig.append(caption, c);
      document.body.append(fig);
    }
  }
  return results;
}

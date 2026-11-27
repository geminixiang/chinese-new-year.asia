export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

export async function ensureFont(text, family = "Noto Serif TC", weight = 900) {
  if (!document.fonts?.load) return;
  try {
    await Promise.race([
      document.fonts.load(`${weight} 64px "${family}"`, text),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]);
  } catch {}
}

function canvasBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export async function downloadCanvas(canvas, filename) {
  const blob = await canvasBlob(canvas);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export function canShareFiles() {
  if (!navigator.canShare || !navigator.share) return false;
  try {
    return navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

export async function shareCanvas(canvas, filename, text) {
  const blob = await canvasBlob(canvas);
  if (!blob) return false;
  try {
    await navigator.share({ files: [new File([blob], filename, { type: "image/png" })], text });
    return true;
  } catch {
    return false;
  }
}

export function onVisible(element, callback) {
  if (!("IntersectionObserver" in window)) {
    callback(true);
    return;
  }
  new IntersectionObserver((entries) => {
    entries.forEach((entry) => callback(entry.isIntersecting));
  }, { threshold: 0.2 }).observe(element);
}

/**
 * The page has to open whatever the computer's graphics can do, so this returns null instead of throwing.
 * The browser also refuses when it would have to draw on the processor, which freezes the page.
 */
export function openGl(cv, options) {
  try {
    return cv.getContext("webgl2", { ...options, failIfMajorPerformanceCaveat: true });
  } catch (e) {
    console.error(e);
    return null;
  }
}

/** Average seconds per frame. A long gap (a hitch, or coming back to the tab) counts for half a second at most. */
export const smooth = (avg = 0, dt) => avg * 0.92 + Math.min(dt || 0, 0.5) * 0.08;

/** Under ten frames a second the page is hard to use: go to the lowest detail, then stop. */
export const TOO_SLOW = 0.1;

/** Stops a film for good and leaves the words. */
export function giveUp(film) {
  film.free();
  film.dead = true;
  film.cv.style.visibility = "hidden";
}

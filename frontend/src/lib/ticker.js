/* setInterval that keeps ticking at full speed while the tab is in the background.
 * Browsers throttle page timers in hidden tabs (down to ~1 run per minute after a few minutes), which delayed
 * notification sounds. Timers inside a Web Worker are not throttled that way, so the worker does the counting and the
 * page just reacts to each tick. Falls back to a normal setInterval if workers are unavailable. */
const WORKER_SRC = "let t;onmessage=(e)=>{clearInterval(t);if(e.data>0)t=setInterval(()=>postMessage(0),e.data);};";

export function backgroundInterval(fn, ms) {
  try {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = () => fn();
    worker.postMessage(ms);
    return () => { worker.postMessage(0); worker.terminate(); };
  } catch {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }
}

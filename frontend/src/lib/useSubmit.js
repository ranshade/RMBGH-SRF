import { useState } from "react";

/** Runs an async save; keeps the dialog open and exposes the server message if it fails. */
export function useSubmit(onClose) {
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  async function run(fn) {
    setBusy(true); setServerError("");
    try { await fn(); onClose(); }
    catch (e) { setServerError(e.message || "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }
  return { busy, serverError, run };
}

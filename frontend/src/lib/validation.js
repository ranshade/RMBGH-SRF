import { useState } from "react";

/* ----------------------------------------------------------------------------
 * Small, dependency-free validation helpers used by every form in the portal.
 * A rule is a function (value, allValues) => errorMessage | undefined.
 * Put `required()` first in a list; the other rules ignore empty values.
 * ------------------------------------------------------------------------- */

const NAME_RE = /^[\p{L}][\p{L} .'’-]*$/u;
export const USERNAME_RE = /^[A-Za-z0-9._-]+$/;

export const normalizeSpaces = (s) => String(s ?? "").trim().replace(/\s+/g, " ");

export const required = (label) => (v) => (normalizeSpaces(v) === "" ? `${label} is required.` : undefined);
export const minLength = (label, n) => (v) => {
  const s = normalizeSpaces(v);
  return s !== "" && s.length < n ? `${label} must be at least ${n} characters.` : undefined;
};
export const maxLength = (label, n) => (v) => (String(v ?? "").length > n ? `${label} must be ${n} characters or fewer.` : undefined);
export const personName = (label) => (v) => {
  const s = normalizeSpaces(v);
  return s !== "" && !NAME_RE.test(s) ? `${label} may only contain letters, spaces, periods, apostrophes, or hyphens.` : undefined;
};
export const pattern = (re, message) => (v) => {
  const s = String(v ?? "");
  return s !== "" && !re.test(s) ? message : undefined;
};
export const hasLetter = (label) => (v) => (normalizeSpaces(v) !== "" && !/\p{L}/u.test(v) ? `${label} must contain letters.` : undefined);
export const oneOf = (label, list) => (v) => (list.includes(v) ? undefined : `Select a valid ${label.toLowerCase()}.`);

/** Password rules are not trimmed — spaces are legitimate password characters. */
export const passwordRequired = (label = "Password") => (v) => (String(v ?? "") === "" ? `${label} is required.` : undefined);
export const passwordMin = (n = 10) => (v) => (String(v ?? "") !== "" && String(v).length < n ? `Password must be at least ${n} characters.` : undefined);
export const passwordMax = (n = 200) => (v) => (String(v ?? "").length > n ? `Password must be ${n} characters or fewer.` : undefined);
export const passwordStrength = () => (v) => {
  const s = String(v ?? "");
  return s !== "" && (!/[A-Za-z]/.test(s) || !/\d/.test(s)) ? "Password must contain at least one letter and one number." : undefined;
};
export const sameAs = (otherKey, message) => (v, all) => (String(v ?? "") !== String(all[otherKey] ?? "") ? message : undefined);

export const integerBetween = (label, min, max, maxMessage) => (v) => {
  const s = String(v ?? "").trim();
  if (s === "") return undefined;
  if (!/^\d+$/.test(s)) return `${label} must be a whole number.`;
  const n = Number(s);
  if (n < min) return `${label} must be at least ${min}.`;
  if (n > max) return maxMessage || `${label} must be ${max} or less.`;
  return undefined;
};
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** value must be a YYYY-MM-DD date on/after `min()` (and optionally within `maxDays` of it) */
export const dayOnOrAfter = (label, min, message, maxDays, maxMessage) => (v, all) => {
  if (!v) return undefined;
  if (!ISO_DAY.test(v) || Number.isNaN(Date.parse(v))) return `${label} must be a valid date.`;
  const floor = typeof min === "function" ? min(all) : min;
  if (floor && v < floor) return message;
  if (maxDays && floor) { const span = (Date.parse(v) - Date.parse(floor)) / 86400000; if (span > maxDays) return maxMessage; }
  return undefined;
};

export function validate(values, rules) {
  const errors = {};
  for (const [key, fns] of Object.entries(rules)) {
    for (const fn of fns) {
      const message = fn(values[key], values);
      if (message) { errors[key] = message; break; }
    }
  }
  return errors;
}

/**
 * Form state + validation. `getRules(values)` returns { field: [rules] } and may depend on the values
 * (e.g. password only required for certain roles). Errors only show after the first submit attempt
 * (never from clicking around), and the first invalid field is focused on a failed submit.
 */
export function useForm(initial, getRules, options = {}) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const errors = validate(values, getRules(values));
  // Errors are never shown just because a field was clicked or left: only after the person presses submit.
  const shown = (k) => (submitted ? errors[k] : undefined);
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));
  const touch = (k) => setTouched((p) => (p[k] ? p : { ...p, [k]: true }));
  const aria = (k) => ({ "aria-invalid": shown(k) ? true : undefined, "aria-describedby": shown(k) ? `${k}-error` : undefined });

  return {
    values, set, setValues, errors, shown, submitted,
    isValid: Object.keys(errors).length === 0,
    /** props for <Input/> and <Textarea/> */
    bind: (k) => ({ id: k, name: k, value: values[k] ?? "", onChange: (e) => set(k, e.target.value), onBlur: () => touch(k), ...aria(k) }),
    /** props for <Select/> root */
    bindSelect: (k) => ({ value: values[k] ?? "", onValueChange: (v) => { set(k, v); touch(k); } }),
    /** props for <SelectTrigger/> */
    triggerProps: (k) => ({ id: k, onBlur: () => touch(k), ...aria(k) }),
    handleSubmit: (fn) => async (e) => {
      e?.preventDefault?.();
      setSubmitted(true);
      if (Object.keys(errors).length) {
        const form = e?.currentTarget;
        requestAnimationFrame(() => form?.querySelector?.('[aria-invalid="true"]')?.focus?.());
        return;
      }
      return fn(values);
    },
  };
}

/** Same as useForm (all forms now show errors on submit only); kept so older imports keep working. */
export const useSubmitForm = (initial, getRules) => useForm(initial, getRules);

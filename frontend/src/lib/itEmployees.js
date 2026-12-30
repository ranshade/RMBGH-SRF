import { compareByLastName } from "@/lib/names";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/* The names come from the IT Admin user accounts. */
const KEY = "srp_it_employee";
export const getActingEmployee = () => localStorage.getItem(KEY) || "";
export const saveActingEmployee = (name) => (name ? localStorage.setItem(KEY, name) : localStorage.removeItem(KEY));

export function useItEmployees(enabled = true) {
  const [names, setNames] = useState([]);
  useEffect(() => {
    if (!enabled) return;
    api("/it-employees").then((r) => {
      setNames([...r.data].sort(compareByLastName));
      if (getActingEmployee() && !r.data.includes(getActingEmployee())) saveActingEmployee("");
    }).catch(() => {});
  }, [enabled]);
  return names;
}

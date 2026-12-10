/* IT employees who share the Super Admin account. Keep in sync with backend/app/Support/ItEmployees.php. */
export const IT_EMPLOYEES = [
  "Colin Arias",
  "Sharmaine Dy Banquiles",
  "Jan Bert Doquenia",
  "John Benedict Fernando",
  "John Carlo Goco",
  "Ruel Subaran",
  "Michael Villamor",
];

const KEY = "srp_it_employee";
export const getActingEmployee = () => { const n = localStorage.getItem(KEY); return IT_EMPLOYEES.includes(n) ? n : ""; };
export const saveActingEmployee = (name) => (name ? localStorage.setItem(KEY, name) : localStorage.removeItem(KEY));

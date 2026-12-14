export const ASSET_STATUSES = ["In use", "In storage", "Under repair", "Defective", "Disposed"];
// Suggestions only; anything already in the inventory is added to the dropdowns automatically.
export const ASSET_TYPES = ["Desktop", "All-in-One", "Laptop", "Monitor", "Printer", "Server", "Network device", "UPS / Power", "Peripheral", "Other"];
export const CONNECTIONS = ["WiFi", "LAN"];
export const POWER_SUPPLIES = ["UPS", "None"];
export const isUps = (v) => /ups/i.test(v || "");

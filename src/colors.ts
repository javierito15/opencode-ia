const RESET = "\u001b[0m";

function detectColorSupport(): boolean {
  if (process.env.NO_COLOR !== undefined) return false;

  const force = process.env.FORCE_COLOR;
  if (force !== undefined && force !== "0") return true;

  if (process.env.TERM === "dumb") return false;
  return process.stdout.isTTY === true;
}

const ENABLED = detectColorSupport();

function wrap(open: string): (text: string) => string {
  return (text) => (ENABLED ? `\u001b[${open}m${text}${RESET}` : text);
}

export const cyan = wrap("36");
export const cyanBold = wrap("1;36");
export const yellow = wrap("33");
export const green = wrap("32");
export const red = wrap("31");
export const dim = wrap("2");

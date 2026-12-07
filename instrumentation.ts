// Runs once when the server starts: look up the home page's example creator so its numbers are ready.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ peekCreator }, { EXAMPLE_USER }] = await Promise.all([import("./lib/api"), import("./lib/example")]);
  peekCreator(EXAMPLE_USER);
}

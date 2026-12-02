// never import @tfrc/marketing — this package uses the product dialect only.
// If you need a marketing component, it lives in a separate repo.

import "@tfrc/product";

export function bootstrap() {
  document.body.setAttribute("data-theme", "finance");
}

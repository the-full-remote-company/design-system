#!/usr/bin/env node
// Re-exposes @tfrc/foundation's consumer check so `<pm> exec tfrc-verify` works
// wherever @tfrc/product is a direct dependency. See decisions/0009.md.
require("@tfrc/foundation/bin/tfrc-verify");

#!/usr/bin/env node
// Re-exposes @tfrc/foundation's consumer check so a consumer's package script finds it
// wherever @tfrc/marketing is a direct dependency. See decisions/0012.md.
require("@tfrc/foundation/bin/tfrc-verify");

module.exports = {
  rules: {
    "no-restricted-imports": ["error", { name: "@tfrc/marketing", message: "Do not import from '@tfrc/marketing' here" }],
  },
};

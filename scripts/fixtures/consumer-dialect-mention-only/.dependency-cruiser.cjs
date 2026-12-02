/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-marketing-dialect",
      comment: "Products must never import the marketing dialect — wrong layer.",
      severity: "error",
      from: {},
      to: { path: "^@tfrc/marketing" },
    },
  ],
};

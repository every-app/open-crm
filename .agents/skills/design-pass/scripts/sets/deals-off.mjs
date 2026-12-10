// The populated workspace with deals turned off (states.sql, "deals-off").
const p = (name, path, extra = {}) => ({ name, path, ...extra });
export default [
  p("off-deals", "/deals"),
  p("off-company-sheet", "/companies?record=company:demo_co_dailypour"),
  p("off-overview", "/overview"),
];

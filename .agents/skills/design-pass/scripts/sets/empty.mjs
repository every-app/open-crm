// A workspace with nothing in it yet (states.sql, "empty"): first-run pages.
const p = (name, path, extra = {}) => ({ name, path, ...extra });

async function openDrawer(page, { width }) {
  if (width < 768) {
    await page.getByRole("button", { name: "Toggle sidebar" }).first().click();
    await page.waitForTimeout(400);
  }
}

export default [
  p("empty-contacts", "/contacts"),
  p("empty-companies", "/companies"),
  p("empty-overview", "/overview"),
  p("empty-deals-off", "/deals"),
  p("empty-nav", "/contacts", { widths: [390], run: openDrawer }),
  p("missing-record", "/contacts?record=contact:nope"),
];

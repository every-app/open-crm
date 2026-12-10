// Every page, sheet, dialog and menu once, on the seeded workspace
// (scripts/seed-demo.sql, then ../../seed-design.sql). Deals are on.
const p = (name, path, extra = {}) => ({ name, path, ...extra });

const SKELETONS =
  ".o-skeleton, .o-skel, .o-ghost, .animate-pulse, [data-slot=skeleton], [aria-busy=true]";

async function settle(page) {
  await page.waitForTimeout(500);
  await page
    .waitForFunction((s) => !document.querySelector(s), SKELETONS, {
      timeout: 12000,
    })
    .catch(() => {});
  await page.waitForTimeout(300);
}

/** Click the first visible element matching a role and name, then settle. */
const click = (role, name) => async (page) => {
  await page.getByRole(role, { name }).first().click({ timeout: 8000 });
  await settle(page);
};

/** On phones the sidebar is a drawer: open it first. */
async function openDrawer(page, { width }) {
  if (width < 768) {
    await page.getByRole("button", { name: "Toggle sidebar" }).first().click();
    await page.waitForTimeout(400);
  }
}

const MAYA = "contact:demo_ct_maya";
const LONG = "contact:dz_ct_long";
const POUR = "company:demo_co_dailypour";

export default [
  // Lists people work in, most seen first.
  p("contacts", "/contacts"),
  p("contact-sheet", `/contacts?record=${MAYA}`),
  p("contact-sheet-long", `/contacts?record=${LONG}`),
  p("contact-sheet-web", "/contacts?record=contact:dz_ct_bare"),
  p("contact-email-thread", `/contacts?record=${MAYA}&timeline=email`, {
    run: async (page) => {
      await page.getByText("Spring gear issue: kettle photos").first().click();
      await settle(page);
    },
  }),
  p("companies", "/companies"),
  p("company-sheet", `/companies?record=${POUR}`),
  p("company-sheet-long", "/companies?record=company:dz_co_long"),
  p("list-networking", "/contacts?list=demo_list_networking"),
  // A board mounts its loading cards after the page has text, so settle
  // again once it is there.
  p("list-board", "/contacts?list=demo_list_networking&view=board", {
    run: settle,
  }),
  p("list-outreach", "/companies?list=demo_list_outreach"),
  p("list-outreach-board", "/companies?list=demo_list_outreach&view=board", {
    run: settle,
  }),
  p("list-plain", "/contacts?list=demo_list_podcast"),
  p("overview", "/overview"),
  p("deals", "/deals"),
  p("deal-sheet", "/deals?record=deal:demo_deal_guide"),

  // Menus, dialogs and panels.
  p("switcher", "/contacts?k=true"),
  p("new-contact", "/contacts", { run: click("button", "New contact") }),
  p("new-company", "/companies", { run: click("button", "New company") }),
  p("filters", "/contacts", { run: click("button", "Filter") }),
  // On phones Views, Sort and Columns live in the "View options" sheet.
  p("views", "/contacts", { widths: [1280], run: click("button", "Views") }),
  p("columns", "/contacts", { widths: [1280], run: click("button", "Columns") }),
  p("view-options", "/contacts", {
    widths: [390],
    run: click("button", "View options"),
  }),
  p("more-menu", "/contacts", { run: click("button", "More actions") }),
  p("import", "/contacts", {
    run: async (page) => {
      await click("button", "More actions")(page);
      await page
        .getByRole("menuitem", { name: /Import/ })
        .first()
        .click({ timeout: 8000 });
      await settle(page);
    },
  }),
  p("selection", "/contacts", {
    run: async (page) => {
      const boxes = page.getByRole("checkbox");
      await boxes.nth(1).click();
      await boxes.nth(2).click();
      await settle(page);
    },
  }),
  p("fields-sheet", "/contacts?manageFields=contact"),
  p("new-list", "/contacts", {
    run: async (page, ctx) => {
      await openDrawer(page, ctx);
      await page.getByRole("button", { name: "New list" }).first().click();
      await settle(page);
    },
  }),
  p("nav-drawer", "/contacts", { widths: [390], run: openDrawer }),

  // Settings.
  p("settings", "/settings"),
  p("settings-connections", "/settings/connections"),
  p("settings-google", "/settings/connections/google"),
  p("settings-microsoft", "/settings/connections/microsoft"),
  p("settings-tracking", "/settings/tracking"),

  // Edges.
  p("filtered-empty", "/contacts?q=zzzznomatch"),
  p("not-found", "/nowhere"),
];

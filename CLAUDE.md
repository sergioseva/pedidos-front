# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Angular 22 order management system for a bookstore ("Libros Mario"). Manages orders (pedidos), clients, and a book catalog with ISBN lookup via OpenLibrary. Spanish-language codebase.

## Commands

- **Dev server**: `npm start` (requires Node 22+)
- **Build**: `ng build` (production: `ng build --configuration production`)
- **Unit tests**: `ng test`
- **Single test**: modify the spec file's `describe`/`it` to `fdescribe`/`fit`, then `ng test`
- **Lint**: `ng lint`

## Configuration

Backend URL is configured in `src/config.json`. Fallback URL (if config fails to load) is in `src/app/app.module.ts` inside the `APP_INITIALIZER` `catchError` block.

## Architecture

**Single-module Angular app** — all components eagerly loaded in `AppModule` (`src/app/app.module.ts`). No lazy loading or feature modules.

### Key directories under `src/app/`

- **`components/`** — Feature components: `pedido/` (single order), `pedidos/` (order list), `pedido-distribuidora/` (distributor orders), `cliente/`/`clientes/`, `libros/`, `venta/`/`ventas/`, `remito/`/`remitos/`, `comercio/`/`comercios/`, `estado-cuenta-consignacion/`, `login/`, `registro/`, `home/`, `impresiones/` (print)
- **`providers/`** — Domain services (despite the folder name, these are Angular services): `pedidos.service`, `clientes-service.service`, `libros.service`, `pedido-items.service`, `distribuidora.service`, `pedido-distribuidora.service`, `remitos.service`, `comercio.service`, `ventas.service`, `config.service`, `print-pedido.service`, `print-remito.service`
- **`services/`** — Core infrastructure: `auth.service` (JWT auth), `custom-http-client.service` (HTTP wrapper adding Bearer token)
- **`models/`** — TypeScript classes: `PedidoModel`, `ClienteModel`, `LibroModel`, `PedidoItemModel`, `UsuarioModel`, `DistribuidoraModel`, `RemitoModel`, `ComercioModel`, `ReciboModel`, `LiquidacionModel`
- **`guards/`** — `AuthGuard` protecting all routes except `/login` and `/registro`
- **`pipes/`** — `PedidoLibrosPipe`, `LibroImagenPipe`
- **`directives/`** — `DisableControlDirective`

### Routing

Defined in `src/app/app.routes.ts`. All authenticated routes use `AuthGuard`; admin-only screens use `AdminGuard`. A named outlet `'print'` handles print views via `PrintLayoutComponent` and its children (`printpedido`, `printremito`, `printrecibo`, `printestadocuenta`).

### Remitos and consignment

`RemitoComponent` and `RemitosComponent` are **shared by every remito type** and read `data.tipo` from the route (`remito`/`remitos` for returns to distributors, `remito-consignacion`/`remitos-consignacion` for consignment). Duplicating them was rejected: the delta is the destinatario, the labels and the printout, everything else is identical and would have drifted apart.

The consignment list asks the backend for a shop's **three** movement types at once (`CONSIGNACION,RETIRO,VENTA_CONSIGNACION`), otherwise the remitos produced by a settlement are invisible and cannot be reprinted. It also filters by type, by shop and by unpaid, and collects deferred payments. Payments can be **partial** (shops deposit what they can): the cobro dialog offers the whole saldo and accepts less, a partly paid sale shows "Pago parcial" with what was paid and what is owed and stays in the unpaid filter, and every payment is its own recibo with its own print button. "Unpaid" is the server's `pagado` (saldo under half a cent), not "has a recibo". The settlement dialog takes an optional `montoPago` too (empty = everything), and an optional **Descuento ($)**: money, not a percentage, subtracted from the net after the commission (never above it); the payment is capped at the net after the discount. The sale remito keeps it (`re_descuento`) and every screen and printout that shows the net (list, cobro dialog, remito, recibo, Consulta de Ventas) subtracts it and prints a "Descuento" line. Sale rows show the **net** amount alongside the cover total, since the net is what actually gets collected; the pair is only shown when a commission makes them differ, because otherwise it is the same figure printed twice.

`RemitosService.addRemitoItem` identifies a book by **ISBN and title together** (`claveLibro`), the same key the backend uses for balances. Matching on ISBN alone fails twice over in this catalog: many books have no ISBN at all, so every click added a fresh line instead of incrementing, and many others share a scientific-notation ISBN, so different titles would be merged into one. The key trims and lowercases, since catalog titles routinely carry leading spaces. Quantities are editable in the items grid and never drop below 1 — removing a book is what the delete button is for.

Its ten-column grid overflowed its `.container` by 27px with Bootstrap's default `.table` padding — enough for a permanent, annoying horizontal scrollbar and no more. The component tightens the cell padding and caps the column widths rather than hiding columns; the container keeps `overflow-x: auto` as a fallback for genuinely narrow screens. Measured at 0 overflow from 1280px up (`.container` caps at 1140px, so the figure does not change with the viewport).

Prices are editable per row there, saved on blur rather than on every keystroke, and rolled back on screen if the server rejects them. A per-shop button pulls current prices from the catalog and says how many titles found no ISBN match, since those still need editing by hand.

`EstadoCuentaConsignacionComponent` — shown to users as **"Consignaciones Actuales"** (route `consignaciones-actuales`) — is where copies are marked sold/returned and settled. It **loads nothing on entry**: the operator picks a shop or searches a book first. With many shops each holding many titles, listing everything is a long wait for something that has to be narrowed down anyway. The book search runs in the query, not on the loaded rows — filtering after fetching everything would defeat the point — and works with no shop selected, which answers "who has this book". The class and the backend endpoint still say *estado de cuenta*; the UI wording was changed because it read like a cash statement. After settling it **re-reads the balance from the server** rather than subtracting locally, and the server validates against the real balance anyway.

### Printing

Print views render into the named `print` outlet, which sits **beside** the primary outlet in `app.component.html`. A screen hides itself by putting `[class.isPrinting]="printService.isPrinting"` on its **outermost** element; `@media print` in `styles.css` hides that element's direct children, while `app-print-layout` — a sibling, not a child — stays visible.

Three rules here were each paid for with a real bug:

1. **The print rules carry `!important`.** `bootstrap.min.css` loads *after* `styles.css` (see the `styles` array in `angular.json`) and several of its display rules tie with `.isPrinting > *` at 0,1,0 specificity — `.card` declares `display: flex`. On a tie the later sheet wins, so without `!important` any screen whose direct children are cards printed its whole list behind the document. The older printing screens repeat the block in their component CSS, which Angular injects after Bootstrap; that local copy is now redundant.

2. **Teardown waits for `afterprint`.** Clearing the outlet as soon as `window.print()` returns removes the document from the DOM while the `isPrinting` class that hides the screen only lifts on the next change-detection pass. A 60s timer is the fallback so a browser that never fires the event cannot strand the app behind a hidden screen.

3. **Never print from a dialog, or right after closing one.** Printing from inside an ngx-bootstrap modal yields a blank sheet even though `.modal` is hidden by the print rules, and a SweetAlert whose promise resolves mid-teardown does the same. The root cause is not pinned; Bootstrap's own `@media print` block forces `@page{size:a3}` and `min-width:992px!important` on `body` and `.container`, which makes the interaction hard to predict. Printing from a plain screen works. So the settlement flow closes its modal and offers the documents from a panel on the page, and payment confirmation is a non-blocking toast with the printing left to the row's own button.

The shop detail can also be downloaded as `.xlsx`. The bytes are fetched through `CustomHttpClientService.getBlob` and saved with a temporary object URL, because a plain anchor link cannot carry the JWT header — same approach as the ventas report.

Multi-copy documents put `page-break-before: always` on every copy **but the first** (`.remito-page + .remito-page`). Using `page-break-after` on all of them makes the browser open one extra sheet that comes out blank — invisible on distributor returns, where the box label happened to fill it, but plainly wrong everywhere else.

A recibo prints by its sale remito **and** its number (`printrecibo/:remitoId/:reciboId`; without the number, the last payment), reading the recibos that come with the remito. A partial payment says so and adds the net of the remito, what was paid before and the saldo left; a single payment of the whole net prints exactly as before.

`PrintLayoutComponent` picks its heading from the outlet URL — every new print route needs its case there, or the document prints titled "NOTA DE PEDIDO" with the order footer.

### State Management

No NgRx/Redux. Services use RxJS `BehaviorSubject` for reactive state:
- `PedidosService` — current order state
- `AuthService` — login status

### API Communication

`CustomHttpClientService` wraps Angular `HttpClient`, automatically injecting JWT Bearer tokens from `localStorage`. All domain services use this wrapper. Base URL comes from `ConfigService` (loaded from `src/config.json`). Some API responses use HAL/HATEOAS format (`_embedded` property).

### Authentication

JWT tokens stored in `localStorage` (`'token'` and `'expira'` keys). Token decoded with `jwt-decode`. `AuthGuard` checks expiration before allowing route access.

### Models

`PedidoModel` has business logic methods: `calcularTotal()`, `addPedidoItem()`, `removePedidoItem()`. `RemitoModel` carries `re_tipo` and both possible destinatarios.

Note that list responses arrive as **plain JSON, not model instances**, so the getters defined on a model are unavailable there — screens that render a list compute those values with their own helper methods.

## Tests

`ng test` (Karma/Jasmine). On this machine:

```bash
CHROME_BIN=/usr/bin/google-chrome npx ng test --watch=false --browsers=ChromeHeadless
```

### Karma and the `glob` alert

Karma is deprecated upstream and pins `glob` 7, which has no patched release for its Dependabot advisory (the fix is in `glob` 14.0.6). It cannot be forced with an `overrides` entry: Karma's `file-list.js` uses the old `new Glob(pattern, opts)` event/callback API that `glob` 9+ removed, so the test run would break. The alert was dismissed on GitHub as *tolerable risk* on 11 Dec 2026 — it only runs in development and CI, never in what is served. Dependabot will keep logging a failed `glob` update attempt for the same reason; that is not the project CI. The real fix is migrating the suite to Vitest (Angular's `@angular/build:unit-test`), which means rewriting the Jasmine-specific parts (`jasmine.createSpy`, `and.returnValue`, …) of the specs.

Everything else `npm audit fix --legacy-peer-deps` reports can just be applied: those packages are test and dev-server tooling, and after the December 2026 round the production bundle came out byte-identical, so it needed no deploy. Comparing the `dist/` hashes before and after is a cheap way to confirm that.

Build expectations from dates in **local** time, never `toISOString()` — the components format with `DatePipe`, which is local by design (a till report's "Hoy" must mean today in the shop). Comparing a local value against a UTC expectation makes tests fail every evening after 21:00 in UTC-3.

## Remito drafts

A remito in progress is persisted to `localStorage` so closing the screen does not cost the whole load — these can run to dozens of books. `RemitosService` hooks the persistence to the `currentRemito` emission rather than to each mutation: every change already flows through there, so adding, removing and quantity edits are covered without remembering to call anything.

What gets stored is the rule that drives the whole lifecycle: an empty or finalized remito **erases** its draft, so saving and starting over clean up on their own with no extra code. That rule needs `skip(1)` on the subscription and it is not optional: a `BehaviorSubject` replays its seed the moment anyone subscribes, and the seed is an empty remito — without skipping it, constructing the service (that is, loading the page) read as "the remito was emptied" and wiped the draft before anything could restore it. "Empty erases" may only mean a real emptying. Drafts are keyed by `re_tipo`, otherwise walking into the consignment screen would restore a devolución.

The draft is kept in **two places**: `localStorage` written on every change, and the server debounced 1.5s behind it (`PUT /remitos/borrador`, one row per user and tipo). Browser-only was not enough — a browser set to clear site data on close loses it, and it never follows the operator to another machine. On restore both copies are read and the **newer wins**: neither is reliably ahead, since the server lags by the debounce and the browser copy can be stale or from another machine.

Recovery is announced on screen with a discard button. Restoring silently would leave the operator unsure whether the items are stale, and reiniciar now asks before throwing away a loaded remito. Storage failures are swallowed: the draft is a convenience and must never block the load.

## Dates

The API sends dates as ISO instants with an explicit offset (`2026-08-23T00:30:00.000+00:00`), so the `date` pipe must be given **`'-0300'`** — Argentina is UTC−3. Every template said `'+0300'`, which rendered six hours ahead: anything created after 21:00 showed the next day's date, and the screens that print a time (ventas, clientes) showed the wrong hour outright. It went unnoticed for a long time because with only a date on screen it is wrong just a few hours a day.

The remito and pedido lists show date **and** time (`dd/MM/yyyy HH:mm`): one day can hold a shop's delivery, pickup and sale, and without the hour there is no way to tell what happened first. Both `pe_fecha` and `re_fecha` store a real timestamp, so the hour is meaningful and not a row of `00:00`.

## Señas and Consulta de Ventas

A pedido with a seña must say how it was paid (`medioPago`): it is money in, and Caja adds it to that account on the pedido's date. When the customer picks the books up, the venta screen offers that customer's señado pedidos; choosing one sends `pedidoId`, the server copies the seña into the venta, and the screen shows "A cobrar" (total minus seña) because that is what goes into Caja. The ticket total stays the full price. Choosing the pedido also **loads its books** when the ticket is empty (and takes them out again if the pedido is changed or removed): without them the total was 0 and "A cobrar" showed minus the seña, which users read as the seña being rounded. The ticket takes an optional **Descuento $** (money, not a percentage) under the subtotal: `VentaModel.total` is subtotal minus discount, which is what the server stores in `ve_total`, so "A cobrar", the split payment and the confirmation all follow it; Consulta de Ventas shows "desc. $X" under the total. "Agregar otro medio de pago" adds as many medios as needed (`VentaModel.otrosPagos`, one row each with its amount); the first one then needs its amount too (`montoPrincipal`), and the screen shows what is missing or left over. Same rules as the server: no medio repeats, each part above 0, together **exactly** what is collected — the difference is never filled in silently. Consulta de Ventas and the Caja sale detail show them all.

Consulta de Ventas is open to every user. A non-admin gets only today's and yesterday's sales (the backend clips any range to that; the screen just offers Hoy / Ayer / Hoy y ayer and no date inputs) — no totals, per-day table, Excel, delete, or supplier/margin columns — and the backend sends them a `VentaHistorialDTO` without those fields, so hiding them here is not the protection, just not asking for what would be refused.

The listing also shows **consignment sales** (a shop's `VENTA_CONSIGNACION` remitos, `GET /ventas/consignacion`) merged by date and marked "Consignación", with the shop where the customer goes. Their total is the cover price, so under it the row shows the **net** the shop pays (`neto`, total minus the frozen `comision`) — what actually enters Caja; read alone, the cover total looked like it had entered Caja whole. They are not counter sales: they never add to the totals above (the shop pays for them) and cannot be deleted here. Their rows are keyed `c<id>` vs `v<id>` because remito and venta ids collide. The admin edits their supplier through `PUT /remitoitems/{id}/proveedor` — the fix for a sale whose delivery had no supplier, which otherwise never reaches Pendientes de Facturar. A failing consignment query must not take down the counter list, so it degrades to empty. An expanded sale and its detail share one tint and an amber mark on the left, and the books sit indented in their own white card with a smaller table (not `.table`), so a book row never reads as another sale; backgrounds go on the cells because the global hover paints the row.

## Shareable links

A screen that someone may want to send keeps **what it is showing in the URL** (query params), so copying the address — or the "Copiar link" button (`app-copiar-link`) — gives the other person the same view. `UrlEstadoService` reads the params once in `ngOnInit` and rewrites them on every search, filter change or opened row, with `replaceUrl` so the history does not fill up with filters ("Atrás" still goes to the previous screen). The route is the same, so Angular reuses the component and writing never re-initialises it.

Dates are always written **explicitly** (`desde`, `hasta`); the preset (`rango`) is written too, but on reading it is only highlighted if it still means the same dates — a link saying "Hoy" opened tomorrow must show what was seen, not today. Without params each screen opens as it always did.

| Screen | Params |
|---|---|
| Consulta de ventas | `desde`, `hasta`, `rango`, `q`, `abierta` (rows opened, `v<id>` counter / `c<id>` consignment — ids collide), scrolled into view |
| Consulta de pedidos | `desde`, `hasta`, `rango`, `q`, `pedido` (opens its detail dialog; closing it removes the param) |
| Remitos (both kinds) | `desde`, `hasta`, `rango`, `q`, `tipo`, `negocio`, `impagos`, `sinpagar`, `remito` (row highlighted and scrolled to; each row has a button that copies its own link) |
| Consignaciones actuales | `negocio`, `libro` — marks in progress are a half-done settlement and never travel |
| Facturas | `tipo`, `cuenta`, `distribuidora`, `factura` (row highlighted; the number has a button that copies its own link) |
| Caja | `desde`, `hasta`, `rango`, `detalle` (`ORIGEN-id`, e.g. `VENTA-33`: opens that movement's detail dialog) |
| Resumen de Cuenta por Distribuidor (`/facturas-pendientes`) | `cuenta` (the account whose detail is open; adds a history entry, so Back returns to the list) |
| Gastos | `mes` (`yyyy-MM`); each gasto already had its own route, `/gasto/:id` |

The link only shows what the opener may see: an employee opening an admin's link to last month's sales still gets today and yesterday, because the server clips it. Someone without a session goes through login and comes back to the full link: `AuthGuard`, `ContabilidadGuard` and `AdminGuard` all pass `state.url`, query included (the last two used to send a logged-out user to /home, which lost the link). Template refs named like a component property shadow it in the template (`#termino` vs `termino`), which is why those inputs became `#inputTermino`.

## Menu clicks and Back

Clicking the menu item of the screen you are on **starts that screen over** (`MenuReuseStrategy`). Angular reuses the component for the same route, so the click used to do nothing and leaving a detail meant visiting another screen first. Menu links carry `[info]="desdeMenu"`, which is how the strategy tells them from a filter being written to the URL; it needs `onSameUrlNavigation: 'reload'`. Routes with `data.formulario` are never restarted, so a stray click cannot throw away a sale being loaded: **mark any new data-entry screen in the menu that way**. Consignaciones actuales asks first if there are marks not settled (`confirmarReinicioGuard`).

A detail opened inside a screen must add a history entry so Back closes it: `UrlEstadoService.abrirDetalle` / `cerrarDetalle` for dialogs (Caja, Pedidos). `cerrarDetalle` writes nothing if the param is already gone, because the dialog also closes when leaving the screen and it used to write its filters on the next one. Printing does not touch the URL (`SIN_TOCAR_LA_URL`): it used to drop the params, and Back returned to the printed document.

## Screen theme and side menu

The menu is a collapsible sidebar (`NavbarComponent`, still `app-navbar`): groups open and close, and the whole menu shrinks to a 72px icon rail whose groups show on hover. Both choices persist in `localStorage` (`menuColapsado`, `menuGruposAbiertos`); with nothing saved it starts narrow below 1400px, which is also what keeps the remito grid from overflowing at 1280–1400 (rail 72px + content padding leaves ≥1140px). The group of the current route is opened and highlighted. It renders only with a session, so the login page is full width. Routes live in `GRUPOS_MENU`; a spec checks none of the old menu's routes was lost.

The theme is the `@media screen` block at the end of `styles.css`, every selector prefixed with `body`. Both halves of that are load-bearing:

- **`body` prefix**: `bootstrap.min.css` loads *after* `styles.css` and wins every specificity tie, so much of the older theme above never applied on screen — the white page, the blue `.btn-primary`, the blue `.text-hint` labels. Reordering `angular.json` fixed the screen but changed printing.
- **`@media screen`**: printed documents are laid out against the old cascade, and the new table padding alone re-wrapped remito lines. With the theme screen-only, remito, pedido and recibo PDFs match master (text identical, page images identical within a couple of anti-aliasing pixels). Any new theme rule goes inside that block; check a printout against master if you touch anything outside it.

Bootstrap also declares its own `:root` (`--primary` blue, `--info`, `--success`…), loaded later, so `var(--primary)` was blue on screen all along — the cause of most of the "blue things". The theme's variables sit on `html:root` to win, and the few rules that compete with a bare Bootstrap element rule (`body` font and background, `a`) use `html body`. Type: Plus Jakarta Sans for text, Fraunces for page titles (`h1`–`h3`, `.section-title`; subsection titles at `font-size: 1rem` stay sans). Clicked buttons and links lose Bootstrap's blue focus outline; keyboard focus (`:focus-visible`) gets an amber one.

When re-checking printouts in headless Chrome, compare against a run of the previous code made at the same moment: the fallback font Chrome picks for Bootstrap's system stack changed between runs on the same code (Inter one time, Liberation Sans another), which looks like a regression and is not.

The app shell keeps Bootstrap's `.container` around both outlets (`.container.app-content`) and only overrides its width and padding on screen, for the same reason.

### Phones

Everything for small screens is `@media screen and (max-width: 767px)` ("Celular" block in `styles.css`, plus navbar and app component CSS); `PANTALLA_CHICA` in the navbar uses the same cut. `screen` matters: an A4 page is narrower than 767px, so without it the rules would reach the printed remitos.

- The menu is a drawer opened from a top bar (`cajonAbierto`); the "collapsed" preference is ignored there (`angosto`).
- `TablaMovilDirective` applies itself to every `table.table`. With more than 4 columns it adds `tabla-tarjetas` and labels each cell from the header (`data-label`), and the CSS shows each row as a card. A new table needs nothing, only a `<thead>` with column names; the card title is the first match in `PRINCIPALES`.
- Card cells have a transparent background, so a highlighted row must be painted on the `tr`, not on its cells.

### Icons

Templates still say `<i class="fa fa-trash">` (Font Awesome 4), but on screen `src/iconos.css` swaps each glyph for a line SVG used as a mask on `::before`, painted with `currentColor`. Nothing in the HTML or the specs changes, and an `fa-*` with no entry there still shows the old glyph instead of vanishing. The file is generated by `scripts/generar-iconos.py`: add the name and its 24×24 strokes there and rerun, never edit the CSS by hand. It is `@media screen` only, and loads after `font-awesome.min.css` in `angular.json`. A sweep of every route found no unmapped icon at the time; printouts compared identical to master.

## Forms that create records

`ComercioComponent`, `DistribuidoraComponent` and `ClienteComponent` guard against double submission with a `guardando` flag that both disables the button and short-circuits a re-entrant `onSubmit`. Without it the button was only disabled by an invalid form, never while the request was in flight, so two clicks — or Enter followed by the button — created two records. It never showed up locally because the response comes back instantly; over the network that window is hundreds of milliseconds and there was no spinner to suggest anything was happening. Any new create form needs the same guard.

`UsuarioComponent` is safe by accident: it opens a blocking SweetAlert before firing. `ConfiguracionRemitoComponent` updates a single row, so it cannot duplicate.

## Linting Rules

ESLint with `@angular-eslint` and `@typescript-eslint`. Config in `eslint.config.js` (ESLint 9 flat config). The app is deliberately NgModule-based with constructor injection, `*ngIf`/`*ngFor` and `ChangeDetectionStrategy.Eager`, so `prefer-standalone`, `prefer-inject`, `prefer-control-flow` and `prefer-on-push-component-change-detection` are off; `main.ts` provides `provideZoneChangeDetection()` because Angular 21+ defaults to zoneless.
- Single quotes, semicolons required, triple-equals enforced
- Max line length: 140 characters
- Component prefix: `app-`

## Deployment

Multi-stage Dockerfile: Node 22 builder (`@angular/build:application`, esbuild) → Nginx Alpine. Output goes to `dist/libreria/`.

## Resultado del Mes

Two different things on one screen: `posicion` (Caja total and Ganancia total, a snapshot at the end of the month, today for the current one, opening balance included) and what happened in the month (sales, consignment, expenses). Partner balances arrive with the sign of their account, so they are shown negated: negative means they hold the shop's money and it adds to Caja total. The formulas live in the backend (`PosicionService`).

## Pendientes de Facturar

On screen the list is called "Resumen de Cuenta por Distribuidor" (menu and title) and the detail of one account "Pendientes de Facturación"; the route is still `/facturas-pendientes`, so old links keep working.

The list of accounts shows everything owed to each: books sold and not billed yet (`montoPendiente`), unpaid invoices net of credit notes (`facturasSinPagar`, the same figure as "Deuda total" in Facturas) and their sum (`deudaTotal`, computed by the backend). Before, the debt was split over two screens and the user could not match it with her own sheet. The backend also sends `totalPendiente`, the same books at retail price; it is left out of the list on purpose, since next to the amounts owed it was read as another debt.

With an invoice chosen and books ticked, the screen compares them: invoice amount, minus `montoAsignado` (what it already had), minus the selection → "Faltan" / "Sobran" / "Coincide". A user once left one book unticked and read the gap as the system miscalculating. Up to $10 counts as rounding, since the supplier's list price can differ by a peso from the one it was sold at. It warns and never blocks: an invoice can be assigned in several goes. It compares against `monto`, not `montoAPagar`, because credit notes lower the payment, not the books billed. Editing a row's margin recalculates its amount.

## Facturas and credit notes

A credit note is applied to an invoice of the same account from its row ("Aplicar a una factura", then Cambiar / Quitar). The choices come from the server by account, not from the grid, which may be filtered by type; paid invoices are offered too, because that is how a note already deducted from a past payment gets corrected in Caja. An invoice with notes shows the discount and "A pagar" / "Se pagó" with the net, and the payment dialog says the net. Deuda total counts each pending invoice net of its notes and subtracts only the notes applied to nothing — an applied note has already lowered its invoice or been spent. Notes ticked "aplicada" before this existed show a hint asking for the invoice. When the notes cover the whole invoice there is nothing to pay: the check button becomes "Marcar como saldada", asks only the date (no medio) and the row shows "Saldada con notas de crédito". Each invoice with something left to pay also has a button to load a credit note for it: it opens the same panel with account, type and the note box locked, the amount proposed as what is left (editable, never above it — the panel shows what would remain), and saves through `crearNotaCredito`, which creates and applies it in one step. With up to four row actions the column wraps them two by two (component CSS); in one line the table overflowed.

## Saldos de caja

Caja shows two different things and they must not be confused: "Movimientos por medio de pago" (what moved in the chosen range, so it changes with the range) and "Saldo por cuenta" (`GET /caja/saldos`: what each account should hold, which does not). Cierre de Caja compares the count per account (efectivo, banco — cards included —, Mercado Pago) against that balance, live as it is typed. The balance starts from the most recent counted starting point: a saved cierre (valid from the 1st of the next month) or a **saldo inicial** loaded for any day (`POST /caja/saldoinicial`, from the Cierre de Caja screen) — the system went live mid-month (8 Dec 2026), when neither a November cierre (1–7 Dec unloaded) nor waiting for December's would do. When that point falls inside the period, movements count from it (`desde`) and the header says so. Without one both screens say so and show no "falta/sobra". Dollars are saved but never compared.

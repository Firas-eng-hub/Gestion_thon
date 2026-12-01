/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as backup from "../backup.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as days from "../days.js";
import type * as exports from "../exports.js";
import type * as lib_assignments from "../lib/assignments.js";
import type * as lib_attendance from "../lib/attendance.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_busy from "../lib/busy.js";
import type * as lib_dates from "../lib/dates.js";
import type * as lib_dayAccess from "../lib/dayAccess.js";
import type * as lib_dayOperators from "../lib/dayOperators.js";
import type * as lib_daySummary from "../lib/daySummary.js";
import type * as lib_exportSheets from "../lib/exportSheets.js";
import type * as lib_metrics from "../lib/metrics.js";
import type * as lib_overview from "../lib/overview.js";
import type * as lib_reportStats from "../lib/reportStats.js";
import type * as lib_xlsx_build from "../lib/xlsx/build.js";
import type * as lib_xlsx_chartXml from "../lib/xlsx/chartXml.js";
import type * as lib_xlsx_dataSheet from "../lib/xlsx/dataSheet.js";
import type * as lib_xlsx_detailSheets from "../lib/xlsx/detailSheets.js";
import type * as lib_xlsx_inject from "../lib/xlsx/inject.js";
import type * as lib_xlsx_presenceBook from "../lib/xlsx/presenceBook.js";
import type * as lib_xlsx_productionBook from "../lib/xlsx/productionBook.js";
import type * as lib_xlsx_refs from "../lib/xlsx/refs.js";
import type * as lib_xlsx_theme from "../lib/xlsx/theme.js";
import type * as operators from "../operators.js";
import type * as presence from "../presence.js";
import type * as purge from "../purge.js";
import type * as referentiel from "../referentiel.js";
import type * as reports_charts from "../reports/charts.js";
import type * as reports_data from "../reports/data.js";
import type * as reports_excel from "../reports/excel.js";
import type * as reports_html from "../reports/html.js";
import type * as reports_mailer from "../reports/mailer.js";
import type * as reports_send from "../reports/send.js";
import type * as runs from "../runs.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  backup: typeof backup;
  crons: typeof crons;
  dashboard: typeof dashboard;
  days: typeof days;
  exports: typeof exports;
  "lib/assignments": typeof lib_assignments;
  "lib/attendance": typeof lib_attendance;
  "lib/auth": typeof lib_auth;
  "lib/busy": typeof lib_busy;
  "lib/dates": typeof lib_dates;
  "lib/dayAccess": typeof lib_dayAccess;
  "lib/dayOperators": typeof lib_dayOperators;
  "lib/daySummary": typeof lib_daySummary;
  "lib/exportSheets": typeof lib_exportSheets;
  "lib/metrics": typeof lib_metrics;
  "lib/overview": typeof lib_overview;
  "lib/reportStats": typeof lib_reportStats;
  "lib/xlsx/build": typeof lib_xlsx_build;
  "lib/xlsx/chartXml": typeof lib_xlsx_chartXml;
  "lib/xlsx/dataSheet": typeof lib_xlsx_dataSheet;
  "lib/xlsx/detailSheets": typeof lib_xlsx_detailSheets;
  "lib/xlsx/inject": typeof lib_xlsx_inject;
  "lib/xlsx/presenceBook": typeof lib_xlsx_presenceBook;
  "lib/xlsx/productionBook": typeof lib_xlsx_productionBook;
  "lib/xlsx/refs": typeof lib_xlsx_refs;
  "lib/xlsx/theme": typeof lib_xlsx_theme;
  operators: typeof operators;
  presence: typeof presence;
  purge: typeof purge;
  referentiel: typeof referentiel;
  "reports/charts": typeof reports_charts;
  "reports/data": typeof reports_data;
  "reports/excel": typeof reports_excel;
  "reports/html": typeof reports_html;
  "reports/mailer": typeof reports_mailer;
  "reports/send": typeof reports_send;
  runs: typeof runs;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};

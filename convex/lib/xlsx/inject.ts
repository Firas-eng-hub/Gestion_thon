import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { chartXml, type ChartSpec } from "./chartXml";

/** Un graphique posé sur une feuille, de la cellule (col, row) sur cols × rows cellules (0 = première). */
export type ChartPlacement = { col: number; row: number; cols: number; rows: number; spec: ChartSpec };
/** Barres de données ou échelle de couleurs sur une plage (ex. "C3:C20"). */
export type CellVisual = { sqref: string; kind: "bar"; color: string } | { kind: "scale"; sqref: string; low: string; high: string };
export type SheetExtras = { charts?: ChartPlacement[]; visuals?: CellVisual[] };

const CT_CHART = "application/vnd.openxmlformats-officedocument.drawingml.chart+xml";
const CT_DRAWING = "application/vnd.openxmlformats-officedocument.drawing+xml";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const argb = (c: string) => "FF" + c.replace("#", "").toUpperCase();

function anchor(p: ChartPlacement, i: number) {
  const pos = (col: number, row: number) => `<xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff>`;
  return `<xdr:twoCellAnchor editAs="oneCell"><xdr:from>${pos(p.col, p.row)}</xdr:from><xdr:to>${pos(p.col + p.cols, p.row + p.rows)}</xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Graphique ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="${REL}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
}

function visualXml(v: CellVisual, priority: number) {
  const rule =
    v.kind === "bar"
      ? `<cfRule type="dataBar" priority="${priority}"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="${argb(v.color)}"/></dataBar></cfRule>`
      : `<cfRule type="colorScale" priority="${priority}"><colorScale><cfvo type="min"/><cfvo type="max"/><color rgb="${argb(v.low)}"/><color rgb="${argb(v.high)}"/></colorScale></cfRule>`;
  return `<conditionalFormatting sqref="${v.sqref}">${rule}</conditionalFormatting>`;
}

/** Insère un élément avant le premier des éléments suivants présents (ordre imposé par le format), sinon avant la fin. */
function insertBefore(xml: string, fragment: string, followers: string[]) {
  for (const tag of followers) {
    const at = xml.indexOf(`<${tag}`);
    if (at >= 0) return xml.slice(0, at) + fragment + xml.slice(at);
  }
  const end = xml.lastIndexOf("</worksheet>");
  return xml.slice(0, end) + fragment + xml.slice(end);
}

const AFTER_CF = ["dataValidations", "hyperlinks", "printOptions", "pageMargins", "pageSetup", "headerFooter", "rowBreaks", "colBreaks", "ignoredErrors", "drawing", "legacyDrawing", "tableParts", "extLst"];
const AFTER_DRAWING = ["legacyDrawing", "legacyDrawingHF", "picture", "oleObjects", "controls", "webPublishItems", "tableParts", "extLst"];

/**
 * Ajoute à un classeur produit par write-excel-file des graphiques Excel natifs et des barres de données.
 * extras[i] s'applique à la feuille i + 1.
 */
export function decorateWorkbook(bytes: Uint8Array, extras: SheetExtras[]): Uint8Array {
  const files = unzipSync(bytes);
  let types = strFromU8(files["[Content_Types].xml"]);
  let chartNo = 0;
  extras.forEach((extra, i) => {
    const sheetPath = `xl/worksheets/sheet${i + 1}.xml`;
    if (!files[sheetPath]) return;
    let sheet = strFromU8(files[sheetPath]);
    if (extra.visuals?.length) sheet = insertBefore(sheet, extra.visuals.map((v, k) => visualXml(v, 100 + k)).join(""), AFTER_CF);
    const charts = extra.charts ?? [];
    if (charts.length) {
      const drawingNo = i + 1;
      const chartRels: string[] = [];
      charts.forEach((c, k) => {
        chartNo++;
        files[`xl/charts/chart${chartNo}.xml`] = strToU8(chartXml(c.spec));
        types = types.replace("</Types>", `<Override PartName="/xl/charts/chart${chartNo}.xml" ContentType="${CT_CHART}"/></Types>`);
        chartRels.push(`<Relationship Id="rId${k + 1}" Type="${REL}/chart" Target="../charts/chart${chartNo}.xml"/>`);
      });
      files[`xl/drawings/drawing${drawingNo}.xml`] = strToU8(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${charts.map(anchor).join("")}</xdr:wsDr>`,
      );
      files[`xl/drawings/_rels/drawing${drawingNo}.xml.rels`] = strToU8(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${chartRels.join("")}</Relationships>`,
      );
      types = types.replace("</Types>", `<Override PartName="/xl/drawings/drawing${drawingNo}.xml" ContentType="${CT_DRAWING}"/></Types>`);

      const relsPath = `xl/worksheets/_rels/sheet${i + 1}.xml.rels`;
      let rels = files[relsPath]
        ? strFromU8(files[relsPath])
        : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
      if (rels.includes("<Relationships") && rels.trim().endsWith("/>")) rels = rels.replace(/\/>\s*$/, "></Relationships>");
      const rid = "rIdDrawing1";
      rels = rels.replace("</Relationships>", `<Relationship Id="${rid}" Type="${REL}/drawing" Target="../drawings/drawing${drawingNo}.xml"/></Relationships>`);
      files[relsPath] = strToU8(rels);
      if (!sheet.includes('xmlns:r="')) sheet = sheet.replace("<worksheet ", `<worksheet xmlns:r="${REL}" `);
      sheet = insertBefore(sheet, `<drawing r:id="${rid}"/>`, AFTER_DRAWING);
    }
    files[sheetPath] = strToU8(sheet);
  });
  files["[Content_Types].xml"] = strToU8(types);
  return zipSync(files, { level: 6 });
}

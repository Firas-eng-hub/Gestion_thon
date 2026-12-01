import { escapeXml as esc } from "./refs";
import { SERIES, XL } from "./theme";

export type ChartSeries = { name: string; ref: string; values: number[]; color?: string; pointColors?: string[] };
export type ChartSpec = {
  type: "col" | "bar" | "line" | "pie" | "doughnut";
  title: string;
  categories: { ref: string; values: string[] };
  series: ChartSeries[];
  stacked?: boolean;
  /** Valeurs affichées sur les barres, points ou parts. */
  labels?: boolean;
  /** Format des nombres (axe et étiquettes). */
  numFmt?: string;
};

const hex = (c: string) => c.replace("#", "").toUpperCase();
const fill = (c: string) => `<a:solidFill><a:srgbClr val="${hex(c)}"/></a:solidFill>`;
const font = (sz: number, color: string, bold = false) =>
  `<a:defRPr sz="${sz}" b="${bold ? 1 : 0}">${fill(color)}<a:latin typeface="Calibri"/></a:defRPr>`;
const txPr = (sz: number, color: string, bold = false) =>
  `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>${font(sz, color, bold)}</a:pPr><a:endParaRPr lang="fr-FR"/></a:p></c:txPr>`;

const strCache = (values: string[]) =>
  `<c:strCache><c:ptCount val="${values.length}"/>${values.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join("")}</c:strCache>`;
const numCache = (values: number[], fmt: string) =>
  `<c:numCache><c:formatCode>${esc(fmt)}</c:formatCode><c:ptCount val="${values.length}"/>${values
    .map((v, i) => `<c:pt idx="${i}"><c:v>${Number.isFinite(v) ? v : 0}</c:v></c:pt>`)
    .join("")}</c:numCache>`;

function dLbls(spec: ChartSpec, pie: boolean) {
  if (!spec.labels) return "";
  const fmt = spec.numFmt ? `<c:numFmt formatCode="${esc(spec.numFmt)}" sourceLinked="0"/>` : "";
  const pos = pie ? '<c:dLblPos val="bestFit"/>' : spec.type === "line" ? '<c:dLblPos val="t"/>' : spec.stacked ? '<c:dLblPos val="ctr"/>' : '<c:dLblPos val="outEnd"/>';
  const color = pie || spec.stacked ? XL.white : XL.fg2;
  return `<c:dLbls>${fmt}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${txPr(800, color, pie || spec.stacked)}${spec.type === "doughnut" ? "" : pos}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`;
}

function series(spec: ChartSpec, s: ChartSeries, i: number) {
  const pie = spec.type === "pie" || spec.type === "doughnut";
  const color = s.color ?? SERIES[i % SERIES.length];
  const line = spec.type === "line";
  const spPr = line
    ? `<c:spPr><a:ln w="28575" cap="rnd">${fill(color)}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="5"/><c:spPr>${fill(color)}<a:ln><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:marker>`
    : `<c:spPr>${fill(color)}<a:ln><a:noFill/></a:ln></c:spPr>${pie ? "" : '<c:invertIfNegative val="0"/>'}`;
  const points = (s.pointColors ?? [])
    .map((c, idx) =>
      `<c:dPt><c:idx val="${idx}"/>${pie ? "" : '<c:invertIfNegative val="0"/>'}<c:bubble3D val="0"/><c:spPr>${fill(c)}<a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:dPt>`,
    )
    .join("");
  return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${esc(s.name)}</c:v></c:tx>${spPr}${points}${dLbls(spec, pie)}<c:cat><c:strRef><c:f>${esc(spec.categories.ref)}</c:f>${strCache(spec.categories.values)}</c:strRef></c:cat><c:val><c:numRef><c:f>${esc(s.ref)}</c:f>${numCache(s.values, spec.numFmt ?? "General")}</c:numRef></c:val>${line ? '<c:smooth val="0"/>' : ""}</c:ser>`;
}

function axes(spec: ChartSpec) {
  const horizontal = spec.type === "bar";
  const axisLine = `<c:spPr><a:ln w="9525">${fill(XL.line)}</a:ln></c:spPr>`;
  const cat = `<c:catAx><c:axId val="10"/><c:scaling><c:orientation val="${horizontal ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? "l" : "b"}"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${axisLine}${txPr(800, XL.fg2)}<c:crossAx val="20"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
  const val = `<c:valAx><c:axId val="20"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="${horizontal ? 1 : 0}"/><c:axPos val="${horizontal ? "t" : "l"}"/><c:majorGridlines><c:spPr><a:ln w="6350">${fill("#ece9e2")}</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="${esc(spec.numFmt ?? "General")}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${txPr(800, XL.fg3)}<c:crossAx val="10"/><c:crosses val="${horizontal ? "max" : "autoZero"}"/><c:crossBetween val="between"/></c:valAx>`;
  return cat + val;
}

function plot(spec: ChartSpec) {
  const sers = spec.series.map((s, i) => series(spec, s, i)).join("");
  const ids = '<c:axId val="10"/><c:axId val="20"/>';
  switch (spec.type) {
    case "pie":
      return `<c:pieChart><c:varyColors val="1"/>${sers}<c:firstSliceAng val="0"/></c:pieChart>`;
    case "doughnut":
      return `<c:doughnutChart><c:varyColors val="1"/>${sers}<c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>`;
    case "line":
      return `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${sers}<c:marker val="1"/>${ids}</c:lineChart>${axes(spec)}`;
    default: {
      const grouping = spec.stacked ? "stacked" : "clustered";
      const overlap = spec.stacked ? '<c:overlap val="100"/>' : "";
      return `<c:barChart><c:barDir val="${spec.type === "bar" ? "bar" : "col"}"/><c:grouping val="${grouping}"/><c:varyColors val="0"/>${sers}<c:gapWidth val="55"/>${overlap}${ids}</c:barChart>${axes(spec)}`;
    }
  }
}

/** Le XML d'un graphique Excel natif (DrawingML), avec les valeurs en cache pour l'affichage immédiat. */
export function chartXml(spec: ChartSpec): string {
  const showLegend = spec.series.length > 1 || spec.type === "pie" || spec.type === "doughnut";
  const legend = showLegend ? `<c:legend><c:legendPos val="${spec.type === "pie" || spec.type === "doughnut" ? "r" : "b"}"/><c:overlay val="0"/>${txPr(800, XL.fg2)}</c:legend>` : "";
  const title = `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr>${font(1200, XL.marine, true)}</a:pPr><a:r><a:rPr lang="fr-FR" sz="1200" b="1">${fill(XL.marine)}<a:latin typeface="Calibri"/></a:rPr><a:t>${esc(spec.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>${title}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot(spec)}<c:spPr><a:noFill/></c:spPr></c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>${fill(XL.white)}<a:ln w="9525">${fill(XL.line)}</a:ln></c:spPr>${txPr(900, XL.fg2)}</c:chartSpace>`;
}

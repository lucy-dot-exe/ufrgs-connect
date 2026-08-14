// DOM-based parser for the Análise Curricular ("curriculum analysis") page.
// Requires a real DOM (DOMParser/querySelectorAll), which the background
// service worker doesn't have — this only ever runs inside the offscreen
// document.
// See docs/scraper-notes/analise-curricular.md for the page structure this
// is reverse-engineered from.

import type { Activity, CreditSummaryRow, CurriculumAnalysis } from "../messages";

function text(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? "";
}

export function parseCurriculumAnalysis(doc: Document): CurriculumAnalysis {
  const header: Record<string, string> = {};
  doc.querySelectorAll("fieldset.fieldset-2.moldura .blocoTexto p").forEach((p) => {
    const label = p.querySelector("label");
    const strong = p.querySelector("strong");
    if (label && strong) {
      const key = label.textContent?.replace(":", "").trim() ?? "";
      header[key] = text(strong);
    }
  });

  const creditSummary: CreditSummaryRow[] = Array.from(
    doc.querySelectorAll("table.modelo1")
  )
    .filter((table) =>
      table.querySelector("thead th")?.textContent?.includes("Créditos Totais")
    )
    .flatMap((table) =>
      Array.from(table.querySelectorAll("tbody tr")).map((tr) => {
        const cells = tr.querySelectorAll("td");
        return {
          category: text(cells[0]),
          required: text(cells[1]),
          obtained: text(cells[2]),
          percentage: text(cells[3]),
        };
      })
    );

  const stages = Array.from(
    doc.querySelectorAll("fieldset.fieldset-2.moldura")
  )
    .filter((fieldset) => fieldset.querySelector("legend.legend-2"))
    .map((fieldset) => {
      const name = text(fieldset.querySelector("legend.legend-2"));
      const activities: Activity[] = Array.from(
        fieldset.querySelectorAll("table.modelo1 > tbody > tr")
      )
        // Rows like "GRUPO DE ALTERNATIVAS" don't carry the usual 7 columns.
        .filter((tr) => tr.children.length >= 7)
        .map((tr) => {
          const cells = tr.querySelectorAll("td");
          // Guaranteed present by the length filter above.
          const statusCell = cells[6]!;
          return {
            code: text(cells[0]).replace(/ /g, ""),
            name: text(cells[1]),
            credits: Number(text(cells[2])),
            totalHours: Number(text(cells[3])),
            extensionHours: Number(text(cells[4])),
            courseType: text(cells[5]),
            status: text(statusCell),
            statusClass: statusCell.className,
          };
        });
      return { name, activities };
    });

  return { header, creditSummary, stages };
}

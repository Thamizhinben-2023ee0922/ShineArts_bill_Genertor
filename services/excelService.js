const ExcelJS = require("exceljs");

async function generateWallsExcel(walls, rates) {
  const wb   = new ExcelJS.Workbook();
  wb.creator = "Shine Arts Bill Manager";
  wb.created = new Date();

  const ws = wb.addWorksheet("Measurement Bill", {
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1 },
  });

  // ── Column widths (matching PDF columns) ───────────────────
  ws.getColumn("A").width = 8;
  ws.getColumn("B").width = 32;
  ws.getColumn("C").width = 13;
  ws.getColumn("D").width = 8;
  ws.getColumn("E").width = 8;
  ws.getColumn("F").width = 10;
  ws.getColumn("G").width = 11;
  ws.getColumn("H").width = 11;
  ws.getColumn("I").width = 11;
  ws.getColumn("J").width = 8;
  ws.getColumn("K").width = 12;
  ws.getColumn("L").width = 13;

  // ── Helpers ────────────────────────────────────────────────
  function thinBorder(cell) {
    const s = { style: "thin", color: { argb: "FF000000" } };
    cell.border = { top: s, bottom: s, left: s, right: s };
  }

  function plainCell(cell, value, opts = {}) {
    const { bold = false, align = "center", wrap = false, size = 10 } = opts;
    cell.value = value;
    cell.font  = { name: "Arial", size, bold, color: { argb: "FF000000" } };
    cell.alignment = { horizontal: align, vertical: "middle", wrapText: wrap };
    thinBorder(cell);
  }

  // ── Row 1: Company Title ───────────────────────────────────
  ws.mergeCells("A1:L1");
  const t1 = ws.getCell("A1");
  t1.value = "SHINE ARTS";
  t1.font  = { name: "Arial", size: 16, bold: true };
  t1.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 28;

  // ── Row 2: Sub-title ──────────────────────────────────────
  ws.mergeCells("A2:L2");
  const t2 = ws.getCell("A2");
  t2.value = "WALL ADVERTISEMENT MEASUREMENT BILL";
  t2.font  = { name: "Arial", size: 12, bold: true };
  t2.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(2).height = 22;

  // ── Row 3: Rates / date info ──────────────────────────────
  ws.mergeCells("A3:L3");
  const t3 = ws.getCell("A3");
  t3.value = `Low Wall Rate: Rs.${rates.low}/sqft   |   High Wall Rate: Rs.${rates.high}/sqft   |   Date: ${new Date().toLocaleDateString("en-IN")}`;
  t3.font  = { name: "Arial", size: 9 };
  t3.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(3).height = 16;

  // ── Row 4: Column Headers ─────────────────────────────────
  ws.getRow(4).height = 32;
  const headers = [
    ["A4","Site\nNo"], ["B4","Place & Address"], ["C4","Date"],
    ["D4","Width"],    ["E4","Height"],           ["F4","Sq.Ft"],
    ["G4","Total\nSq.Ft"], ["H4","Low Wall\nSize"], ["I4","High Wall\nSize"],
    ["J4","Rate"],    ["K4","Amount"],    ["L4","Rent Given\n(₹)"],
  ];
  for (const [addr, text] of headers) {
    const c = ws.getCell(addr);
    c.value = text;
    c.font  = { name: "Arial", size: 10, bold: true };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    thinBorder(c);
  }

  // ── Data rows ──────────────────────────────────────────────
  let rowIdx = 5;
  let grandTotalSqFt = 0;
  let grandTotalLow  = 0;
  let grandTotalHigh = 0;
  let grandTotalAmt  = 0;
  let grandTotalRent = 0;

  for (let wi = 0; wi < walls.length; wi++) {
    const w = walls[wi];
    const siteNo = wi + 1;

    const normalRows = (w.measurements || []).filter(m => m.type !== "less");
    const lessRows   = (w.measurements || []).filter(m => m.type === "less");
    const allRows    = [...normalRows, ...lessRows];
    const numRows    = Math.max(allRows.length, 1);
    const startRow   = rowIdx;

    for (let ri = 0; ri < numRows; ri++) {
      const mRow = allRows[ri] || null;
      const row  = ws.getRow(rowIdx);
      row.height = 18;
      const isLessRow = mRow && mRow.type === "less";

      // A – Site No
      plainCell(row.getCell("A"), ri === 0 ? siteNo : "", { bold: true });

      // B – Place & Address
      if (ri === 0) {
        const addrParts = [w.owner_name, w.location];
        if (w.ad_company_name) addrParts.push(w.ad_company_name);
        plainCell(row.getCell("B"), addrParts.join("\n"), { align: "left", wrap: true });
      } else {
        plainCell(row.getCell("B"), "");
      }

      // C – Date or LESS label
      if (ri === 0)        plainCell(row.getCell("C"), w.date, { align: "center" });
      else if (isLessRow)  plainCell(row.getCell("C"), "LESS", { bold: true, align: "center" });
      else                 plainCell(row.getCell("C"), "");

      // D – Width, E – Height, F – Sq.Ft
      if (mRow) {
        plainCell(row.getCell("D"), parseFloat(mRow.width)  || 0, { align: "center" });
        plainCell(row.getCell("E"), parseFloat(mRow.height) || 0, { align: "center" });
        plainCell(row.getCell("F"), parseFloat(Math.abs(mRow.sq_ft).toFixed(2)), { align: "center" });
      } else {
        plainCell(row.getCell("D"), "");
        plainCell(row.getCell("E"), "");
        plainCell(row.getCell("F"), "");
      }

      // G – Total Sq.Ft (first row only)
      plainCell(row.getCell("G"), ri === 0 ? parseFloat((w.total_sqft || 0).toFixed(2)) : "", { bold: true });

      // H – Low Wall Size (first row only)
      plainCell(row.getCell("H"), ri === 0 ? (parseFloat((w.low_wall_sqft || 0).toFixed(2)) || "") : "", { align: "center" });

      // I – High Wall Size (first row only)
      plainCell(row.getCell("I"), ri === 0 ? (parseFloat((w.high_wall_sqft || 0).toFixed(2)) || "") : "", { align: "center" });

      // J – Rate (first row only)
      if (ri === 0) {
        const hasLow  = (w.low_wall_sqft  || 0) > 0;
        const hasHigh = (w.high_wall_sqft || 0) > 0;
        const rateStr = (hasLow && hasHigh) ? `${rates.low}/${rates.high}` : (hasHigh ? `${rates.high}` : `${rates.low}`);
        plainCell(row.getCell("J"), rateStr, { align: "center" });
      } else {
        plainCell(row.getCell("J"), "");
      }

      // K – Amount (first row only)
      plainCell(row.getCell("K"), ri === 0 ? parseFloat((w.amount || 0).toFixed(2)) : "", { bold: true });

      // L – Rent Given (first row only)
      plainCell(row.getCell("L"), ri === 0 ? parseFloat((w.rent_given || 0).toFixed(2)) : "", { align: "center" });

      rowIdx++;
    }

    // Merge Site No, Address, Date, Total, Low, High, Rate, Amount across sub-rows
    if (numRows > 1) {
      for (const col of [1, 2, 3, 7, 8, 9, 10, 11, 12]) {
        try { ws.mergeCells(startRow, col, rowIdx - 1, col); } catch {}
      }
      ws.getCell(startRow, 1).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow, 2).alignment = { horizontal: "left",   vertical: "middle", wrapText: true };
      ws.getCell(startRow, 3).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow, 7).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow, 8).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow, 9).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow,10).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(startRow,11).alignment = { horizontal: "center", vertical: "middle" };
    }

    grandTotalSqFt += w.total_sqft      || 0;
    grandTotalLow  += w.low_wall_sqft   || 0;
    grandTotalHigh += w.high_wall_sqft  || 0;
    grandTotalAmt  += w.amount          || 0;
    grandTotalRent += w.rent_given      || 0;
  }

  // ── Grand Total Footer Row ─────────────────────────────────
  ws.getRow(rowIdx).height = 22;
  ws.mergeCells(rowIdx, 1, rowIdx, 6);
  const ftLabel = ws.getCell(rowIdx, 1);
  ftLabel.value = "GRAND TOTAL";
  ftLabel.font  = { name: "Arial", size: 11, bold: true };
  ftLabel.alignment = { horizontal: "center", vertical: "middle" };
  thinBorder(ftLabel);
  plainCell(ws.getCell(rowIdx, 6), "", { bold: true });

  plainCell(ws.getCell(rowIdx, 7),  parseFloat(grandTotalSqFt.toFixed(2)), { bold: true });
  plainCell(ws.getCell(rowIdx, 8),  parseFloat(grandTotalLow.toFixed(2)),  { bold: true });
  plainCell(ws.getCell(rowIdx, 9),  parseFloat(grandTotalHigh.toFixed(2)), { bold: true });
  plainCell(ws.getCell(rowIdx, 10), "",                                    { bold: true });
  plainCell(ws.getCell(rowIdx, 11), parseFloat(grandTotalAmt.toFixed(2)),  { bold: true });
  plainCell(ws.getCell(rowIdx, 12), parseFloat(grandTotalRent.toFixed(2)), { bold: true });

  ws.views = [{ state: "frozen", ySplit: 4 }];
  return wb;
}

module.exports = { generateWallsExcel };

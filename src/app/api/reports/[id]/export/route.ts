import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getMonthName } from "@/lib/mpr/constants";
import { generateMprExcelBuffer } from "@/lib/mpr/excel-export";
import { getReportById } from "@/lib/mpr/report-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const report = await getReportById(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  try {
    const buffer = await generateMprExcelBuffer({
      month: report.month,
      year: report.year,
      input: report.inputData,
      calculated: report.calculatedData,
    });

    const monthName = getMonthName(report.month);
    const fileName = `MPR_${monthName}_${report.year}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Excel export error:", err);
    return NextResponse.json({ error: "Failed to generate Excel workbook" }, { status: 500 });
  }
}

import { Injectable } from '@angular/core';
import type { KundliChartData, LifeAreaPrediction, MilanResult, PlanetPosition } from '../types';

type PdfDoc = import('jspdf').jsPDF;

interface NorthChartSector {
  house: number;
  points: Array<[number, number]>;
  label: [number, number];
  planetAnchor: [number, number];
  columns: number;
}

const NORTH_CHART_SECTORS: NorthChartSector[] = [
  { house: 1, points: [[250, 25], [350, 125], [250, 250], [150, 125]], label: [250, 125], planetAnchor: [250, 167], columns: 3 },
  { house: 12, points: [[250, 25], [475, 25], [350, 125]], label: [358, 58], planetAnchor: [358, 90], columns: 2 },
  { house: 11, points: [[350, 125], [475, 250], [475, 25]], label: [433, 133], planetAnchor: [402, 160], columns: 2 },
  { house: 10, points: [[475, 250], [350, 375], [250, 250], [350, 125]], label: [350, 250], planetAnchor: [350, 292], columns: 3 },
  { house: 9, points: [[475, 250], [475, 475], [350, 375]], label: [433, 367], planetAnchor: [402, 340], columns: 2 },
  { house: 8, points: [[350, 375], [250, 475], [475, 475]], label: [358, 442], planetAnchor: [358, 410], columns: 2 },
  { house: 7, points: [[250, 475], [150, 375], [250, 250], [350, 375]], label: [250, 375], planetAnchor: [250, 333], columns: 3 },
  { house: 6, points: [[250, 475], [25, 475], [150, 375]], label: [142, 442], planetAnchor: [142, 410], columns: 2 },
  { house: 5, points: [[150, 375], [25, 250], [25, 475]], label: [67, 367], planetAnchor: [98, 340], columns: 2 },
  { house: 4, points: [[25, 250], [150, 125], [250, 250], [150, 375]], label: [150, 250], planetAnchor: [150, 292], columns: 3 },
  { house: 3, points: [[25, 250], [25, 25], [150, 125]], label: [67, 133], planetAnchor: [98, 160], columns: 2 },
  { house: 2, points: [[150, 125], [250, 25], [25, 25]], label: [142, 58], planetAnchor: [142, 90], columns: 2 },
];

const PLANET_SHORT_NAMES: Record<PlanetPosition['name'], string> = {
  Sun: 'Sun',
  Moon: 'Mon',
  Mars: 'Mar',
  Mercury: 'Mer',
  Jupiter: 'Jup',
  Venus: 'Ven',
  Saturn: 'Sat',
  Rahu: 'Rah',
  Ketu: 'Ket',
};

@Injectable({ providedIn: 'root' })
export class PdfService {
  async downloadKundli(chart: KundliChartData, predictions: LifeAreaPrediction[] = []): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const doc = this.createDocument(jsPDF, 'Kundli Report');
    let y = this.addReportHeader(doc, 'Kundli Report', chart.meta.name);

    y = this.addSectionTitle(doc, y, 'Birth Details');
    y = this.addBirthDetails(doc, y, chart);

    y = this.addSectionTitle(doc, y, 'Lagna & Navamsa Charts');
    y = this.drawCharts(doc, chart, y);

    y = this.addSectionTitle(doc, y, 'D1 Planetary Positions');
    y = this.addPlanetTable(doc, y, chart.planets, chart);

    y = this.addSectionTitle(doc, y, 'D9 Planetary Positions');
    y = this.addPlanetTable(doc, y, chart.d9Planets, chart, true);

    y = this.addSectionTitle(doc, y, 'Vimshottari Dasha');
    y = this.addDasha(doc, y, chart);

    y = this.addSectionTitle(doc, y, 'Current Transits');
    y = this.addTransitTable(doc, y, chart.currentTransits);

    y = this.addSectionTitle(doc, y, 'Chart Summary');
    y = this.addSummary(doc, y, chart);

    if (predictions.length) {
      doc.addPage();
      y = this.addReportHeader(doc, 'Detailed Life Predictions', chart.meta.name);
      predictions.forEach((item) => {
        y = this.addPredictionCard(doc, y, item);
      });
    }

    this.addPageFooters(doc);
    doc.save(`kundli-${this.safeName(chart.meta.name)}${predictions.length ? '-with-predictions' : ''}.pdf`);
  }

  async downloadMilan(result: MilanResult): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const doc = this.createDocument(jsPDF, 'Kundli Milan Report');
    let y = this.addReportHeader(doc, 'Kundli Milan Report', `${result.personAChart.meta.name} & ${result.personBChart.meta.name}`);

    y = this.addSectionTitle(doc, y, 'Compatibility Overview');
    y = this.addTextCard(doc, y, [
      `Guna Milan: ${result.totalScore}/${result.maxScore} (${result.compatibilityBand})`,
      `${result.personAChart.meta.name} + ${result.personBChart.meta.name}`,
    ]);

    y = this.addSectionTitle(doc, y, 'Ashta Kuta');
    y = this.addKutaTable(doc, y, result);

    y = this.addSectionTitle(doc, y, 'Manglik & Relationship Synthesis');
    y = this.addTextCard(doc, y, [result.manglik.summary, result.aiSummary]);

    y = this.addSectionTitle(doc, y, 'Dosha Alerts & Considerations');
    y = this.addTextCard(doc, y, [
      `Dosha alerts: ${result.doshaAlerts.length ? result.doshaAlerts.join('; ') : 'None'}`,
      `Strengths: ${result.strengths.join('; ') || 'None noted'}`,
      `Considerations: ${result.considerations.join('; ') || 'None noted'}`,
    ]);

    this.addPageFooters(doc);
    doc.save(`kundli-milan-${this.safeName(result.personAChart.meta.name)}-${this.safeName(result.personBChart.meta.name)}.pdf`);
  }

  private createDocument(jsPDF: typeof import('jspdf').jsPDF, title: string): PdfDoc {
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    doc.setProperties({ title, creator: 'JyotishAI' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(35, 38, 51);
    return doc;
  }

  private addReportHeader(doc: PdfDoc, title: string, subtitle: string): number {
    doc.setFillColor(22, 20, 42);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(244, 236, 220);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(title, 15, 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(subtitle, 15, 23);
    doc.setFillColor(201, 155, 69);
    doc.rect(15, 28, 32, 1.2, 'F');
    doc.setTextColor(35, 38, 51);
    return 43;
  }

  private addSectionTitle(doc: PdfDoc, y: number, title: string): number {
    y = this.ensurePage(doc, y, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(99, 67, 18);
    doc.text(title, 15, y + 5);
    doc.setDrawColor(201, 155, 69);
    doc.setLineWidth(0.4);
    doc.line(15, y + 8, 195, y + 8);
    doc.setTextColor(35, 38, 51);
    return y + 13;
  }

  private addBirthDetails(doc: PdfDoc, y: number, chart: KundliChartData): number {
    const moon = chart.planets.find((planet) => planet.name === 'Moon');
    const sun = chart.planets.find((planet) => planet.name === 'Sun');
    const lines = [
      `Name: ${chart.meta.name}`,
      `Date: ${chart.meta.dob}`,
      `Time: ${chart.meta.tob}${chart.meta.timeUnknown ? ' (birth time unknown)' : ''} (${chart.meta.timezone})`,
      `Place: ${chart.meta.place}`,
      `Coordinates: ${chart.meta.lat.toFixed(4)}, ${chart.meta.lng.toFixed(4)}`,
      `Timezone: ${chart.meta.timezone}`,
      `Lagna: ${chart.ascendant.sign} ${chart.ascendant.degree.toFixed(2)}°`,
      `Moon Rashi: ${moon?.sign ?? '—'}`,
      `Sun Rashi: ${sun?.sign ?? '—'}`,
      `Ayanamsa: ${chart.meta.ayanamsaFormatted}`,
    ];
    return this.addTwoColumnText(doc, y, lines);
  }

  private drawCharts(doc: PdfDoc, chart: KundliChartData, y: number): number {
    y = this.ensurePage(doc, y, 105);
    const chartTop = y + 9;
    this.drawNorthChart(doc, chart, 15, chartTop, 82, 'D1 Lagna', false);
    this.drawNorthChart(doc, chart, 113, chartTop, 82, 'D9 Navamsa', true);
    return chartTop + 82 + 7;
  }

  private drawNorthChart(doc: PdfDoc, chart: KundliChartData, x: number, y: number, size: number, title: string, d9: boolean): void {
    const planets = d9 ? chart.d9Planets : chart.planets;
    const ascSign = d9 ? chart.d9Ascendant.signIndex : chart.ascendant.signIndex;
    const scale = size / 500;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(35, 38, 51);
    doc.text(title, x, y - 3);

    doc.setFillColor(248, 244, 235);
    doc.rect(x, y, size, size, 'F');
    doc.setDrawColor(201, 155, 69);
    doc.setLineWidth(0.28);
    doc.rect(x, y, size, size);

    for (const sector of NORTH_CHART_SECTORS) {
      const sign = ((ascSign - 1 + sector.house - 1) % 12) + 1;
      const mappedPoints = sector.points.map(([px, py]) => [x + px * scale, y + py * scale] as [number, number]);
      for (let index = 0; index < mappedPoints.length; index++) {
        const current = mappedPoints[index];
        const next = mappedPoints[(index + 1) % mappedPoints.length];
        doc.line(current[0], current[1], next[0], next[1]);
      }

      const labelX = x + sector.label[0] * scale;
      const labelY = y + sector.label[1] * scale;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(201, 155, 69);
      doc.text(String(sign), labelX, labelY, { align: 'center' });

      const sectorPlanets = planets.filter((planet) => planet.house === sector.house);
      sectorPlanets.forEach((planet, index) => {
        const column = index % sector.columns;
        const row = Math.floor(index / sector.columns);
        const spread = sector.columns === 2 ? 54 : 34;
        const planetX = x + (sector.planetAnchor[0] + (column - (sector.columns - 1) / 2) * spread) * scale;
        const planetY = y + (sector.planetAnchor[1] + row * 22) * scale;
        const planetText = `${PLANET_SHORT_NAMES[planet.name]}${planet.isRetrograde ? 'R' : ''} ${planet.degree.toFixed(0).padStart(2, '0')}°`;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(4.8);
        doc.setTextColor(35, 38, 51);
        doc.text(planetText, planetX, planetY, { align: 'center' });
      });
    }
  }

  private addPlanetTable(doc: PdfDoc, y: number, planets: PlanetPosition[], chart: KundliChartData, d9 = false): number {
    y = this.ensurePage(doc, y, 20);
    const rows = planets.map((planet) => [
      planet.name,
      `${planet.sign} ${planet.degree.toFixed(2)}°`,
      `H${planet.house}`,
      `${planet.nakshatra} P${planet.pada}`,
      planet.dignity,
    ]);
    return this.addTable(doc, y, ['Graha', 'Sign / Degree', 'House', 'Nakshatra', 'Dignity'], rows);
  }

  private addDasha(doc: PdfDoc, y: number, chart: KundliChartData): number {
    for (const period of chart.dashas) {
      const active = period.isCurrent;
      const activeAd = active
        ? period.antardashas?.filter((item) => item.isCurrent) ?? []
        : [];
      const adText = activeAd.length
        ? `Active Antardasha: ${activeAd.map((item) => `${item.planet} (${item.startDate} to ${item.endDate})`).join(', ')}`
        : 'Active Antardasha: Not specified';
      const adLines = active
        ? (doc.splitTextToSize(adText, 172) as string[]).length
        : 0;
      const cardHeight = active ? 12 + adLines * 3.6 : 9;

      y = this.ensurePage(doc, y, cardHeight + 6);
      doc.setFillColor(active ? 250 : 246, active ? 244 : 244, active ? 226 : 248);
      doc.roundedRect(15, y, 180, cardHeight, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(active ? 99 : 35, active ? 67 : 38, active ? 18 : 51);
      doc.text(`${period.planet}${active ? ' (CURRENT)' : ''}`, 19, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`${period.startDate} to ${period.endDate}`, 195, y + 6, { align: 'right' });
      if (active) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(35, 38, 51);
        doc.text(doc.splitTextToSize(adText, 172), 19, y + 10, { lineHeightFactor: 1.45 });
      }
      y += cardHeight + 4;
    }
    return y;
  }

  private addTransitTable(doc: PdfDoc, y: number, transits: PlanetPosition[]): number {
    return this.addTable(doc, y, ['Graha', 'Sign', 'Degree', 'House from Moon', 'Status'], transits.map((planet) => [
      planet.name,
      planet.sign,
      `${planet.degree.toFixed(2)}°`,
      planet.houseFromMoon ? `H${planet.houseFromMoon}` : '—',
      `${planet.isRetrograde ? 'Retrograde' : 'Direct'}${planet.isCombust ? ', Combust' : ''}`,
    ]));
  }

  private addSummary(doc: PdfDoc, y: number, chart: KundliChartData): number {
    const current = chart.dashas.find((period) => period.isCurrent);
    const antardasha = current?.antardashas?.find((period) => period.isCurrent);
    return this.addTextCard(doc, y, [
      `Current Mahadasha: ${current?.planet ?? '—'} (${current?.startDate ?? '—'} to ${current?.endDate ?? '—'})`,
      `Current Antardasha: ${antardasha?.planet ?? '—'} (${antardasha?.startDate ?? '—'} to ${antardasha?.endDate ?? '—'})`,
      `Sade Sati: ${chart.sadeSati.summary}`,
      `D9 Lagna: ${chart.d9Ascendant.sign} ${chart.d9Ascendant.degree.toFixed(2)}°`,
    ]);
  }

  private addKutaTable(doc: PdfDoc, y: number, result: MilanResult): number {
    return this.addTable(doc, y, ['Kuta', 'Score', 'A', 'B', 'Verdict'], result.kutas.map((kuta) => [
      kuta.name,
      `${kuta.score}/${kuta.maxScore}`,
      kuta.personAValue,
      kuta.personBValue,
      kuta.verdict,
    ]));
  }

  private addPredictionCard(doc: PdfDoc, y: number, item: LifeAreaPrediction): number {
    const wrapped = doc.splitTextToSize(item.prediction, 168) as string[];
    const contentTop = 16;
    const contentBottom = 6;
    const height = Math.max(34, contentTop + wrapped.length * 4.2 + contentBottom);
    y = this.ensurePage(doc, y, height + 6);
    doc.setFillColor(248, 244, 235);
    doc.setDrawColor(225, 210, 174);
    doc.roundedRect(15, y, 180, height, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(99, 67, 18);
    doc.text(item.area, 21, y + 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(35, 38, 51);
    doc.text(wrapped, 21, y + contentTop, { lineHeightFactor: 1.45 });
    return y + height + 7;
  }

  private addTextCard(doc: PdfDoc, y: number, lines: string[]): number {
    y = this.ensurePage(doc, y, 24);
    const wrapped = lines.flatMap((line) => doc.splitTextToSize(line, 168) as string[]);
    const height = Math.max(18, 10 + wrapped.length * 4.3);
    y = this.ensurePage(doc, y, height + 5);
    doc.setFillColor(248, 244, 235);
    doc.setDrawColor(225, 210, 174);
    doc.roundedRect(15, y, 180, height, 3, 3, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(35, 38, 51);
    doc.text(wrapped, 21, y + 8, { lineHeightFactor: 1.45 });
    return y + height + 7;
  }

  private addTable(doc: PdfDoc, y: number, headers: string[], rows: string[][]): number {
    const widths = [31, 42, 28, 47, 32];
    const rowHeight = 8;
    y = this.ensurePage(doc, y, 26);
    doc.setFillColor(22, 20, 42);
    doc.setTextColor(244, 236, 220);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.rect(15, y, 180, rowHeight, 'F');
    let x = 15;
    headers.forEach((header, index) => {
      doc.text(header, x + 2, y + 5);
      x += widths[index];
    });
    y += rowHeight;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(35, 38, 51);
    rows.forEach((row, rowIndex) => {
      y = this.ensurePage(doc, y, rowHeight + 2);
      doc.setFillColor(rowIndex % 2 === 0 ? 250 : 244, rowIndex % 2 === 0 ? 247 : 241, rowIndex % 2 === 0 ? 239 : 235);
      doc.rect(15, y, 180, rowHeight, 'F');
      x = 15;
      row.forEach((cell, index) => {
        const lines = doc.splitTextToSize(cell, widths[index] - 4) as string[];
        doc.setFontSize(lines.length > 1 ? 6.5 : 7.5);
        doc.text(lines, x + 2, y + 5);
        x += widths[index];
      });
      y += rowHeight;
    });
    return y + 5;
  }

  private addTwoColumnText(doc: PdfDoc, y: number, lines: string[]): number {
    y = this.ensurePage(doc, y, 50);
    const left = lines.filter((_, index) => index % 2 === 0);
    const right = lines.filter((_, index) => index % 2 === 1);
    const height = Math.max(left.length, right.length) * 8 + 10;
    doc.setFillColor(248, 244, 235);
    doc.setDrawColor(225, 210, 174);
    doc.roundedRect(15, y, 180, height, 3, 3, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(35, 38, 51);
    left.forEach((line, index) => doc.text(line, 21, y + 8 + index * 8));
    right.forEach((line, index) => doc.text(line, 105, y + 8 + index * 8));
    return y + height + 7;
  }

  private ensurePage(doc: PdfDoc, y: number, needed: number): number {
    if (y + needed <= 276) return y;
    doc.addPage();
    return 15;
  }

  private addPageFooters(doc: PdfDoc): void {
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
      doc.setPage(page);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(110, 110, 120);
      doc.text('JyotishAI • Lahiri Sidereal Astrology', 15, 290);
      doc.text(String(page), 195, 290, { align: 'right' });
    }
  }

  private safeName(value: string): string {
    return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
  }
}

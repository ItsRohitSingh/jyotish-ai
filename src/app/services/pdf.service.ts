import { Injectable } from '@angular/core';
import type { KundliChartData, LifeAreaPrediction, MilanResult } from '../types';

@Injectable({ providedIn: 'root' })
export class PdfService {
  async downloadKundli(chart: KundliChartData, predictions: LifeAreaPrediction[] = []): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const doc = this.createDocument(jsPDF, 'Kundli Report');
    this.addHeading(doc, `Kundli - ${chart.meta.name}`);
    this.addText(doc, [
      `Birth: ${chart.meta.dob} ${chart.meta.tob}`,
      `Place: ${chart.meta.place}`,
      `Lagna: ${chart.meta.timeUnknown ? 'Approximate (birth time unknown)' : `${chart.ascendant.sign} ${chart.ascendant.degree.toFixed(2)}°`}`,
      `Moon: ${chart.planets.find((p) => p.name === 'Moon')?.sign ?? '—'}`,
      `Ayanamsa: ${chart.meta.ayanamsaFormatted}`,
    ]);

    this.addHeading(doc, 'Planetary Positions');
    this.addText(doc, chart.planets.map((p) =>
      `${p.name}: ${p.sign} ${p.degree.toFixed(2)}°, House ${p.house}, ${p.nakshatra} Pada ${p.pada}, ${p.dignity}`,
    ));

    if (predictions.length) {
      this.addHeading(doc, 'Detailed Life Predictions');
      predictions.forEach((item) => {
        this.addSubheading(doc, item.area);
        this.addText(doc, [item.prediction]);
      });
    }
    doc.save(`kundli-${this.safeName(chart.meta.name)}.pdf`);
  }

  async downloadMilan(result: MilanResult): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const doc = this.createDocument(jsPDF, 'Kundli Milan Report');
    this.addHeading(doc, 'Kundli Milan');
    this.addText(doc, [
      `${result.personAChart.meta.name} + ${result.personBChart.meta.name}`,
      `Guna Milan: ${result.totalScore}/${result.maxScore} (${result.compatibilityBand})`,
    ]);
    this.addHeading(doc, 'Ashta Kuta');
    this.addText(doc, result.kutas.map((k) =>
      `${k.name}: ${k.score}/${k.maxScore} - ${k.verdict}`,
    ));
    this.addHeading(doc, 'Manglik & Relationship Synthesis');
    this.addText(doc, [result.manglik.summary, result.aiSummary]);
    doc.save(`kundli-milan-${this.safeName(result.personAChart.meta.name)}-${this.safeName(result.personBChart.meta.name)}.pdf`);
  }

  private createDocument(jsPDF: typeof import('jspdf').jsPDF, title: string): import('jspdf').jsPDF {
    const doc = new jsPDF();
    doc.setProperties({ title });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 30, 30);
    return doc;
  }

  private addHeading(doc: import('jspdf').jsPDF, text: string): void {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(text, 15, this.ensurePosition(doc, 18));
  }

  private addSubheading(doc: import('jspdf').jsPDF, text: string): void {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(text, 15, this.ensurePosition(doc, 12));
  }

  private addText(doc: import('jspdf').jsPDF, lines: string[]): void {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    lines.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, 180) as string[];
      doc.text(wrapped, 15, this.ensurePosition(doc, wrapped.length * 5));
    });
  }

  private ensurePosition(doc: import('jspdf').jsPDF, increment: number): number {
    const current = (doc as unknown as { internal: { lastAutoTable?: unknown } }).internal as unknown as { getCurrentPageInfo: () => { pageNumber: number } };
    void current;
    const y = (doc as unknown as { _lastY?: number })._lastY ?? 15;
    const next = y + increment;
    if (next > 280) {
      doc.addPage();
      (doc as unknown as { _lastY: number })._lastY = 18;
      return 18;
    }
    (doc as unknown as { _lastY: number })._lastY = next;
    return next;
  }

  private safeName(value: string): string {
    return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
  }
}

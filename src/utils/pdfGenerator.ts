import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { Bill } from '../types';

let cachedLogoBase64: string | null = null;

async function getLogoBase64(): Promise<string | null> {
  if (cachedLogoBase64) return cachedLogoBase64;
  try {
    const response = await fetch('/logo.png');
    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        cachedLogoBase64 = reader.result as string;
        resolve(cachedLogoBase64);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function getPaymentQRBase64(): Promise<string | null> {
  try {
    const upiUri = "upi://pay?pa=azhaguazhagu3535@okicici&pn=AZHAGU%20ACCESSORIES%20%26%20MOBILES&cu=INR";
    return await QRCode.toDataURL(upiUri, { margin: 1, width: 250 });
  } catch {
    return null;
  }
}

// Vector Icon Drawing Helpers for jsPDF with strong high-contrast rendering
function drawPinIcon(doc: jsPDF, x: number, y: number, color: number[]) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.circle(x + 1.2, y - 1.5, 1.3, 'F');
  doc.triangle(x - 0.1, y - 1.2, x + 2.5, y - 1.2, x + 1.2, y + 1.0, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(x + 1.2, y - 1.5, 0.55, 'F');
}

function drawPhoneIcon(doc: jsPDF, x: number, y: number, color: number[]) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.roundedRect(x, y - 2.6, 2.4, 3.4, 0.4, 0.4, 'F');
  doc.setFillColor(255, 255, 255);
  doc.rect(x + 0.35, y - 2.1, 1.7, 2.3, 'F');
  doc.setFillColor(color[0], color[1], color[2]);
  doc.circle(x + 1.2, y + 0.5, 0.2, 'F');
}

function drawMailIcon(doc: jsPDF, x: number, y: number, color: number[]) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.roundedRect(x, y - 2.3, 3.4, 2.4, 0.3, 0.3, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.line(x + 0.2, y - 2.1, x + 1.7, y - 1.0);
  doc.line(x + 3.2, y - 2.1, x + 1.7, y - 1.0);
}

function drawInstaIcon(doc: jsPDF, x: number, y: number, color: number[]) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.42);
  doc.roundedRect(x, y - 2.6, 3.0, 3.0, 0.8, 0.8, 'S');
  doc.circle(x + 1.5, y - 1.1, 0.7, 'S');
  doc.setFillColor(color[0], color[1], color[2]);
  doc.circle(x + 2.3, y - 2.0, 0.25, 'F');
}

/**
 * Generates an MNC-standard clean Invoice PDF for Azhagu Accessories & Mobiles.
 */
export async function generateInvoicePDF(
  bill: Bill,
  mode: 'download' | 'open' | 'print' = 'download',
  paperSize: 'a4' | 'a5' = 'a4',
  existingWin?: Window | null
) {
  const isA5 = paperSize === 'a5';

  const [logoBase64, qrBase64] = await Promise.all([
    getLogoBase64(),
    getPaymentQRBase64()
  ]);

  const doc = new jsPDF({
    orientation: isA5 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: paperSize
  });

  // Set document metadata so browser print-to-PDF defaults to Inv ID
  doc.setProperties({
    title: `${bill.invId}.pdf`,
    subject: `Invoice ${bill.invId} - Azhagu Accessories & Mobiles`,
    creator: 'Azhagu Accessories POS',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = isA5 ? 8 : 15;
  const contentWidth = pageWidth - margin * 2;

  // Enhanced Strong Color Palette
  const navy = [10, 20, 95];           // Strong Deep Navy #0A145F
  const brandNavy = [8, 16, 130];      // Bold Store Navy #081082
  const royalBlue = [2, 70, 215];      // Vibrant Strong Royal Blue #0246D7
  const textDark = [15, 23, 42];        // #0F172A Solid Slate Dark
  const borderBlack = [0, 0, 0];        // Used for all invoice borders and divider lines

  // 1. Top Decorative Brand Bar (Strong Royal Blue) - at top of page
  doc.setFillColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.rect(0, 0, pageWidth, isA5 ? 3.5 : 4.5, 'F');

  // 2. Header with Logo & Store Info
  let textX = margin;
  const logoSize = isA5 ? 16 : 22;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, isA5 ? 4 : 8, logoSize, logoSize);
      textX = margin + logoSize + 3.5;
    } catch {
      textX = margin;
    }
  }

  // Line 1: Store Name (Strong Punchy Navy Blue)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 12 : 14.5);
  doc.setTextColor(brandNavy[0], brandNavy[1], brandNavy[2]);
  doc.text('AZHAGU ACCESSORIES & MOBILES', textX, isA5 ? 8 : 13);

  const contactRows = [
    { y: isA5 ? 12 : 18, icon: drawPhoneIcon, label: '+91 97516 45703', fontSize: isA5 ? 8 : 8.8 },
    { y: isA5 ? 15.5 : 22.5, icon: drawMailIcon, label: 'azhaguaccessoriesmvn@gmail.com', fontSize: isA5 ? 7.8 : 8.5 },
    { y: isA5 ? 19 : 27, icon: drawInstaIcon, label: 'azhagu_accessories_mobiles', fontSize: isA5 ? 7.8 : 8.2 },
    { y: isA5 ? 22.5 : 31.5, icon: drawPinIcon, label: 'Manivilundhan North Pudur - 636112', fontSize: isA5 ? 7 : 8.5 },
  ];

  contactRows.forEach(({ y, icon, label, fontSize }) => {
    icon(doc, textX, y, royalBlue);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(0, 0, 0);
    doc.text(label, textX + 4.3, y);
  });

  // Invoice Title & Meta (Strong Bold Royal Blue)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 12 : 15);
  doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.text('INVOICE', pageWidth - margin, isA5 ? 9 : 13, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 7.5 : 9);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text(`Invoice No: ${bill.invId}`, pageWidth - margin, isA5 ? 13.5 : 19, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 7 : 8.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`Date: ${bill.date}`, pageWidth - margin, isA5 ? 17.5 : 24, { align: 'right' });

  // Header Divider Line
  const headerDivY = isA5 ? 26 : 36;
  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.setLineWidth(0.4);
  doc.line(margin, headerDivY, pageWidth - margin, headerDivY);

  // 3. Customer Info Box (Strong Billed To Header)
  const custBoxY = headerDivY + 2;
  const custBoxH = isA5 ? 18 : 26;
  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.roundedRect(margin, custBoxY, contentWidth, custBoxH, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 8 : 9);
  doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.text('BILLED TO:', margin + 4, custBoxY + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 8 : 9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`Name : ${bill.customer.name || 'Walk-in Customer'}`, margin + 4, custBoxY + (isA5 ? 8.5 : 11.5));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 7.5 : 8.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`Phone : ${bill.customer.mob || 'N/A'}`, margin + 4, custBoxY + (isA5 ? 12.5 : 17));
  doc.text(`Address : ${bill.customer.addr || 'N/A'}`, margin + 4, custBoxY + (isA5 ? 16 : 22.5));

  // 4. Products Table
  const tableData = bill.items.map((item, idx) => [
    idx + 1,
    item.desc,
    item.qty,
    (item.mrp || item.rate).toFixed(2),
    item.rate.toFixed(2),
    item.disc > 0 ? item.disc.toFixed(2) : '0.00',
    item.net.toFixed(2)
  ]);

  const tableStartY = custBoxY + custBoxH + 3;

  // A5 landscape table column widths tuned to preserve the item description on compact invoice layouts.
  const colStyles = isA5 ? {
    0: { halign: 'center', cellWidth: 8 },
    1: { halign: 'left', cellWidth: 90, overflow: 'linebreak' },
    2: { halign: 'center', cellWidth: 10 },
    3: { halign: 'center', cellWidth: 19 },
    4: { halign: 'center', cellWidth: 19 },
    5: { halign: 'center', cellWidth: 15 },
    6: { halign: 'center', cellWidth: 33 },
  } : {
    0: { halign: 'center', cellWidth: 10 },
    1: { halign: 'left', cellWidth: 64 },
    2: { halign: 'center', cellWidth: 10 },
    3: { halign: 'center', cellWidth: 18 },
    4: { halign: 'center', cellWidth: 18 },
    5: { halign: 'center', cellWidth: 20 },
    6: { halign: 'center', cellWidth: 40 },
  };

  autoTable(doc, {
    startY: tableStartY,
    tableWidth: contentWidth,
    head: [['S.No', 'Item Description', 'Qty', 'MRP (Rs.)', 'Rate (Rs.)', 'Disc (Rs.)', 'Total Amount (Rs.)']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [10, 20, 95],
      fontStyle: 'bold',
      fontSize: isA5 ? 7.4 : 7.6,
      halign: 'center',
      valign: 'middle',
      cellPadding: isA5 ? [0.8, 0.6] : [1.8, 1.2],
      lineWidth: 0.3,
      lineColor: [0, 0, 0],
    },
    columnStyles: colStyles as any,
    styles: {
      fontSize: isA5 ? 8.2 : 9.2,
      fontStyle: 'normal',
      halign: 'center',
      valign: 'middle',
      cellPadding: isA5 ? [0.9, 0.9] : [2.0, 1.6],
      overflow: 'linebreak',
      textColor: [30, 41, 59],
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255],
    },
    margin: { left: margin, right: margin, top: 2, bottom: 2 },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || (tableStartY + tableData.length * (isA5 ? 6 : 10) + 10);

  // 5. Layout Calculation for Total Box & Outer Framing Border
  const minTermsY = pageHeight - (isA5 ? 24 : 32);
  const minLineY = minTermsY - 3;
  const summaryBoxH = isA5 ? 25 : 34;
  const minSummaryBoxY = minLineY - summaryBoxH;

  const summaryBoxY = Math.max(finalY + 3, minSummaryBoxY);
  const lineY = Math.max(summaryBoxY + summaryBoxH + 1, minLineY);
  const termsY = lineY + 3.5;

  // Bounded Watermark inside Description Body (without exceeding above table start or below Grand Total bottom)
  if (logoBase64) {
    try {
      const topBound = tableStartY;
      const bottomBound = summaryBoxY + summaryBoxH;
      const availableH = bottomBound - topBound;
      const watermarkSize = isA5
        ? Math.min(availableH - 2, 52)
        : Math.min(availableH - 4, 90);

      const watermarkX = (pageWidth - watermarkSize) / 2;
      const watermarkY = topBound + (availableH - watermarkSize) / 2;

      const gState = new (doc as any).GState({ opacity: 0.08 });
      doc.setGState(gState);
      doc.addImage(logoBase64, 'PNG', watermarkX, watermarkY, watermarkSize, watermarkSize);
      doc.setGState(new (doc as any).GState({ opacity: 1.0 }));
    } catch {
      // ignore watermark fallback errors
    }
  }

  // Outer Border Rectangle
  const outerBorderHeight = (summaryBoxY + summaryBoxH) - tableStartY;
  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.setLineWidth(0.4);
  doc.rect(margin, tableStartY, contentWidth, outerBorderHeight);

  // Left Side Signatory
  const sigText = 'Authorized Signatory';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 6.5 : 7.5);
  const sigTextWidth = doc.getTextWidth(sigText);

  const sigX = margin + 4;
  const sigY = summaryBoxY + (isA5 ? 16 : 24);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.line(sigX, sigY, sigX + sigTextWidth, sigY);

  doc.setTextColor(0, 0, 0);
  doc.text(sigText, sigX, sigY + 3.5);

  // Total Box
  const summaryBoxWidth = isA5 ? 72 : 82;
  const summaryBoxX = pageWidth - margin - summaryBoxWidth;

  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(summaryBoxX, summaryBoxY, summaryBoxWidth, summaryBoxH, 1, 1, 'S');

  const rightTextX = pageWidth - margin - 4;
  const labelX = summaryBoxX + 3;

  const summaryStep = isA5 ? 4.5 : 6;
  let summaryItemY = summaryBoxY + (isA5 ? 4.5 : 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 7.5 : 8.5);
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text('Subtotal:', labelX, summaryItemY);
  doc.setFont('helvetica', 'bold');
  doc.text(`Rs. ${bill.subtotal.toFixed(2)}`, rightTextX, summaryItemY, { align: 'right' });

  summaryItemY += summaryStep;
  doc.setFont('helvetica', 'normal');
  doc.text('Discount:', labelX, summaryItemY);
  doc.setFont('helvetica', 'bold');
  doc.text(`- Rs. ${bill.discount.toFixed(2)}`, rightTextX, summaryItemY, { align: 'right' });

  summaryItemY += summaryStep - 1;
  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.setLineWidth(0.2);
  doc.line(labelX, summaryItemY, rightTextX, summaryItemY);

  summaryItemY += isA5 ? 4 : 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 8.5 : 10);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text('Grand Total:', labelX, summaryItemY);
  doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.text(`Rs. ${bill.total.toFixed(2)}`, rightTextX, summaryItemY, { align: 'right' });

  summaryItemY += isA5 ? 4.5 : 6;
  doc.setFontSize(isA5 ? 7.5 : 8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text('Amount Received:', labelX, summaryItemY);
  doc.setFont('helvetica', 'bold');
  doc.text(`Rs. ${bill.paidAmount.toFixed(2)}`, rightTextX, summaryItemY, { align: 'right' });

  // Divider Line
  doc.setDrawColor(borderBlack[0], borderBlack[1], borderBlack[2]);
  doc.setLineWidth(0.4);
  doc.line(margin, lineY, pageWidth - margin, lineY);

  // Payment Status & Terms
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 6.5 : 7.5);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text('Payment Status & Terms:', margin, termsY);

  const termLineStep = isA5 ? 2.8 : 3.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 6 : 7);
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text(`1. Mode of Payment: ${bill.paymentMethod}`, margin, termsY + termLineStep);

  if (bill.balance > 0) {
    doc.setTextColor(220, 38, 38);
    doc.setFont('helvetica', 'bold');
    doc.text(`2. Status: PARTIAL PAYMENT (Paid: Rs. ${bill.paidAmount.toFixed(2)}, Due: Rs. ${bill.balance.toFixed(2)})`, margin, termsY + termLineStep * 2);
  } else {
    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.text(`2. Status: FULLY PAID (Amount Received: Rs. ${bill.paidAmount.toFixed(2)})`, margin, termsY + termLineStep * 2);
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text('3. Goods once sold are subject to manufacturer warranty terms.', margin, termsY + termLineStep * 3);
  doc.text('4. Please preserve this tax invoice for warranty and claim support.', margin, termsY + termLineStep * 4);
  
  const line5Y = termsY + termLineStep * 5;
  const warrantyLabel = '5. Warranty : ';

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text(warrantyLabel, margin, line5Y);

  // QR Code
  if (qrBase64) {
    try {
      const qrSize = isA5 ? 16 : 22;
      const qrX = pageWidth - margin - qrSize - 4;
      const qrY = termsY - 1;
      doc.addImage(qrBase64, 'PNG', qrX, qrY, qrSize, qrSize);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isA5 ? 5.5 : 6.5);
      doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
      doc.text('Scan to Pay', qrX + (qrSize / 2), qrY + qrSize + 2, { align: 'center' });
    } catch {
      // ignore
    }
  }

  // Footer Disclaimer (positioned safely at bottom to ensure full visibility on printed page, with smaller font)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 6.5 : 7.5);
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text('Thank you for shopping with Azhagu Accessories & Mobiles! Visit again.', pageWidth / 2, pageHeight - (isA5 ? 5 : 6), { align: 'center', maxWidth: pageWidth - (margin * 2) });

  const openPdfWindow = (blobUrl: string, title: string) => {
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    if (existingWin && !existingWin.closed) {
      existingWin.document.title = title;
      existingWin.location.href = blobUrl;
      existingWin.focus();
      return;
    }

    const popup = window.open(blobUrl, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.document.title = title;
      popup.focus();
      if (mode === 'print') {
        setTimeout(() => {
          try {
            popup.print();
          } catch {
            // Native browser print dialog will be triggered by the PDF viewer if available.
          }
        }, 700);
      }
      return;
    }

    if (isMobile) {
      const fallbackFrame = document.createElement('iframe');
      fallbackFrame.style.position = 'fixed';
      fallbackFrame.style.right = '0';
      fallbackFrame.style.bottom = '0';
      fallbackFrame.style.width = '1px';
      fallbackFrame.style.height = '1px';
      fallbackFrame.style.border = '0';
      fallbackFrame.title = title;
      fallbackFrame.src = blobUrl;
      document.body.appendChild(fallbackFrame);
      setTimeout(() => {
        fallbackFrame.contentWindow?.focus();
        try {
          fallbackFrame.contentWindow?.print();
        } catch {
          // Browser-specific fallback for native print on mobile.
        }
      }, 300);
      return;
    }

    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  };

  // Action Mode
  if (mode === 'download') {
    try {
      const pdfBlob = doc.output('blob');
      const pdfFile = new File([pdfBlob], `${bill.invId}.pdf`, { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(pdfFile);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${bill.invId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch {
      doc.save(`${bill.invId}.pdf`);
    }
  } else if (mode === 'print') {
    doc.autoPrint();
    const pdfBlob = doc.output('blob');
    const pdfFile = new File([pdfBlob], `${bill.invId}.pdf`, { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(pdfFile);

    openPdfWindow(blobUrl, `${bill.invId}.pdf`);
  } else if (mode === 'open') {
    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    openPdfWindow(blobUrl, `${bill.invId}.pdf`);
  }
}

export async function generateFinancialReportPDF(
  periodLabel: string,
  filteredBills: Bill[],
  filteredExpenses: any[],
  filteredDuesCollected: any[] = [],
  mode: 'download' | 'print' = 'download'
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header banner
  doc.setFillColor(14, 14, 149); // #0E0E95 brand navy
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('AZHAGU ACCESSORIES & MOBILES', 14, 11);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('FINANCIAL SALES, DUES CLEARANCES & EXPENSE REPORT', 14, 18);

  doc.text(`Period: ${periodLabel}`, pageWidth - 14, 11, { align: 'right' });
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 14, 18, { align: 'right' });

  // Summary Metrics Calculation
  const totalSales = filteredBills.reduce((sum, b) => sum + (b.total || 0), 0);
  const duesCleared = filteredDuesCollected.reduce((sum, d) => sum + (d.amount || 0), 0);
  const totalCredit = filteredBills.reduce((sum, b) => sum + (b.balance || 0), 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const netProfit = totalSales - totalExpenses;

  doc.setTextColor(10, 37, 64);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Financial Summary Overview', 14, 32);

  // AutoTable for Summary
  autoTable(doc, {
    startY: 35,
    head: [['Total Sales (Rs.)', 'Dues Cleared (Rs.)', 'Credit Dues (Rs.)', 'Expenses (Rs.)', 'Net Profit (Rs.)']],
    body: [
      [
        `Rs.${totalSales.toLocaleString('en-IN')}`,
        `Rs.${duesCleared.toLocaleString('en-IN')}`,
        `Rs.${totalCredit.toLocaleString('en-IN')}`,
        `Rs.${totalExpenses.toLocaleString('en-IN')}`,
        `Rs.${netProfit.toLocaleString('en-IN')}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [14, 14, 149], textColor: 255, fontStyle: 'bold', fontSize: 7 },
    bodyStyles: { fontSize: 8, fontStyle: 'bold', textColor: [10, 37, 64] },
    styles: { halign: 'center' },
  });

  // Sales Bills Breakdown Table
  const finalY1 = (doc as any).lastAutoTable.finalY || 55;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Sales Transactions (${filteredBills.length} Bills)`, 14, finalY1 + 8);

  const billsTableBody = filteredBills.map((b, idx) => {
    const paidAmt = b.paidAmount !== undefined ? b.paidAmount : ((b.total || 0) - (b.balance || 0));
    return [
      (idx + 1).toString(),
      b.date || '-',
      b.invId || '-',
      b.customer?.name || 'Cash Customer',
      b.paymentMethod || (b as any).paymentMode || 'Cash',
      `Rs.${(b.total || 0).toLocaleString('en-IN')}`,
      `Rs.${paidAmt.toLocaleString('en-IN')}`,
      `Rs.${(b.balance || 0).toLocaleString('en-IN')}`,
    ];
  });

  autoTable(doc, {
    startY: finalY1 + 11,
    head: [['S.No', 'Date', 'Invoice #', 'Customer Name', 'Mode', 'Bill Amt', 'Paid Amt', 'Credit Due']],
    body: billsTableBody.length > 0 ? billsTableBody : [['-', '-', '-', 'No bills recorded in this period', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [11, 94, 215], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { halign: 'center' },
      1: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
  });

  // Customer Due Collections & Clearances Table
  const finalY2 = (doc as any).lastAutoTable.finalY || 100;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Customer Due Collections & Clearances (${filteredDuesCollected.length} Transactions - Rs.${duesCleared.toLocaleString('en-IN')})`, 14, finalY2 + 8);

  const duesTableBody = filteredDuesCollected.map((d, idx) => [
    (idx + 1).toString(),
    d.date || '-',
    d.customerName || 'Customer',
    d.customerMobile || 'N/A',
    d.note || 'Due payment received',
    `Rs.${(d.amount || 0).toLocaleString('en-IN')}`,
    `Rs.${(d.remainingBalance !== undefined ? d.remainingBalance : 0).toLocaleString('en-IN')}`,
  ]);

  autoTable(doc, {
    startY: finalY2 + 11,
    head: [['S.No', 'Date', 'Customer Name', 'Mobile Number', 'Payment Note / Receipt', 'Amount Paid', 'Remaining Due']],
    body: duesTableBody.length > 0 ? duesTableBody : [['-', '-', 'No credit due collections recorded in this period', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [217, 119, 6], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { halign: 'center' },
      1: { halign: 'center' },
      3: { halign: 'center' },
      5: { halign: 'right', fontStyle: 'bold' },
      6: { halign: 'right' },
    },
  });

  // Operational Expenses Table
  const finalY3 = (doc as any).lastAutoTable.finalY || 150;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Operational Expenses (${filteredExpenses.length} Records - Rs.${totalExpenses.toLocaleString('en-IN')})`, 14, finalY3 + 8);

  const expensesTableBody = filteredExpenses.map((e, idx) => [
    (idx + 1).toString(),
    e.date || '-',
    e.desc || '-',
    e.paymentMode || 'Cash',
    `Rs.${(e.amount || 0).toLocaleString('en-IN')}`,
  ]);

  autoTable(doc, {
    startY: finalY3 + 11,
    head: [['S.No', 'Date', 'Expense Description', 'Payment Mode', 'Amount Spent']],
    body: expensesTableBody.length > 0 ? expensesTableBody : [['-', '-', 'No expenses logged in this period', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [225, 29, 72], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { halign: 'center' },
      1: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'right' },
    },
  });

  // Action Mode
  if (mode === 'download') {
    doc.save(`Financial_Report_${periodLabel.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
  } else if (mode === 'print') {
    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const win = window.open(blobUrl, '_blank');
    if (win) {
      win.focus();
      setTimeout(() => win.print(), 500);
    }
  }
}

export interface CustomerReportRow {
  sNo: number;
  name: string;
  mobile: string;
  addr: string;
  periodPurchasesCount: number;
  periodSpent: number;
  totalLifetimeSpent: number;
  totalCreditDue: number;
  lastVisitDate?: string;
  status: string;
}

export async function generateCustomerReportPDF(
  periodLabel: string,
  customerRows: CustomerReportRow[],
  totalPeriodRevenue: number,
  totalOutstandingDues: number,
  mode: 'download' | 'print' = 'download'
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header banner
  doc.setFillColor(14, 14, 149); // #0E0E95 brand navy
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('AZHAGU ACCESSORIES & MOBILES', 14, 11);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('CUSTOMER DIRECTORY & ACCOUNTS REPORT', 14, 18);

  doc.text(`Period: ${periodLabel}`, pageWidth - 14, 11, { align: 'right' });
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 14, 18, { align: 'right' });

  // Summary Metrics Section
  doc.setTextColor(10, 37, 64);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Customer Accounts Overview', 14, 32);

  const activeCount = customerRows.filter(r => r.periodPurchasesCount > 0 || r.periodSpent > 0).length;
  const duesCount = customerRows.filter(r => r.totalCreditDue > 0).length;

  autoTable(doc, {
    startY: 35,
    head: [['Total Customers Registered', 'Active in Period', 'Period Sales Revenue (Rs.)', 'Total Outstanding Dues (Rs.)', 'Customers with Dues']],
    body: [
      [
        customerRows.length.toString(),
        activeCount.toString(),
        `Rs.${totalPeriodRevenue.toLocaleString('en-IN')}`,
        `Rs.${totalOutstandingDues.toLocaleString('en-IN')}`,
        duesCount.toString(),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [14, 14, 149], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 8.5, fontStyle: 'bold', textColor: [10, 37, 64] },
    styles: { halign: 'center' },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 50;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Customer Directory & Transaction Details (${customerRows.length} Records)`, 14, finalY + 8);

  const tableBody = customerRows.map((c, idx) => [
    (idx + 1).toString(),
    c.name,
    c.mobile || 'N/A',
    c.addr || 'N/A',
    c.lastVisitDate || '-',
    c.periodPurchasesCount.toString(),
    `Rs.${c.periodSpent.toLocaleString('en-IN')}`,
    `Rs.${c.totalLifetimeSpent.toLocaleString('en-IN')}`,
    `Rs.${c.totalCreditDue.toLocaleString('en-IN')}`,
    c.status,
  ]);

  autoTable(doc, {
    startY: finalY + 11,
    head: [['S.No', 'Customer Name', 'Mobile Number', 'Billing Address', 'Last Visit', 'Bills in Period', 'Period Spent (Rs.)', 'Lifetime Spent (Rs.)', 'Credit Due (Rs.)', 'Status']],
    body: tableBody.length > 0 ? tableBody : [['-', 'No customer records found', '-', '-', '-', '-', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [11, 94, 215], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { fontStyle: 'bold' },
      2: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'center', cellWidth: 22 },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right', fontStyle: 'bold', textColor: [180, 83, 9] },
      9: { halign: 'center' },
    },
  });

  if (mode === 'download') {
    doc.save(`Customer_Report_${periodLabel.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
  } else if (mode === 'print') {
    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const win = window.open(blobUrl, '_blank');
    if (win) {
      win.focus();
      setTimeout(() => win.print(), 500);
    }
  }
}

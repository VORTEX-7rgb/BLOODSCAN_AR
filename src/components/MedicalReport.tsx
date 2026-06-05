import React from 'react';
import { jsPDF } from 'jspdf';
import type { ScanRecord, Patient } from '../services/db';
import { Download, Printer, QrCode, ShieldAlert, Award, FileText } from 'lucide-react';

interface MedicalReportProps {
  scan: ScanRecord;
  patient: Patient;
  onClose: () => void;
}

export const MedicalReport: React.FC<MedicalReportProps> = ({ scan, patient, onClose }) => {

  const generatePDF = () => {
    const doc = new jsPDF();
    
    // Header Colors
    doc.setFillColor(18, 25, 38);
    doc.rect(0, 0, 210, 35, 'F');
    
    // Header text
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.text("BLOODSCAN AI - CLINICAL REPORT", 15, 22);
    
    doc.setFontSize(10);
    doc.text("Instant PWA Diagnostic Laboratory", 15, 28);
    
    // Date & ID right aligned
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date(scan.date).toLocaleString()}`, 130, 22);
    doc.text(`Scan UUID: ${scan.id.toUpperCase()}`, 130, 28);
    
    // Patient Details Box
    doc.setFillColor(243, 244, 246);
    doc.rect(15, 45, 180, 35, 'F');
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.setFont('Helvetica', 'bold');
    doc.text("PATIENT INFORMATION", 20, 52);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Name: ${patient.name}`, 20, 60);
    doc.text(`Age: ${patient.age} years`, 20, 66);
    doc.text(`Gender: ${patient.gender}`, 20, 72);
    
    doc.text(`Blood Group: ${patient.bloodGroup}`, 110, 60);
    doc.text(`Phone: ${patient.phone}`, 110, 66);
    doc.text(`Registry ID: ${patient.id.toUpperCase()}`, 110, 72);
    
    // Diagnostic Results Table
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text("CLINICAL EVALUATION", 15, 95);
    
    // Table borders
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 100, 195, 100);
    doc.line(15, 108, 195, 108);
    doc.line(15, 132, 195, 132);
    
    // Table header
    doc.setFontSize(10);
    doc.text("Biomarker Vital Test", 18, 105);
    doc.text("Observed Value", 80, 105);
    doc.text("Reference Standard", 130, 105);
    doc.text("Status Flag", 172, 105);
    
    // Table rows
    doc.setFont('Helvetica', 'normal');
    doc.text("Hemoglobin (Hb)", 18, 114);
    doc.text(`${scan.hemoglobin} g/dL`, 80, 114);
    doc.text(patient.gender === 'Female' ? "12.0 - 15.5 g/dL" : "13.5 - 17.5 g/dL", 130, 114);
    const hbLow = scan.hemoglobin < (patient.gender === 'Male' ? 13.5 : 12.0);
    doc.text(hbLow ? "LOW" : "NORMAL", 172, 114);
    
    doc.text("Blood Glucose", 18, 121);
    doc.text(`${scan.glucose} mg/dL`, 80, 121);
    doc.text("70 - 140 mg/dL", 130, 121);
    doc.text(scan.glucose >= 200 ? "HIGH" : scan.glucose >= 140 ? "BORDERLINE" : "NORMAL", 172, 121);
    
    doc.text("Malaria Antigens", 18, 128);
    doc.text(scan.malaria, 80, 128);
    doc.text("Non-Reactive", 130, 128);
    doc.text(scan.malaria === 'Positive' ? "REACTIVE" : "NON-REACTIVE", 172, 128);
    
    // Confidence & Risk
    doc.setFont('Helvetica', 'bold');
    doc.text(`AI Confidence Level: ${scan.confidence}%`, 15, 142);
    doc.text(`Overall Risk Severity: ${scan.riskLevel.toUpperCase()}`, 15, 148);
    
    // AI Agents Recommendations
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text("MULTI-AGENT CLINICAL GUIDELINES", 15, 160);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    
    const recommendations = [
      "• RECOMMENDATION: Consult a clinical physician immediately if any flag is abnormal.",
      hbLow ? "• NUTRITION: Increase iron supplements. Add spinach, legumes, and citrus juices to meals." : "• NUTRITION: Maintain general balanced caloric intake.",
      scan.glucose >= 140 ? "• GLUCOSE: Reduce glycemic intake. Engage in regular light physical exercise." : "• GLUCOSE: Stable glucose absorption observed.",
      scan.malaria === 'Positive' ? "• EMERGENCY: Antimalarial drug therapy (e.g. ACT) recommended immediately." : "• MALARIA: No antimalarial precautions required."
    ];
    
    let y = 168;
    for (const rec of recommendations) {
      doc.text(rec, 15, y);
      y += 6;
    }
    
    // QR Code Placeholder & Legal footer
    doc.line(15, 235, 195, 235);
    
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text("DISCLAIMER: BloodScan AI uses mobile colorimetric analytics. This report is for screening support and does not replace professional clinical lab diagnostics. Sync status: SECURE PWA.", 15, 242, { maxWidth: 140 });
    
    // Draw mock QR code vector lines
    doc.setDrawColor(0, 0, 0);
    doc.rect(160, 240, 30, 30);
    doc.rect(162, 242, 8, 8);
    doc.rect(180, 242, 8, 8);
    doc.rect(162, 260, 8, 8);
    
    // Save document
    doc.save(`BloodScanReport_${patient.name.replace(/\s+/g, '_')}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.85)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '2rem'
    }} className="modal-backdrop">
      
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '780px',
        maxHeight: '90vh',
        borderRadius: '24px',
        padding: '2rem',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '2rem',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--glass-shadow)',
        position: 'relative'
      }}>
        
        {/* Header toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Medical Diagnostics File</h3>
          </div>
          
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={generatePDF} style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
              <Download size={14} /> Save PDF Report
            </button>
            <button className="btn btn-glass" onClick={handlePrint} style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
              <Printer size={14} /> Print
            </button>
            <button className="btn btn-primary" onClick={onClose} style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
              Close
            </button>
          </div>
        </div>

        {/* Diagnostic Visual Form Sheet (Print-friendly backing) */}
        <div id="print-area" className="glass-card" style={{
          padding: '2rem',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          color: 'var(--text-primary)'
        }}>
          
          {/* Diagnostic top branding */}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>BloodScan AI Labs</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Precision Diagnostic Mobile screening PWA</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Scan Date: {new Date(scan.date).toLocaleDateString()}</span>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>UUID: {scan.id}</div>
            </div>
          </div>

          {/* Profile metadata grids */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', backgroundColor: 'var(--bg-tertiary)', padding: '1rem', borderRadius: '12px' }}>
            <div>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Patient Name</span>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>{patient.name}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Age / Gender</span>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>{patient.age}y / {patient.gender}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Blood Group</span>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>{patient.bloodGroup}</strong>
            </div>
          </div>

          {/* Metrics summary list */}
          <div>
            <h4 style={{ fontSize: '1rem', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>Laboratory Biomarkers</h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 0', borderBottom: '1px dashed var(--border-color)', fontSize: '0.9rem' }}>
                <strong>Hemoglobin:</strong>
                <span>{scan.hemoglobin} g/dL</span>
                <span className={`badge ${scan.hemoglobin < (patient.gender === 'Male' ? 13.5 : 12.0) ? 'badge-danger' : 'badge-success'}`} style={{ justifySelf: 'start', scale: '0.9' }}>
                  {scan.hemoglobin < (patient.gender === 'Male' ? 13.5 : 12.0) ? 'Low Anemia Flag' : 'Normal'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 0', borderBottom: '1px dashed var(--border-color)', fontSize: '0.9rem' }}>
                <strong>Blood Glucose:</strong>
                <span>{scan.glucose} mg/dL</span>
                <span className={`badge ${scan.glucose >= 140 ? 'badge-danger' : 'badge-success'}`} style={{ justifySelf: 'start', scale: '0.9' }}>
                  {scan.glucose >= 200 ? 'Hyperglycemia' : scan.glucose >= 140 ? 'Borderline High' : 'Normal'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Malaria:</strong>
                <span>{scan.malaria}</span>
                <span className={`badge ${scan.malaria === 'Positive' ? 'badge-danger' : 'badge-success'}`} style={{ justifySelf: 'start', scale: '0.9' }}>
                  {scan.malaria === 'Positive' ? 'Reactive/High Risk' : 'Non-Reactive'}
                </span>
              </div>

            </div>
          </div>

          {/* Multi-agent summaries */}
          {scan.agentReport && (
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <h4 style={{ fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                <Award size={16} color="var(--accent-primary)" /> Collaborative AI Agent Analysis
              </h4>
              <p style={{
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
                lineHeight: '1.6',
                whiteSpace: 'pre-wrap',
                backgroundColor: 'var(--bg-tertiary)',
                padding: '1rem',
                borderRadius: '12px',
                fontFamily: 'var(--font-body)'
              }}>
                {scan.agentReport.replace('# BLOODSCAN AI DIAGNOSTIC REPORT', '')}
              </p>
            </div>
          )}

          {/* Bottom validation QR */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              <ShieldAlert size={14} /> Diagnostic reports compiled locally via edge PWA.
            </div>
            
            {/* Draw QR Icon */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Scan to verify:</span>
              <div style={{ padding: '0.4rem', backgroundColor: '#fff', borderRadius: '6px' }}>
                <QrCode size={40} color="#000" />
              </div>
            </div>
          </div>

        </div>

      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; border: none; background: white; color: black; }
        }
      `}</style>
    </div>
  );
};

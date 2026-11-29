'use client';

import React from 'react';
import { Award, Download, Printer, X, CheckCircle2, Building2, Calendar } from 'lucide-react';
import { useToast } from '@repo/ui/toast';

interface CertificateModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  usn?: string | null;
  college: string;
  eventTitle: string;
  clubName: string;
  eventDate: string;
  ticketCode: string;
  checkedInAt?: string | null;
}

export function CertificateModal({
  open,
  onClose,
  studentName,
  usn,
  college,
  eventTitle,
  clubName,
  eventDate,
  ticketCode,
  checkedInAt,
}: CertificateModalProps) {
  const { success, error } = useToast();

  if (!open) return null;

  const formattedDate = new Date(checkedInAt || eventDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleDownloadPng = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1130;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        error('Could not initialize canvas renderer.');
        return;
      }

      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle sea-blue outer border & inner frame
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 18;
      ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 4;
      ctx.strokeRect(60, 60, canvas.width - 120, canvas.height - 120);

      // Header sea-blue accent bar
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(60, 60, canvas.width - 120, 120);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CLUBPULSE • CAMPUS CO-CURRICULAR VERIFICATION', canvas.width / 2, 132);

      // Title
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText('Certificate of Participation', canvas.width / 2, 290);

      // Subtitle
      ctx.fillStyle = '#475569';
      ctx.font = '26px system-ui, -apple-system, sans-serif';
      ctx.fillText('THIS CERTIFICATE IS PROUDLY PRESENTED TO', canvas.width / 2, 370);

      // Student Name
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 68px Georgia, serif';
      ctx.fillText(studentName, canvas.width / 2, 470);

      // Underline under student name
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(420, 498);
      ctx.lineTo(canvas.width - 420, 498);
      ctx.stroke();

      // Identity line
      ctx.fillStyle = '#334155';
      ctx.font = '26px system-ui, -apple-system, sans-serif';
      const idLine = usn ? `${college}  •  USN: ${usn}` : college;
      ctx.fillText(idLine, canvas.width / 2, 548);

      // Description
      ctx.fillStyle = '#1e293b';
      ctx.font = '30px system-ui, -apple-system, sans-serif';
      ctx.fillText('for active participation and verified attendance at the campus event', canvas.width / 2, 645);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(eventTitle, canvas.width / 2, 720);

      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Hosted by ${clubName}`, canvas.width / 2, 778);

      // Footer metadata blocks
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('VERIFIED DATE', 140, 930);
      ctx.fillStyle = '#0f172a';
      ctx.font = '26px system-ui, -apple-system, sans-serif';
      ctx.fillText(formattedDate, 140, 968);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('HOSTING ORGANIZATION', canvas.width / 2, 930);
      ctx.fillStyle = '#0f172a';
      ctx.font = '26px system-ui, -apple-system, sans-serif';
      ctx.fillText(clubName, canvas.width / 2, 968);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('CREDENTIAL ID', canvas.width - 140, 930);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(ticketCode, canvas.width - 140, 968);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const safeTitle = eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
      link.href = dataUrl;
      link.download = `certificate-${safeTitle}-${ticketCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      success('Certificate PNG downloaded!');
    } catch {
      error('Failed to generate PNG certificate.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden my-8">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Verified Participation Certificate</h3>
              <p className="text-xs text-slate-500 font-mono">Credential ID: {ticketCode}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-xl transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition"
              aria-label="Close certificate"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Card */}
        <div className="p-6 md:p-10 bg-slate-100/70">
          <div className="certificate-printable bg-white border-[6px] border-sky-700 rounded-2xl p-2 shadow-sm">
            <div className="border-2 border-sky-200 rounded-xl p-8 md:p-12 text-center relative overflow-hidden">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-bold uppercase tracking-widest mb-6">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified Campus Attendance
              </div>

              <h2 className="text-3xl md:text-4xl font-extrabold font-serif text-slate-900 tracking-tight mb-3">
                Certificate of Participation
              </h2>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-semibold mb-6">
                This certificate is proudly presented to
              </p>

              <p className="text-3xl md:text-4xl font-extrabold text-sky-700 font-serif border-b-2 border-slate-200 pb-3 max-w-lg mx-auto mb-3">
                {studentName}
              </p>
              <p className="text-sm text-slate-600 font-medium mb-8">
                {college}
                {usn ? ` • USN: ${usn}` : ''}
              </p>

              <p className="text-sm md:text-base text-slate-600 max-w-xl mx-auto leading-relaxed mb-3">
                for actively participating and completing verified check-in at
              </p>
              <h4 className="text-xl md:text-2xl font-bold text-slate-900 mb-2">{eventTitle}</h4>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 mb-10">
                <Building2 className="w-4 h-4" />
                Hosted by {clubName}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-slate-200 text-left">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Verified Date
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-700" />
                    {formattedDate}
                  </div>
                </div>
                <div className="sm:text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Issuing Club
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-1">{clubName}</div>
                </div>
                <div className="sm:text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Credential Code
                  </div>
                  <div className="text-sm font-bold font-mono text-sky-700 mt-1">{ticketCode}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

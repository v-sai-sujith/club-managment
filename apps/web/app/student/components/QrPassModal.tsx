'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, QrCode, Calendar, MapPin, CheckCircle2, Building2, Download } from 'lucide-react';
import { downloadEventIcs } from '@repo/ui/export-utils';

interface QrPassModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  ticketCode: string;
  eventTitle: string;
  eventDescription: string;
  clubName: string;
  startDate: string;
  endDate: string;
  venue?: string | null;
  mode: string;
  studentName: string;
  usn?: string | null;
  attended: boolean;
}

export function QrPassModal({
  open,
  onClose,
  eventId,
  ticketCode,
  eventTitle,
  eventDescription,
  clubName,
  startDate,
  endDate,
  venue,
  mode,
  studentName,
  usn,
  attended,
}: QrPassModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open || !ticketCode) return;
    let active = true;
    QRCode.toDataURL(ticketCode, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, ticketCode]);

  if (!open) return null;

  const formattedStart = new Date(startDate).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `entry-pass-${ticketCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden my-6">
        <div className="bg-sky-700 text-white px-6 py-5 flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-100">
              <QrCode className="w-3.5 h-3.5" />
              Digital Entry Pass
            </div>
            <h3 className="text-lg font-extrabold mt-1 leading-snug">{eventTitle}</h3>
            <p className="text-xs text-sky-100 mt-0.5 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {clubName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="Close entry pass"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center space-y-5">
          {attended && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Checked In &amp; Verified
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 inline-flex flex-col items-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrDataUrl} alt={`QR Pass ${ticketCode}`} className="w-52 h-52 rounded-xl bg-white p-2 border border-slate-200" />
            ) : (
              <div className="w-52 h-52 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}
            <div className="mt-3 px-4 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-sm font-bold text-slate-900 tracking-wider">
              {ticketCode}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium">Attendee</span>
              <span className="font-bold text-slate-900 text-right">
                {studentName}
                {usn ? ` (${usn})` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-sky-700" />
                Schedule
              </span>
              <span className="font-semibold text-slate-800 text-right">{formattedStart}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-sky-700" />
                Venue / Mode
              </span>
              <span className="font-semibold text-slate-800 text-right capitalize">
                {venue || (mode === 'online' ? 'Online Session' : 'On Campus')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-sky-700" />
              Save QR Image
            </button>
            <button
              type="button"
              onClick={() =>
                downloadEventIcs({
                  id: eventId,
                  title: eventTitle,
                  description: eventDescription,
                  startDate,
                  endDate,
                  location: venue || (mode === 'online' ? 'Online Event' : 'Campus Venue'),
                  clubName,
                })
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-xs font-semibold text-white transition"
            >
              <Calendar className="w-3.5 h-3.5" />
              Add to Calendar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

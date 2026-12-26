import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { TvBackdrop } from '@/components/shared/ScreenArt'; // 23.2.0

export default function GiftCodeTV({ state }) {
  const gift = state?.pajama?.gift;
  if (!gift?.success) return null;
  const GIFT_CODE = gift.code || '—';

  const url = `${window.location.origin}/gift-unlock`;
  const phase = state?.pajama?.phase;
  const big = phase === 'gift' || phase === 'morning';

  if (!big) {
    return (
      <div className="fixed bottom-16 left-4 z-40 comic-panel bg-[#2a0b1d] p-2 text-center">
        <div className="text-[10px] tracking-[0.25em] font-bold text-[#F3C7D2]">ΚΩΔΙΚΟΣ ΚΡΥΨΩΝΑ</div>
        <div className="font-heading text-xl tracking-[0.12em] text-yellow-300">{GIFT_CODE}</div>
        <div className="text-[10px] text-[#F3C7D2]/80">/gift-unlock</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[70] bg-gradient-to-b from-[#14070f] via-[#14070f] to-slate-950 flex items-center justify-center p-6">
      <TvBackdrop slot="s232_t_gift" dim={0.6} />
      <div className="text-center space-y-4 max-w-3xl">
        <div className="text-6xl animate-bounce">🎁✨</div>
        <div className="font-heading text-4xl text-[#ffe0f2] drop-shadow-[0_0_28px_rgba(255,105,180,0.95)]">
          ΤΟ ΔΩΡΟ ΞΕΚΛΕΙΔΩΘΗΚΕ
        </div>
        <div className="text-lg text-[color:var(--pg-f7e3a8,#F7E3A8)]">
          Σκανάρετε το QR με το κινητό σας και βάλτε τον κωδικό στο Θησαυροφυλάκιο.
        </div>
        <div className="flex items-center justify-center gap-8 flex-wrap">
          <div className="bg-white p-3 rounded-xl">
            <QRCodeSVG value={url} size={220} level="M" />
          </div>
          <div>
            <div className="text-sm uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]">Μυστικός κωδικός</div>
            <div className="font-heading text-5xl tracking-[0.15em] text-yellow-300 drop-shadow-[0_0_26px_rgba(232,194,107,0.9)] animate-pulse mt-2">
              {GIFT_CODE}
            </div>
          </div>
        </div>
        <div className="text-sm text-[color:color-mix(in_srgb,var(--pg-f7e3a8,#F7E3A8)_80%,transparent)]">
          Η θυσία της βραδιάς πληκτρολογεί τον κωδικό στο κινητό της. Το link: {url}
        </div>
      </div>
    </div>
  );
}
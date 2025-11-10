import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900">
        AI Porezni Asistent
      </h1>
      <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
        Vaš pametni pomoćnik za obračun PDV-a na proviziju Booking.com-a i ispunjavanje e-Poreznih obrazaca.
      </p>
    </header>
  );
};

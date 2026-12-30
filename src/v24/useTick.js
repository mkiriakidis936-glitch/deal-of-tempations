import { useEffect, useState } from 'react';
// Ρολόι που ξαναζωγραφίζει κάθε ms (Δικαστής · Τροχός · Θέσεις).
export function useTick(ms = 15000) { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; }

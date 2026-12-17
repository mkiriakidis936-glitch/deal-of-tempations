// 32.9.0 · Δημόσιες σελίδες (Site, φόρμες, πρόσκληση, αναμνήσεις…): εκεί ΔΕΝ φορτώνεται τίποτα από το περιεχόμενο του παιχνιδιού.
const PUBLIC = /^\/(site|deal|forms|scan|bachelorette|portal|gift-unlock|gift|vip|memories|terms|privacy|login|register|forgot-password|reset-password|promo|live|rsvp|av-setup)(\/|$)/;
export const isPublicPath = (path = (typeof window !== 'undefined' ? window.location.pathname : '/')) => PUBLIC.test(path);

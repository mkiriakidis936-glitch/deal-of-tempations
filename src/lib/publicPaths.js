// 32.9.0 · Δημόσιες σελίδες (Site, φόρμες, πρόσκληση…): εκεί ΔΕΝ φορτώνεται τίποτα από το περιεχόμενο του παιχνιδιού.
const PUBLIC = /^\/(site|deal|forms|scan|bachelorette|portal|gift-unlock|gift|vip|terms|privacy|login|register|forgot-password|reset-password|promo|live|rsvp|av-setup)(\/|$)/;
export const isPublicPath = (path = (typeof window !== 'undefined' ? window.location.pathname : '/')) => PUBLIC.test(path);
// 27.1.0 · Φωτογραφία ανοίγματος: μόνο Admin, Tablet, TV, κινητά παιχνιδιού και οθόνες χειρισμού· ποτέ μέσα σε προεπισκόπηση (iframe).
const APP_SCREEN = /^\/(?:admin|tv\d?|play|host|control)?(?:\/|$)/;
export const isAppScreen = (path = '/') => APP_SCREEN.test(path);
export const showsOpenPhoto = () => typeof window !== 'undefined' && window.self === window.top && isAppScreen(window.location.pathname);

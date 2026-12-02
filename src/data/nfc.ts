/**
 * Contenuti della pagina /nfc. I prezzi sono INDICATIVI e vanno aggiornati qui.
 */

export const settori = [
  { titolo: "Campi sportivi e padel", testo: "Prenotazioni, profilo Instagram del circolo e recensioni, direttamente dal portachiavi dell'armadietto." },
  { titolo: "Bar e ristoranti", testo: "Menu digitale sul tavolo, recensioni Google alla cassa, Wi-Fi in un tocco." },
  { titolo: "Parrucchieri ed estetisti", testo: "Il cliente tocca la targhetta e prenota il prossimo appuntamento o lascia una recensione." },
  { titolo: "Negozi", testo: "Catalogo, sito o WhatsApp del negozio: un gadget brandizzato che continua a lavorare per te." },
] as const;

export const casiUso = [
  { id: "instagram", titolo: "Instagram e social", testo: "Più follower: apre direttamente il tuo profilo, senza cercare il nome." },
  { id: "recensioni", titolo: "Recensioni Google", testo: "Porta il cliente al modulo di recensione mentre è ancora soddisfatto." },
  { id: "menu", titolo: "Menu digitale", testo: "Menu sempre aggiornato, senza ristampare nulla." },
  { id: "sito", titolo: "Sito, WhatsApp, Wi-Fi", testo: "Qualsiasi link: sito, chat WhatsApp, rete Wi-Fi, contatto da salvare." },
] as const;

export const passi = [
  { n: "01", titolo: "Scegli l'oggetto", testo: "Portachiavi, targa da banco o da parete, con il tuo logo e i tuoi colori." },
  { n: "02", titolo: "Lo stampiamo e lo programmiamo", testo: "Inseriamo il chip NFC e lo colleghiamo al link che vuoi. Lo puoi cambiare in futuro." },
  { n: "03", titolo: "I clienti lo toccano", testo: "Basta avvicinare lo smartphone: si apre la pagina. Nessuna app, funziona su iPhone e Android." },
] as const;

export const prezzi = [
  { titolo: "Portachiavi NFC con logo", da: "8 €", unita: "cad.", note: "da 10 pezzi, prezzo decrescente con la quantità" },
  { titolo: "Targa NFC da banco", da: "25 €", unita: "cad.", note: "con supporto, logo e invito al tocco" },
  { titolo: "Targa NFC da parete", da: "30 €", unita: "cad.", note: "formato e colori su misura" },
] as const;

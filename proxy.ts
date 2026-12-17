import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import { agentVisitWrite } from "@/lib/ai-agent-visits";

/* Localised blog URL segments, English slug -> locale segment.
 *
 * Must stay in sync with `localizedSlug` in lib/blog.<locale>.part*.ts —
 * __tests__/lib/blog.test.ts asserts they match, because a drift here would
 * 301 a live URL into a 404.
 *
 * Arabic is deliberately absent: Arabic-script URLs are percent-encoded to
 * unreadable byte strings when shared, which loses the readability that is the
 * only real benefit of localising the slug in the first place. */
const BLOG_SLUGS_FR: Record<string, string> = {
  "volubilis-roman-ruins-guide": "volubilis-ruines-romaines",
  "meknes-moulay-idriss-guide": "meknes-moulay-idriss-guide",
  "casablanca-to-marrakech-tour-cost": "prix-circuit-casablanca-marrakech",
  "fly-into-casablanca-out-of-marrakech": "arriver-casablanca-repartir-marrakech",
  "7-day-agadir-itinerary-morocco": "itineraire-7-jours-maroc-depuis-agadir",
  "luxury-vs-standard-desert-camp-morocco": "campement-desert-luxe-ou-standard",
  "altitude-sickness-toubkal-guide": "mal-aigu-des-montagnes-toubkal",
  "morocco-with-kids-family-guide": "maroc-en-famille-avec-enfants",
  "morocco-camel-trek-sahara-guide": "trek-dromadaire-sahara-maroc",
  "toubkal-2-day-trek-cost": "prix-trek-toubkal-2-jours",
  "toubkal-4-day-trek-cost": "prix-trek-toubkal-4-jours",
  "toubkal-circuit-ifni-lake-cost": "prix-circuit-toubkal-lac-ifni",
  "toubkal-guide-cost": "prix-guide-toubkal",
  "marrakech-to-chefchaouen-tour-cost": "prix-circuit-marrakech-chefchaouen",
  "3-day-sahara-tour-cost-marrakech": "prix-circuit-sahara-3-jours-marrakech",
  "sahara-tour-from-agadir-cost": "prix-circuit-sahara-agadir",
  "family-desert-tour-morocco-cost": "prix-circuit-desert-famille-maroc",
  "toubkal-three-peaks-trek-cost": "prix-trek-trois-sommets-toubkal",
  "mgoun-massif-trek-cost": "prix-trek-massif-mgoun",
  "high-atlas-grand-traverse-cost": "prix-grande-traversee-haut-atlas",
  "toubkal-sahara-5day-cost": "prix-toubkal-sahara-5-jours",
  "high-atlas-village-trek-cost": "prix-trek-villages-haut-atlas",
  "morocco-tour-price-group-size": "prix-circuit-maroc-taille-groupe",
  "private-vs-shared-desert-tour-morocco": "circuit-desert-prive-ou-partage",
  "booking-morocco-tour-direct-vs-platform": "reserver-circuit-maroc-direct-ou-plateforme",
  "best-things-to-do-in-morocco": "que-faire-au-maroc",
  "shared-group-tours-morocco-guide": "circuits-partages-maroc",
  "moroccan-cooking-class-marrakech-guide": "cours-de-cuisine-marrakech",
  "morocco-festivals-calendar-by-month": "calendrier-festivals-maroc-par-mois",
  "getting-around-morocco-transport-guide": "se-deplacer-au-maroc-transports",
  "sahara-desert-weather-what-to-expect": "meteo-desert-sahara-maroc",
  "morocco-desert-camp-what-its-really-like": "campement-desert-maroc-realite",
  "how-booking-a-morocco-tour-works": "comment-fonctionne-la-reservation-maroc",
  "morocco-desert-in-winter-guide": "desert-maroc-en-hiver",
  "morocco-desert-tour-older-travellers": "circuit-desert-maroc-seniors",
  "cycling-mountain-biking-high-atlas-morocco": "velo-vtt-haut-atlas-maroc",
  "morocco-film-locations-tour": "lieux-de-tournage-maroc",
  "atlas-mountains-trek-with-kids": "trek-atlas-en-famille",
  "paradise-valley-agadir-cost": "prix-paradise-valley-agadir",
  "merzouga-3-day-tour-cost": "prix-circuit-merzouga-3-jours",
  "zagora-2-day-tour-cost": "prix-circuit-zagora-2-jours",
  "erg-chegaga-tour-cost": "prix-circuit-erg-chegaga",
  "ouzoud-waterfalls-day-trip-cost": "prix-excursion-cascades-ouzoud",
  "agafay-desert-evening-cost": "prix-soiree-desert-agafay",
  "3-day-vs-4-day-sahara-tour-marrakech": "circuit-sahara-3-ou-4-jours-marrakech",
  "berber-village-guesthouse-atlas-trek": "gite-berbere-village-trek-atlas",
  "morocco-imperial-cities-route-guide": "villes-imperiales-maroc-itineraire",
  "3-days-in-marrakech-itinerary": "3-jours-a-marrakech",
  "money-in-morocco-cash-atms-tipping": "argent-au-maroc-especes-pourboires",
  "erg-chebbi-weather-by-month": "meteo-erg-chebbi-par-mois",
  "toubkal-treks-compared-which-route": "comparatif-treks-toubkal",
  "fes-or-marrakech-which-to-visit": "fes-ou-marrakech",
  "stairway-to-heaven-land-art-erfoud": "escalier-celeste-erfoud",
  "how-many-days-sahara-desert-morocco": "combien-de-jours-desert-sahara-maroc",
  "marrakech-to-merzouga-route-guide": "route-marrakech-merzouga",
  "5-days-in-morocco-itinerary": "5-jours-au-maroc-itineraire",
};

const BLOG_SLUGS_ES: Record<string, string> = {
  "volubilis-roman-ruins-guide": "volubilis-ruinas-romanas",
  "meknes-moulay-idriss-guide": "meknes-moulay-idriss-guia",
  "casablanca-to-marrakech-tour-cost": "precio-tour-casablanca-marrakech",
  "fly-into-casablanca-out-of-marrakech": "llegar-casablanca-salir-marrakech",
  "7-day-agadir-itinerary-morocco": "itinerario-7-dias-marruecos-desde-agadir",
  "luxury-vs-standard-desert-camp-morocco": "campamento-desierto-lujo-o-estandar",
  "altitude-sickness-toubkal-guide": "mal-de-altura-toubkal",
  "morocco-with-kids-family-guide": "marruecos-con-ninos-guia-familiar",
  "morocco-camel-trek-sahara-guide": "trekking-camello-sahara-marruecos",
  "toubkal-2-day-trek-cost": "precio-trek-toubkal-2-dias",
  "toubkal-4-day-trek-cost": "precio-trek-toubkal-4-dias",
  "toubkal-circuit-ifni-lake-cost": "precio-circuito-toubkal-lago-ifni",
  "toubkal-guide-cost": "precio-guia-toubkal",
  "marrakech-to-chefchaouen-tour-cost": "precio-tour-marrakech-chefchaouen",
  "3-day-sahara-tour-cost-marrakech": "precio-tour-sahara-3-dias-marrakech",
  "sahara-tour-from-agadir-cost": "precio-tour-sahara-agadir",
  "family-desert-tour-morocco-cost": "precio-tour-desierto-familia-marruecos",
  "toubkal-three-peaks-trek-cost": "precio-trek-tres-cumbres-toubkal",
  "mgoun-massif-trek-cost": "precio-trek-macizo-mgoun",
  "high-atlas-grand-traverse-cost": "precio-gran-travesia-alto-atlas",
  "toubkal-sahara-5day-cost": "precio-toubkal-sahara-5-dias",
  "high-atlas-village-trek-cost": "precio-trek-pueblos-alto-atlas",
  "morocco-tour-price-group-size": "precio-circuito-marruecos-tamano-grupo",
  "private-vs-shared-desert-tour-morocco": "circuito-desierto-privado-o-compartido",
  "booking-morocco-tour-direct-vs-platform": "reservar-circuito-marruecos-directo-o-plataforma",
  "best-things-to-do-in-morocco": "que-hacer-en-marruecos",
  "shared-group-tours-morocco-guide": "circuitos-compartidos-marruecos",
  "moroccan-cooking-class-marrakech-guide": "clase-de-cocina-marrakech",
  "morocco-festivals-calendar-by-month": "calendario-festivales-marruecos-por-mes",
  "getting-around-morocco-transport-guide": "como-moverse-por-marruecos-transporte",
  "sahara-desert-weather-what-to-expect": "clima-desierto-sahara-marruecos",
  "morocco-desert-camp-what-its-really-like": "campamento-desierto-marruecos-realidad",
  "how-booking-a-morocco-tour-works": "como-funciona-la-reserva-marruecos",
  "morocco-desert-in-winter-guide": "desierto-marruecos-en-invierno",
  "morocco-desert-tour-older-travellers": "circuito-desierto-marruecos-mayores",
  "cycling-mountain-biking-high-atlas-morocco": "bicicleta-btt-alto-atlas-marruecos",
  "morocco-film-locations-tour": "lugares-de-rodaje-marruecos",
  "atlas-mountains-trek-with-kids": "trekking-atlas-con-ninos",
  "paradise-valley-agadir-cost": "precio-paradise-valley-agadir",
  "merzouga-3-day-tour-cost": "precio-tour-merzouga-3-dias",
  "zagora-2-day-tour-cost": "precio-tour-zagora-2-dias",
  "erg-chegaga-tour-cost": "precio-tour-erg-chegaga",
  "ouzoud-waterfalls-day-trip-cost": "precio-excursion-cascadas-ouzoud",
  "agafay-desert-evening-cost": "precio-noche-desierto-agafay",
  "3-day-vs-4-day-sahara-tour-marrakech": "tour-sahara-3-o-4-dias-marrakech",
  "berber-village-guesthouse-atlas-trek": "casa-bereber-pueblo-trekking-atlas",
  "morocco-imperial-cities-route-guide": "ciudades-imperiales-marruecos-ruta",
  "3-days-in-marrakech-itinerary": "3-dias-en-marrakech",
  "money-in-morocco-cash-atms-tipping": "dinero-en-marruecos-efectivo-propinas",
  "erg-chebbi-weather-by-month": "clima-erg-chebbi-por-meses",
  "toubkal-treks-compared-which-route": "comparativa-treks-toubkal",
  "fes-or-marrakech-which-to-visit": "fez-o-marrakech",
  "stairway-to-heaven-land-art-erfoud": "escalera-celeste-erfoud",
  "how-many-days-sahara-desert-morocco": "cuantos-dias-desierto-sahara-marruecos",
  "marrakech-to-merzouga-route-guide": "ruta-marrakech-merzouga",
  "5-days-in-morocco-itinerary": "5-dias-en-marruecos-itinerario",
};

const BLOG_SLUGS_DE: Record<string, string> = {
  "volubilis-roman-ruins-guide": "volubilis-roemische-ruinen",
  "meknes-moulay-idriss-guide": "meknes-moulay-idriss-reisefuehrer",
  "casablanca-to-marrakech-tour-cost": "kosten-rundreise-casablanca-marrakesch",
  "fly-into-casablanca-out-of-marrakech": "ankunft-casablanca-abflug-marrakesch",
  "7-day-agadir-itinerary-morocco": "7-tage-marokko-route-ab-agadir",
  "luxury-vs-standard-desert-camp-morocco": "wuestencamp-luxus-oder-standard",
  "altitude-sickness-toubkal-guide": "hoehenkrankheit-toubkal",
  "morocco-with-kids-family-guide": "marokko-mit-kindern-familienreise",
  "morocco-camel-trek-sahara-guide": "kameltrekking-sahara-marokko",
  "toubkal-2-day-trek-cost": "toubkal-trek-2-tage-kosten",
  "toubkal-4-day-trek-cost": "toubkal-trek-4-tage-kosten",
  "toubkal-circuit-ifni-lake-cost": "toubkal-runde-ifni-see-kosten",
  "toubkal-guide-cost": "toubkal-bergfuehrer-kosten",
  "marrakech-to-chefchaouen-tour-cost": "marrakesch-chefchaouen-tour-kosten",
  "3-day-sahara-tour-cost-marrakech": "sahara-tour-3-tage-marrakesch-kosten",
  "sahara-tour-from-agadir-cost": "sahara-tour-agadir-kosten",
  "family-desert-tour-morocco-cost": "familien-wuestentour-marokko-kosten",
  "toubkal-three-peaks-trek-cost": "toubkal-drei-gipfel-trek-kosten",
  "mgoun-massif-trek-cost": "mgoun-massiv-trek-kosten",
  "high-atlas-grand-traverse-cost": "hoher-atlas-grand-traverse-kosten",
  "toubkal-sahara-5day-cost": "toubkal-sahara-5-tage-kosten",
  "high-atlas-village-trek-cost": "hoher-atlas-dorftrek-kosten",
  "morocco-tour-price-group-size": "marokko-tour-preis-gruppengroesse",
  "private-vs-shared-desert-tour-morocco": "wuestentour-privat-oder-geteilt",
  "booking-morocco-tour-direct-vs-platform": "marokko-tour-direkt-oder-plattform-buchen",
  "best-things-to-do-in-morocco": "was-man-in-marokko-machen-kann",
  "shared-group-tours-morocco-guide": "gruppentouren-marokko",
  "moroccan-cooking-class-marrakech-guide": "kochkurs-marrakesch",
  "morocco-festivals-calendar-by-month": "marokko-festivals-kalender-nach-monat",
  "getting-around-morocco-transport-guide": "fortbewegung-in-marokko-verkehrsmittel",
  "sahara-desert-weather-what-to-expect": "wetter-sahara-wueste-marokko",
  "morocco-desert-camp-what-its-really-like": "wuestencamp-marokko-wie-es-wirklich-ist",
  "how-booking-a-morocco-tour-works": "wie-die-buchung-in-marokko-funktioniert",
  "morocco-desert-in-winter-guide": "marokko-wueste-im-winter",
  "morocco-desert-tour-older-travellers": "wuestentour-marokko-fuer-aeltere-reisende",
  "cycling-mountain-biking-high-atlas-morocco": "radfahren-mountainbiken-hoher-atlas-marokko",
  "morocco-film-locations-tour": "drehorte-marokko",
  "atlas-mountains-trek-with-kids": "atlas-trekking-mit-kindern",
  "paradise-valley-agadir-cost": "paradise-valley-agadir-kosten",
  "merzouga-3-day-tour-cost": "merzouga-3-tage-tour-kosten",
  "zagora-2-day-tour-cost": "zagora-2-tage-tour-kosten",
  "erg-chegaga-tour-cost": "erg-chegaga-tour-kosten",
  "ouzoud-waterfalls-day-trip-cost": "ouzoud-wasserfaelle-ausflug-kosten",
  "agafay-desert-evening-cost": "agafay-wuestenabend-kosten",
  "3-day-vs-4-day-sahara-tour-marrakech": "sahara-tour-3-oder-4-tage-marrakesch",
  "berber-village-guesthouse-atlas-trek": "berber-gaestehaus-dorf-atlas-trekking",
  "morocco-imperial-cities-route-guide": "koenigsstaedte-marokko-route",
  "3-days-in-marrakech-itinerary": "3-tage-in-marrakesch",
  "money-in-morocco-cash-atms-tipping": "geld-in-marokko-bargeld-trinkgeld",
  "erg-chebbi-weather-by-month": "wetter-erg-chebbi-merzouga",
  "toubkal-treks-compared-which-route": "toubkal-touren-vergleich",
  "fes-or-marrakech-which-to-visit": "fes-oder-marrakesch",
  "stairway-to-heaven-land-art-erfoud": "himmelstreppe-erfoud",
  "how-many-days-sahara-desert-morocco": "wie-viele-tage-sahara-marokko",
  "marrakech-to-merzouga-route-guide": "route-marrakesch-merzouga",
  "5-days-in-morocco-itinerary": "5-tage-marokko-reiseroute",
};

const BLOG_SLUGS_IT: Record<string, string> = {
  "volubilis-roman-ruins-guide": "volubilis-rovine-romane",
  "meknes-moulay-idriss-guide": "meknes-moulay-idriss-guida",
  "casablanca-to-marrakech-tour-cost": "prezzo-tour-casablanca-marrakech",
  "fly-into-casablanca-out-of-marrakech": "arrivo-casablanca-partenza-marrakech",
  "7-day-agadir-itinerary-morocco": "itinerario-7-giorni-marocco-da-agadir",
  "luxury-vs-standard-desert-camp-morocco": "campo-deserto-lusso-o-standard",
  "altitude-sickness-toubkal-guide": "mal-di-montagna-toubkal",
  "morocco-with-kids-family-guide": "marocco-con-bambini-guida-famiglie",
  "morocco-camel-trek-sahara-guide": "trekking-cammello-sahara-marocco",
  "toubkal-2-day-trek-cost": "prezzo-trek-toubkal-2-giorni",
  "toubkal-4-day-trek-cost": "prezzo-trek-toubkal-4-giorni",
  "toubkal-circuit-ifni-lake-cost": "prezzo-circuito-toubkal-lago-ifni",
  "toubkal-guide-cost": "prezzo-guida-toubkal",
  "marrakech-to-chefchaouen-tour-cost": "prezzo-tour-marrakech-chefchaouen",
  "3-day-sahara-tour-cost-marrakech": "prezzo-tour-sahara-3-giorni-marrakech",
  "sahara-tour-from-agadir-cost": "prezzo-tour-sahara-agadir",
  "family-desert-tour-morocco-cost": "prezzo-tour-deserto-famiglia-marocco",
  "toubkal-three-peaks-trek-cost": "prezzo-trek-tre-cime-toubkal",
  "mgoun-massif-trek-cost": "prezzo-trek-massiccio-mgoun",
  "high-atlas-grand-traverse-cost": "prezzo-grande-traversata-alto-atlante",
  "toubkal-sahara-5day-cost": "prezzo-toubkal-sahara-5-giorni",
  "high-atlas-village-trek-cost": "prezzo-trek-villaggi-alto-atlante",
  "morocco-tour-price-group-size": "prezzo-tour-marocco-dimensione-gruppo",
  "private-vs-shared-desert-tour-morocco": "tour-deserto-privato-o-condiviso",
  "booking-morocco-tour-direct-vs-platform": "prenotare-tour-marocco-diretto-o-piattaforma",
  "best-things-to-do-in-morocco": "cosa-fare-in-marocco",
  "shared-group-tours-morocco-guide": "tour-condivisi-marocco",
  "moroccan-cooking-class-marrakech-guide": "corso-di-cucina-marrakech",
  "morocco-festivals-calendar-by-month": "calendario-festival-marocco-per-mese",
  "getting-around-morocco-transport-guide": "spostarsi-in-marocco-trasporti",
  "sahara-desert-weather-what-to-expect": "clima-deserto-sahara-marocco",
  "morocco-desert-camp-what-its-really-like": "campo-deserto-marocco-com-e-davvero",
  "how-booking-a-morocco-tour-works": "come-funziona-la-prenotazione-marocco",
  "morocco-desert-in-winter-guide": "deserto-marocco-in-inverno",
  "morocco-desert-tour-older-travellers": "tour-deserto-marocco-anziani",
  "morocco-film-locations-tour": "location-film-marocco",
  "atlas-mountains-trek-with-kids": "trekking-atlante-con-bambini",
  "paradise-valley-agadir-cost": "prezzo-paradise-valley-agadir",
  "merzouga-3-day-tour-cost": "prezzo-tour-merzouga-3-giorni",
  "zagora-2-day-tour-cost": "prezzo-tour-zagora-2-giorni",
  "erg-chegaga-tour-cost": "prezzo-tour-erg-chegaga",
  "ouzoud-waterfalls-day-trip-cost": "prezzo-escursione-cascate-ouzoud",
  "agafay-desert-evening-cost": "prezzo-serata-deserto-agafay",
  "3-day-vs-4-day-sahara-tour-marrakech": "tour-sahara-3-o-4-giorni-marrakech",
  "berber-village-guesthouse-atlas-trek": "casa-berbera-villaggio-trekking-atlante",
  "morocco-imperial-cities-route-guide": "citta-imperiali-marocco-itinerario",
  "3-days-in-marrakech-itinerary": "3-giorni-a-marrakech",
  "money-in-morocco-cash-atms-tipping": "soldi-in-marocco-contanti-mance",
  "erg-chebbi-weather-by-month": "meteo-erg-chebbi-mese-per-mese",
  "toubkal-treks-compared-which-route": "confronto-trek-toubkal",
  "fes-or-marrakech-which-to-visit": "fes-o-marrakech",
  "stairway-to-heaven-land-art-erfoud": "scala-celeste-erfoud",
  "how-many-days-sahara-desert-morocco": "quanti-giorni-deserto-sahara-marocco",
  "marrakech-to-merzouga-route-guide": "percorso-marrakech-merzouga",
  "5-days-in-morocco-itinerary": "5-giorni-in-marocco-itinerario",
};

/* Localised tour URL segments, English slug -> locale segment.
 * Same contract as the blog maps above: must stay in sync with
 * `localizedSlug` in lib/tours.<locale>.ts, which a test asserts. */
const TOUR_SLUGS_FR: Record<string, string> = {
  "casablanca-fes-sahara-marrakech-5day": "casablanca-fes-sahara-marrakech-5-jours",
  "shared-merzouga-3day-marrakech": "desert-merzouga-3-jours-partage",
  "shared-zagora-2day-marrakech": "desert-zagora-2-jours-partage",
  "shared-ouzoud-waterfalls-day-trip": "excursion-partagee-cascades-ouzoud",
  "shared-agafay-dinner-camel-ride": "agafay-diner-dromadaire-spectacle-feu",
  "shared-essaouira-day-trip": "excursion-partagee-essaouira",
  "toubkal-summit-trek-4day": "trek-sommet-toubkal-4-jours",
  "sahara-3day-marrakech": "circuit-desert-3-jours-marrakech",
  "ourika-valley-day-hike": "randonnee-vallee-ourika-journee",
  "ouzoud-waterfalls-day-trip": "excursion-cascades-ouzoud",
  "agafay-desert-sunset": "coucher-soleil-desert-agafay",
  "marrakech-medina-cultural-tour": "visite-culturelle-medina-marrakech",
  "marrakech-to-fes-3day": "marrakech-fes-3-jours",
  "mgoun-massif-trek": "trek-massif-mgoun-7-jours",
  "paradise-valley-agadir": "paradise-valley-agadir-journee",
  "sous-massa-national-park": "parc-national-souss-massa",
  "taroudant-day-trip-agadir": "excursion-taroudant-agadir",
  "agadir-surf-lesson": "cours-surf-agadir",
  "anti-atlas-trekking-agadir": "trek-anti-atlas-agadir",
  "sahara-2day-agadir": "circuit-desert-2-jours-agadir",
  "souss-valley-cultural-tour": "circuit-culturel-vallee-souss",
  "agadir-to-essaouira-day-trip": "excursion-essaouira-agadir",
  "marrakech-to-chefchaouen-4day": "marrakech-chefchaouen-4-jours",
  "marrakech-imperial-cities-5day": "villes-imperiales-marrakech-5-jours",
  "zagora-2day-marrakech": "circuit-zagora-2-jours-marrakech",
  "erg-chegaga-3day-marrakech": "erg-chegaga-3-jours-marrakech",
  "desert-4day-marrakech": "circuit-desert-4-jours-marrakech",
  "merzouga-3day-agadir": "merzouga-3-jours-agadir",
  "zagora-2day-agadir": "circuit-zagora-2-jours-agadir",
  "erg-chegaga-3day-agadir": "erg-chegaga-3-jours-agadir",
  "desert-4day-agadir": "circuit-desert-4-jours-agadir",
  "agadir-to-fes-4day": "agadir-fes-4-jours",
  "agadir-to-chefchaouen-5day": "agadir-chefchaouen-5-jours",
  "agadir-imperial-cities-6day": "villes-imperiales-agadir-6-jours",
  "toubkal-circuit-ifni-lake-6day": "circuit-toubkal-lac-ifni-6-jours",
  "toubkal-summit-2day-marrakech": "ascension-toubkal-2-jours",
  "toubkal-aguelzim-pass-3day": "toubkal-col-aguelzim-3-jours",
  "toubkal-three-peaks-4000m-3day": "toubkal-trois-sommets-4000m-3-jours",
  "marrakech-food-market-tour": "visite-gastronomique-marrakech",
  "merzouga-stargazing-desert-tour": "nuit-etoilee-merzouga",
  "azzaden-valley-2day-trek": "trek-vallee-azzaden-2-jours",
  "atlas-mountains-3day-trek": "trek-villages-haut-atlas-3-jours",
  "family-atlas-4day-trek": "trek-atlas-famille-4-jours",
  "family-desert-4day-marrakech": "circuit-desert-famille-4-jours",
  "high-atlas-grand-traverse-15day": "grande-traversee-haut-atlas-15-jours",
  "toubkal-summit-sahara-5day": "toubkal-sahara-5-jours",
  "chegaga-camel-trek-8day": "trek-chameau-chegaga-8-jours",
  "morocco-highlights-toubkal-sahara-8day": "toubkal-sahara-8-jours-maroc",
};

const TOUR_SLUGS_ES: Record<string, string> = {
  "casablanca-fes-sahara-marrakech-5day": "casablanca-fez-sahara-marrakech-5-dias",
  "shared-merzouga-3day-marrakech": "desierto-merzouga-3-dias-compartido",
  "shared-zagora-2day-marrakech": "desierto-zagora-2-dias-compartido",
  "shared-ouzoud-waterfalls-day-trip": "excursion-compartida-cascadas-ouzoud",
  "shared-agafay-dinner-camel-ride": "agafay-cena-camello-espectaculo-fuego",
  "shared-essaouira-day-trip": "excursion-compartida-essaouira",
  "toubkal-summit-trek-4day": "trek-cumbre-toubkal-4-dias",
  "sahara-3day-marrakech": "tour-desierto-3-dias-marrakech",
  "ourika-valley-day-hike": "senderismo-valle-ourika",
  "ouzoud-waterfalls-day-trip": "excursion-cascadas-ouzoud",
  "agafay-desert-sunset": "atardecer-desierto-agafay",
  "marrakech-medina-cultural-tour": "tour-cultural-medina-marrakech",
  "marrakech-to-fes-3day": "marrakech-fez-3-dias",
  "mgoun-massif-trek": "trek-macizo-mgoun-7-dias",
  "paradise-valley-agadir": "paradise-valley-agadir-dia",
  "sous-massa-national-park": "parque-nacional-souss-massa",
  "taroudant-day-trip-agadir": "excursion-taroudant-agadir",
  "agadir-surf-lesson": "clase-surf-agadir",
  "anti-atlas-trekking-agadir": "trek-anti-atlas-agadir",
  "sahara-2day-agadir": "tour-desierto-2-dias-agadir",
  "souss-valley-cultural-tour": "tour-cultural-valle-souss",
  "agadir-to-essaouira-day-trip": "excursion-essaouira-agadir",
  "marrakech-to-chefchaouen-4day": "marrakech-chefchaouen-4-dias",
  "marrakech-imperial-cities-5day": "ciudades-imperiales-marrakech-5-dias",
  "zagora-2day-marrakech": "tour-zagora-2-dias-marrakech",
  "erg-chegaga-3day-marrakech": "erg-chegaga-3-dias-marrakech",
  "desert-4day-marrakech": "tour-desierto-4-dias-marrakech",
  "merzouga-3day-agadir": "merzouga-3-dias-agadir",
  "zagora-2day-agadir": "tour-zagora-2-dias-agadir",
  "erg-chegaga-3day-agadir": "erg-chegaga-3-dias-agadir",
  "desert-4day-agadir": "tour-desierto-4-dias-agadir",
  "agadir-to-fes-4day": "agadir-fez-4-dias",
  "agadir-to-chefchaouen-5day": "agadir-chefchaouen-5-dias",
  "agadir-imperial-cities-6day": "ciudades-imperiales-agadir-6-dias",
  "toubkal-circuit-ifni-lake-6day": "circuito-toubkal-lago-ifni-6-dias",
  "toubkal-summit-2day-marrakech": "ascension-toubkal-2-dias",
  "toubkal-aguelzim-pass-3day": "toubkal-collado-aguelzim-3-dias",
  "toubkal-three-peaks-4000m-3day": "toubkal-tres-cumbres-4000m-3-dias",
  "marrakech-food-market-tour": "tour-gastronomico-marrakech",
  "merzouga-stargazing-desert-tour": "noche-estrellas-merzouga",
  "azzaden-valley-2day-trek": "trek-valle-azzaden-2-dias",
  "atlas-mountains-3day-trek": "trek-pueblos-alto-atlas-3-dias",
  "family-atlas-4day-trek": "trek-atlas-familia-4-dias",
  "family-desert-4day-marrakech": "tour-desierto-familia-4-dias",
  "high-atlas-grand-traverse-15day": "gran-travesia-alto-atlas-15-dias",
  "toubkal-summit-sahara-5day": "toubkal-sahara-5-dias",
  "chegaga-camel-trek-8day": "trek-camellos-chegaga-8-dias",
  "morocco-highlights-toubkal-sahara-8day": "toubkal-sahara-8-dias-marruecos",
};

const TOUR_SLUGS_DE: Record<string, string> = {
  "casablanca-fes-sahara-marrakech-5day": "casablanca-fes-sahara-marrakesch-5-tage",
  "shared-merzouga-3day-marrakech": "merzouga-wueste-3-tage-geteilt",
  "shared-zagora-2day-marrakech": "zagora-wueste-2-tage-geteilt",
  "shared-ouzoud-waterfalls-day-trip": "ouzoud-wasserfaelle-gruppentour",
  "shared-agafay-dinner-camel-ride": "agafay-abendessen-kamelritt-feuershow",
  "shared-essaouira-day-trip": "essaouira-gruppentagestour",
  "toubkal-summit-trek-4day": "toubkal-gipfel-trek-4-tage",
  "sahara-3day-marrakech": "wuestentour-3-tage-marrakesch",
  "ourika-valley-day-hike": "wanderung-ourika-tal",
  "ouzoud-waterfalls-day-trip": "ausflug-ouzoud-wasserfaelle",
  "agafay-desert-sunset": "sonnenuntergang-agafay-wueste",
  "marrakech-medina-cultural-tour": "kulturtour-medina-marrakesch",
  "marrakech-to-fes-3day": "marrakesch-fes-3-tage",
  "mgoun-massif-trek": "mgoun-massiv-trek-7-tage",
  "paradise-valley-agadir": "paradise-valley-agadir-tagestour",
  "sous-massa-national-park": "nationalpark-souss-massa",
  "taroudant-day-trip-agadir": "ausflug-taroudant-agadir",
  "agadir-surf-lesson": "surfkurs-agadir",
  "anti-atlas-trekking-agadir": "anti-atlas-trekking-agadir",
  "sahara-2day-agadir": "wuestentour-2-tage-agadir",
  "souss-valley-cultural-tour": "kulturtour-souss-tal",
  "agadir-to-essaouira-day-trip": "ausflug-essaouira-agadir",
  "marrakech-to-chefchaouen-4day": "marrakesch-chefchaouen-4-tage",
  "marrakech-imperial-cities-5day": "koenigsstaedte-marrakesch-5-tage",
  "zagora-2day-marrakech": "zagora-tour-2-tage-marrakesch",
  "erg-chegaga-3day-marrakech": "erg-chegaga-3-tage-marrakesch",
  "desert-4day-marrakech": "wuestentour-4-tage-marrakesch",
  "merzouga-3day-agadir": "merzouga-3-tage-agadir",
  "zagora-2day-agadir": "zagora-tour-2-tage-agadir",
  "erg-chegaga-3day-agadir": "erg-chegaga-3-tage-agadir",
  "desert-4day-agadir": "wuestentour-4-tage-agadir",
  "agadir-to-fes-4day": "agadir-fes-4-tage",
  "agadir-to-chefchaouen-5day": "agadir-chefchaouen-5-tage",
  "agadir-imperial-cities-6day": "koenigsstaedte-agadir-6-tage",
  "toubkal-circuit-ifni-lake-6day": "toubkal-runde-ifni-see-6-tage",
  "toubkal-summit-2day-marrakech": "toubkal-besteigung-2-tage",
  "toubkal-aguelzim-pass-3day": "toubkal-aguelzim-pass-3-tage",
  "toubkal-three-peaks-4000m-3day": "toubkal-drei-gipfel-4000m-3-tage",
  "marrakech-food-market-tour": "kulinarische-tour-marrakesch",
  "merzouga-stargazing-desert-tour": "sternenhimmel-merzouga",
  "azzaden-valley-2day-trek": "azzaden-tal-trek-2-tage",
  "atlas-mountains-3day-trek": "hoher-atlas-dorftrek-3-tage",
  "family-atlas-4day-trek": "familien-atlas-trek-4-tage",
  "family-desert-4day-marrakech": "familien-wuestentour-4-tage",
  "high-atlas-grand-traverse-15day": "hoher-atlas-durchquerung-15-tage",
  "toubkal-summit-sahara-5day": "toubkal-sahara-5-tage",
  "chegaga-camel-trek-8day": "kameltrekking-chegaga-8-tage",
  "morocco-highlights-toubkal-sahara-8day": "toubkal-sahara-8-tage-marokko",
};

const TOUR_SLUGS_IT: Record<string, string> = {
  "casablanca-fes-sahara-marrakech-5day": "casablanca-fes-sahara-marrakech-5-giorni",
  "shared-merzouga-3day-marrakech": "deserto-merzouga-3-giorni-condiviso",
  "shared-zagora-2day-marrakech": "deserto-zagora-2-giorni-condiviso",
  "shared-ouzoud-waterfalls-day-trip": "escursione-condivisa-cascate-ouzoud",
  "shared-agafay-dinner-camel-ride": "agafay-cena-cammello-spettacolo-fuoco",
  "shared-essaouira-day-trip": "escursione-condivisa-essaouira",
  "toubkal-summit-trek-4day": "trek-cima-toubkal-4-giorni",
  "sahara-3day-marrakech": "tour-deserto-3-giorni-marrakech",
  "ourika-valley-day-hike": "escursione-valle-ourika",
  "ouzoud-waterfalls-day-trip": "gita-cascate-ouzoud",
  "agafay-desert-sunset": "tramonto-deserto-agafay",
  "marrakech-medina-cultural-tour": "tour-culturale-medina-marrakech",
  "marrakech-to-fes-3day": "marrakech-fes-3-giorni",
  "mgoun-massif-trek": "trek-massiccio-mgoun-7-giorni",
  "paradise-valley-agadir": "paradise-valley-agadir-giornata",
  "sous-massa-national-park": "parco-nazionale-souss-massa",
  "taroudant-day-trip-agadir": "gita-taroudant-agadir",
  "agadir-surf-lesson": "lezione-surf-agadir",
  "anti-atlas-trekking-agadir": "trek-anti-atlante-agadir",
  "sahara-2day-agadir": "tour-deserto-2-giorni-agadir",
  "souss-valley-cultural-tour": "tour-culturale-valle-souss",
  "agadir-to-essaouira-day-trip": "gita-essaouira-agadir",
  "marrakech-to-chefchaouen-4day": "marrakech-chefchaouen-4-giorni",
  "marrakech-imperial-cities-5day": "citta-imperiali-marrakech-5-giorni",
  "zagora-2day-marrakech": "tour-zagora-2-giorni-marrakech",
  "erg-chegaga-3day-marrakech": "erg-chegaga-3-giorni-marrakech",
  "desert-4day-marrakech": "tour-deserto-4-giorni-marrakech",
  "merzouga-3day-agadir": "merzouga-3-giorni-agadir",
  "zagora-2day-agadir": "tour-zagora-2-giorni-agadir",
  "erg-chegaga-3day-agadir": "erg-chegaga-3-giorni-agadir",
  "desert-4day-agadir": "tour-deserto-4-giorni-agadir",
  "agadir-to-fes-4day": "agadir-fes-4-giorni",
  "agadir-to-chefchaouen-5day": "agadir-chefchaouen-5-giorni",
  "agadir-imperial-cities-6day": "citta-imperiali-agadir-6-giorni",
  "toubkal-circuit-ifni-lake-6day": "circuito-toubkal-lago-ifni-6-giorni",
  "toubkal-summit-2day-marrakech": "salita-toubkal-2-giorni",
  "toubkal-aguelzim-pass-3day": "toubkal-passo-aguelzim-3-giorni",
  "toubkal-three-peaks-4000m-3day": "toubkal-tre-cime-4000m-3-giorni",
  "marrakech-food-market-tour": "tour-gastronomico-marrakech",
  "merzouga-stargazing-desert-tour": "notte-stellata-merzouga",
  "azzaden-valley-2day-trek": "trek-valle-azzaden-2-giorni",
  "atlas-mountains-3day-trek": "trek-villaggi-alto-atlante-3-giorni",
  "family-atlas-4day-trek": "trek-atlante-famiglia-4-giorni",
  "family-desert-4day-marrakech": "tour-deserto-famiglia-4-giorni",
  "high-atlas-grand-traverse-15day": "grande-traversata-alto-atlante-15-giorni",
  "toubkal-summit-sahara-5day": "toubkal-sahara-5-giorni",
  "chegaga-camel-trek-8day": "trek-cammelli-chegaga-8-giorni",
  "morocco-highlights-toubkal-sahara-8day": "toubkal-sahara-8-giorni-marocco",
};

const LOCALES = ["en", "fr", "es", "de", "it", "ar"];
const DEFAULT_LOCALE = "en";

// Search-engine and AI crawlers. Matched loosely on purpose: a false positive
// only means a bot gets English, which is the canonical version anyway.
const CRAWLER_UA =
  /bot|crawler|spider|crawling|googlebot|bingbot|yandex|duckduckbot|baiduspider|slurp|facebookexternalhit|embedly|quora link preview|showyoubot|outbrain|pinterest|slackbot|vkshare|w3c_validator|whatsapp|telegram|discord|gptbot|chatgpt|perplexity|claudebot|anthropic|applebot|amazonbot|ccbot/i;

function isCrawler(request: NextRequest): boolean {
  return CRAWLER_UA.test(request.headers.get("user-agent") ?? "");
}

function getLocale(request: NextRequest): string {
  const acceptLang = request.headers.get("accept-language") ?? "";
  for (const segment of acceptLang.split(",")) {
    const lang = segment.trim().split(";")[0].toLowerCase().split("-")[0];
    if (LOCALES.includes(lang)) return lang;
  }
  return DEFAULT_LOCALE;
}

/** Does this path already start with a /<locale> segment? Shared by the www
 *  handler and the fall-through locale redirect so the two cannot disagree
 *  about what counts as already-localised. */
function hasLocalePrefix(pathname: string) {
  return LOCALES.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );
}

/** Crawler-facing files that exist at exactly one path, with no locale prefix.
 *
 *  They are matched by `config.matcher` ONLY so the .vercel.app redirect below
 *  can reach them -- the preview host was serving "Allow: /" under its own
 *  name, which is how Google indexed wild-atlas-six.vercel.app as a separate
 *  site. On the real host they must pass straight through: every other branch
 *  in proxy() ends at the locale redirect, which would rewrite /robots.txt to
 *  /en/robots.txt and take robots.txt and the sitemap off the site entirely. */
const HOST_LEVEL_FILES = new Set(["/robots.txt", "/sitemap.xml"]);

/** Query parameters that filter /<lang>/tours and /<lang>/blog. */
const FILTER_PARAMS = {
  tours: ["q", "origin", "cat", "diff", "dur", "price", "place"],
  blog: ["category", "region"],
} as const;

export function proxy(request: NextRequest, event?: NextFetchEvent) {
  const host = request.headers.get("host") ?? "";
  if (host.endsWith(".vercel.app")) {
    const url = new URL(request.url);
    url.host = "marrakechecotours.com";
    url.protocol = "https";
    return NextResponse.redirect(url, 308);
  }

  // Past the preview-host check, these serve as-is on the canonical host.
  if (HOST_LEVEL_FILES.has(request.nextUrl.pathname)) return;

  // AI assistants reading a page for someone are counted here, before any
  // redirect below can return, because Clarity never sees them: it waits for
  // "Accept all", which an assistant never clicks (lib/ai-agent-visits.ts).
  // waitUntil sends the row after the response, so no page waits for it.
  const agentVisit = agentVisitWrite(request.headers, request.nextUrl.pathname);
  if (agentVisit) event?.waitUntil(agentVisit);

  // Consolidate the www host onto the bare apex, which every canonical, the
  // sitemap, and all JSON-LD already point to. Without this Googlebot indexes
  // www.* and marrakechecotours.* as separate duplicate URLs. 308 (permanent)
  // so ranking signals consolidate onto the apex.
  if (host.startsWith("www.")) {
    const url = new URL(request.url);
    url.host = host.slice(4);
    url.protocol = "https";
    // Add the locale prefix here too when the path lacks one, so www root goes
    // straight to https://apex/en instead of chaining apex root -> apex/en.
    // Search Console listed both www roots under "Page with redirect", and a
    // two-hop chain is a wasted crawl on the single most-linked URL on the site.
    if (!hasLocalePrefix(url.pathname)) {
      const locale = isCrawler(request) ? DEFAULT_LOCALE : getLocale(request);
      url.pathname = `/${locale}${url.pathname === "/" ? "" : url.pathname}`;
    }
    return NextResponse.redirect(url, 308);
  }

  const { pathname } = request.nextUrl;

  // Redirect guessed/legacy category slugs to a real category so external links
  // (and Googlebot's URL guesses like /categories/imperial) land on a live page
  // instead of a 404. Keys are the bad slug, values the real CATEGORIES id.
  const CATEGORY_ALIASES: Record<string, string> = {
    imperial: "cultural",
    "imperial-cities": "cultural",
    culture: "cultural",
    trek: "trekking",
    trekking: "trekking",
    sahara: "desert",
    "day-trips": "day-tours",
    "day-tour": "day-tours",
    // Search Console 404 report, 2026-11-12: /ar/categories/hiking, from an
    // outside link. There is no hiking category; trekking is the page meant.
    hiking: "trekking",
  };
  // Mangled tour slugs that outside sites link to (Search Console 404 report,
  // 2026-11-12, all crawled 2026-11-01). Someone's CMS appended "-0" / "-182"
  // to our real slugs. Each was a visitor landing on a 404 instead of the tour.
  const TOUR_ALIASES: Record<string, string> = {
    "agafay-desert-sunset-0": "agafay-desert-sunset",
    "ourika-valley-day-hike-0": "ourika-valley-day-hike",
    "taroudant-day-trip-agadir-182": "taroudant-day-trip-agadir",
  };
  // Posts whose URL segment differs per locale. English slug -> per-locale
  // segment. Only posts published from 2026-08 are listed: older posts are
  // already indexed and ranking under the English slug, and renaming those
  // would trade real positions for a marginal gain.
  //
  // Kept as a literal rather than imported from lib/blog so the edge bundle
  // does not pull in the whole 5,000-line post corpus.
  const BLOG_LOCALIZED_SLUGS: Record<string, Record<string, string>> = {
    fr: BLOG_SLUGS_FR,
    es: BLOG_SLUGS_ES,
    de: BLOG_SLUGS_DE,
    it: BLOG_SLUGS_IT,
  };
  const TOUR_LOCALIZED_SLUGS: Record<string, Record<string, string>> = {
    fr: TOUR_SLUGS_FR,
    es: TOUR_SLUGS_ES,
    de: TOUR_SLUGS_DE,
    it: TOUR_SLUGS_IT,
  };
  const tourMatch = pathname.match(/^\/([a-z]{2})\/tours\/([^/]+)\/?$/);
  if (tourMatch) {
    const [, loc, rawSlug] = tourMatch;
    const alias = TOUR_ALIASES[rawSlug];
    const slug = alias ?? rawSlug;
    const target = TOUR_LOCALIZED_SLUGS[loc]?.[slug] ?? alias;
    if (target && target !== rawSlug) {
      const url = request.nextUrl.clone();
      url.pathname = `/${loc}/tours/${target}`;
      // 308 rather than 301: these are the booking pages, and 308 preserves the
      // request method. Permanent either way, so ranking signals consolidate.
      return NextResponse.redirect(url, 308);
    }
  }

  const blogMatch = pathname.match(/^\/([a-z]{2})\/blog\/([^/]+)\/?$/);
  if (blogMatch) {
    const [, loc, slug] = blogMatch;
    const target = BLOG_LOCALIZED_SLUGS[loc]?.[slug];
    if (target && target !== slug) {
      const url = request.nextUrl.clone();
      url.pathname = `/${loc}/blog/${target}`;
      // 301: the localised URL is canonical, so consolidate signals onto it.
      return NextResponse.redirect(url, 301);
    }
  }

  const catMatch = pathname.match(/^\/([a-z]{2})\/categories\/([^/]+)\/?$/);
  if (catMatch) {
    const [, loc, slug] = catMatch;
    const target = CATEGORY_ALIASES[slug];
    if (target && target !== slug) {
      const url = request.nextUrl.clone();
      url.pathname = `/${loc}/categories/${target}`;
      return NextResponse.redirect(url, 301);
    }
  }

  // The news page was removed on 2026-11-15 (2 impressions and 0 clicks in 90
  // days; it sent visitors to other publishers). Its address goes to the blog,
  // which is where the site's own writing is, instead of a 404.
  const newsMatch = pathname.match(/^\/([a-z]{2})\/news\/?$/);
  if (newsMatch && LOCALES.includes(newsMatch[1])) {
    const url = request.nextUrl.clone();
    url.pathname = `/${newsMatch[1]}/blog`;
    return NextResponse.redirect(url, 308);
  }

  // Filtered views of the tour and blog indexes stay out of Google. The two
  // pages used to say "noindex" in <meta robots> by reading searchParams on
  // the server, which made them the only pages rendered on every request.
  // They are prerendered now (2026-11-27), so the header says it instead.
  // Same rule as before: noindex the facet combinations, keep links followed.
  const listMatch = pathname.match(/^\/([a-z]{2})\/(tours|blog)\/?$/);
  if (listMatch && LOCALES.includes(listMatch[1])) {
    const keys = FILTER_PARAMS[listMatch[2] as "tours" | "blog"];
    if (keys.some((k) => request.nextUrl.searchParams.get(k))) {
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", "noindex, follow");
      return res;
    }
  }

  if (hasLocalePrefix(pathname)) return;

  // Crawlers get the canonical default locale, never an Accept-Language guess.
  // Googlebot commonly sends "Accept-Language: it" or similar, and honouring it
  // meant /tours redirected to /it/tours — which is how 66 Italian URLs ended
  // up indexed against 25 English ones. Real users still get their language.
  const locale = isCrawler(request) ? DEFAULT_LOCALE : getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  // 308, not the default 307: routing an unprefixed path to a locale is a
  // permanent decision, and Google only consolidates ranking signals through
  // a permanent redirect. A 307 leaves both URLs as separate candidates.
  return NextResponse.redirect(request.nextUrl, 308);
}

export const config = {
  // Skip Next internals, the API, and any request for a file with an extension
  // (og-image.jpg, icon.svg, the IndexNow key .txt, etc.) so static assets in
  // /public are served directly instead of being swept into the locale redirect.
  //
  // robots.txt and sitemap.xml are the two deliberate exceptions. They carry
  // extensions, so the rule above skipped them -- which meant the preview host
  // served "User-Agent: * / Allow: /" under its OWN name while every HTML page
  // 308'd away. Google accepted the invitation and indexed
  // wild-atlas-six.vercel.app/tours?origin=marrakech as a separate result,
  // competing with the real domain. Matching them here lets the .vercel.app
  // redirect at the top of proxy() cover them too.
  //
  // Everything else in /public keeps its exemption on purpose:
  // google0efcdd8577e942f1.html is the Search Console verification file and
  // 2dc71b105b5a38bfaceaace47ca6e7b9.txt is the IndexNow key. Redirecting
  // either would break verification for the whole property.
  matcher: [
    "/((?!_next|api|.*\\.[\\w]+$).*)",
    "/robots.txt",
    "/sitemap.xml",
  ],
};

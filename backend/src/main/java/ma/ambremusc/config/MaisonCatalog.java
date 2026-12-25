package ma.ambremusc.config;

/**
 * Liste des maisons de parfum connues, au format « Nom;Pays ».
 * Au démarrage, les maisons absentes sont ajoutées une fois par version de liste (voir VERSION) :
 * une maison supprimée dans l'admin ne revient pas, sauf si la version change.
 */
final class MaisonCatalog {
    private MaisonCatalog() {}

    /** À incrémenter quand on ajoute des maisons à la liste. */
    static final int VERSION = 2;

    static final String DEFAULT = """
        # ---- Maisons de créateurs : France ----
        Dior;France
        Chanel;France
        Guerlain;France
        Yves Saint Laurent;France
        Lancôme;France
        Givenchy;France
        Hermès;France
        Cartier;France
        Jean Paul Gaultier;France
        Paco Rabanne;France
        Mugler;France
        Azzaro;France
        Cacharel;France
        Kenzo;France
        Lacoste;France
        Boucheron;France
        Van Cleef & Arpels;France
        Chloé;France
        Nina Ricci;France
        Rochas;France
        Lanvin;France
        Balmain;France
        Celine;France
        Louis Vuitton;France
        Jacques Fath;France
        Courrèges;France
        Sisley;France
        Clarins;France
        L'Occitane en Provence;France
        Yves Rocher;France
        Annick Goutal;France
        Lalique;France
        Cerruti;France
        Montana;France
        Ungaro;France
        Ted Lapidus;France
        Chopard;Suisse
        # ---- Maisons de créateurs : Italie ----
        Giorgio Armani;Italie
        Emporio Armani;Italie
        Versace;Italie
        Dolce & Gabbana;Italie
        Prada;Italie
        Miu Miu;Italie
        Gucci;Italie
        Valentino;Italie
        Bvlgari;Italie
        Salvatore Ferragamo;Italie
        Moschino;Italie
        Roberto Cavalli;Italie
        Missoni;Italie
        Fendi;Italie
        Acqua di Parma;Italie
        Ermenegildo Zegna;Italie
        Trussardi;Italie
        Bottega Veneta;Italie
        # ---- Maisons de créateurs : autres pays ----
        Carolina Herrera;Espagne
        Loewe;Espagne
        Adolfo Dominguez;Espagne
        Burberry;Royaume-Uni
        Alexander McQueen;Royaume-Uni
        Jimmy Choo;Royaume-Uni
        Stella McCartney;Royaume-Uni
        Paul Smith;Royaume-Uni
        Dunhill;Royaume-Uni
        Hugo Boss;Allemagne
        Montblanc;Allemagne
        Jil Sander;Allemagne
        Davidoff;Suisse
        Calvin Klein;États-Unis
        Ralph Lauren;États-Unis
        Narciso Rodriguez;États-Unis
        Marc Jacobs;États-Unis
        Michael Kors;États-Unis
        Tommy Hilfiger;États-Unis
        DKNY;États-Unis
        Estée Lauder;États-Unis
        Clinique;États-Unis
        Elizabeth Arden;États-Unis
        Coach;États-Unis
        Tiffany & Co.;États-Unis
        Abercrombie & Fitch;États-Unis
        Victoria's Secret;États-Unis
        Ariana Grande;États-Unis
        Viktor & Rolf;Pays-Bas
        Issey Miyake;Japon
        Elie Saab;Liban
        Zara;Espagne
        Mango;Espagne
        # ---- Maisons de niche ----
        Tom Ford;États-Unis
        Creed;France
        Maison Francis Kurkdjian;France
        Parfums de Marly;France
        Initio Parfums Privés;France
        Kilian;France
        Diptyque;France
        Le Labo;États-Unis
        Byredo;Suède
        Memo Paris;France
        Montale;France
        Mancera;France
        Xerjoff;Italie
        Nishane;Turquie
        Amouage;Oman
        Frédéric Malle;France
        Serge Lutens;France
        L'Artisan Parfumeur;France
        Atelier Cologne;France
        Maison Margiela;France
        Penhaligon's;Royaume-Uni
        Jo Malone London;Royaume-Uni
        Clive Christian;Royaume-Uni
        Roja Parfums;Royaume-Uni
        Floris London;Royaume-Uni
        Ormonde Jayne;Royaume-Uni
        Bond No. 9;États-Unis
        Juliette Has a Gun;France
        Etat Libre d'Orange;France
        Histoires de Parfums;France
        Maison Crivelli;France
        BDK Parfums;France
        Ex Nihilo;France
        Goldfield & Banks;Australie
        Tiziana Terenzi;Italie
        Acqua dell'Elba;Italie
        Profumum Roma;Italie
        Orto Parisi;Italie
        Nasomatto;Italie
        Bois 1920;Italie
        Carner Barcelona;Espagne
        Zoologist;Canada
        Escentric Molecules;Allemagne
        Vilhelm Parfumerie;France
        Essential Parfums;France
        Matière Première;France
        Marc-Antoine Barrois;France
        Maison Tahité;France
        Henry Jacques;France
        Sospiro;Italie
        Stéphane Humbert Lucas 777;France
        Andy Tauer;Suisse
        # ---- Maisons orientales ----
        Lattafa;Émirats arabes unis
        Rasasi;Émirats arabes unis
        Ajmal;Émirats arabes unis
        Armaf;Émirats arabes unis
        Al Haramain;Émirats arabes unis
        Swiss Arabian;Émirats arabes unis
        Afnan;Émirats arabes unis
        Ard Al Zaafaran;Émirats arabes unis
        Nabeel;Émirats arabes unis
        Khadlaj;Émirats arabes unis
        Maison Alhambra;Émirats arabes unis
        Fragrance World;Émirats arabes unis
        French Avenue;Émirats arabes unis
        Ahmed Al Maghribi;Émirats arabes unis
        Zimaya;Émirats arabes unis
        Rayhaan;Émirats arabes unis
        Paris Corner;Émirats arabes unis
        Asdaaf;Émirats arabes unis
        Al Wataniah;Émirats arabes unis
        Ajyad;Émirats arabes unis
        Gulf Orchid;Émirats arabes unis
        Ard Al Khaleej;Émirats arabes unis
        My Perfumes;Émirats arabes unis
        Hamidi;Émirats arabes unis
        Surrati;Arabie saoudite
        Al Rehab;Arabie saoudite
        Arabian Oud;Arabie saoudite
        Abdul Samad Al Qurashi;Arabie saoudite
        Ibraheem Al Qurashi;Arabie saoudite
        Kayali;Émirats arabes unis
        Ojar;Émirats arabes unis
        Boadicea the Victorious;Royaume-Uni
        Widian;Émirats arabes unis
        Thameen;Royaume-Uni
        """;
}

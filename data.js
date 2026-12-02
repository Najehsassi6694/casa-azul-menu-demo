// Données Casa Azul — sources : carte officielle (PDF publié sur casa-restaurant.fr, version 2026)
// et page d'accueil du site (horaires, contact). À mettre à jour quand la carte évolue.
window.CASA = {
  restaurant: {
    name: 'Casa Azul',
    address: '11 Rue de la Corne, 77300 Fontainebleau',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Casa+Azul+11+Rue+de+la+Corne+77300+Fontainebleau',
    phone: '01 60 96 51 17',
    phoneHref: 'tel:+33160965117',
    email: 'casavictoria77300@gmail.com',
    website: 'https://casa-restaurant.fr/',
    instagram: 'https://www.instagram.com/casa_azul_restaurant_/',
    instagramHandle: '@casa_azul_restaurant_',
    facebook: 'https://www.facebook.com/p/CASA-AZUL-100049058576331/',
    // 0 = dimanche … 6 = samedi ; créneaux "HH:MM-HH:MM"
    hours: {
      0: ['12:00-14:00', '19:00-21:30'],
      1: [],
      2: ['19:00-22:00'],
      3: ['12:00-14:00', '19:00-22:00'],
      4: ['12:00-14:00', '19:00-22:00'],
      5: ['12:00-14:00', '19:00-22:00'],
      6: ['12:00-14:00', '19:00-22:00'],
    },
  },

  // Catégories dans l'ordre de la carte
  categories: [
    { id: 'menu', fr: 'Menu Expérience', en: 'Experience menu' },
    { id: 'entrees', fr: 'Entrées', en: 'Starters' },
    { id: 'salades', fr: 'Salades', en: 'Salads' },
    { id: 'plats', fr: 'Plats de la Casa', en: 'House specials' },
    { id: 'tacos', fr: 'Tacos', en: 'Tacos',
      note: { fr: 'Petite tortilla de maïs de 13 cm · sans gluten · servis en paire', en: 'Two 13 cm corn tortillas · gluten-free · served as a pair' } },
    { id: 'quesadillas', fr: 'Quesadillas', en: 'Quesadillas',
      note: { fr: 'Grande tortilla de blé de 30 cm, garnie de notre mélange signature de trois fromages', en: 'Large 30 cm flour tortilla filled with our signature three-cheese blend' } },
    { id: 'desserts', fr: 'Desserts', en: 'Desserts' },
  ],

  // tags : veg = sans viande ni poisson, spicy = sauce relevée (spicy mayo)
  items: [
    // MENU EXPÉRIENCE
    { id: 'menu-experience', cat: 'menu', price: 25, kind: 'menu',
      fr: { name: 'Menu Expérience', desc: 'Deux paires de tacos OU une quesadilla, accompagnées d’une salade au choix' },
      en: { name: 'Experience menu', desc: 'Two pairs of tacos or one quesadilla, served with your choice of salad' } },

    // ENTRÉES
    { id: 'guacamole', cat: 'entrees', price: 12, tags: ['veg'],
      fr: { name: 'Guacamole Maison', desc: 'Avocat, pico de gallo, feta, citron vert, chips de maïs' },
      en: { name: 'Guacamole Maison', desc: 'Avocado, pico de gallo, feta, lime and corn chips' } },
    { id: 'nachos', cat: 'entrees', price: 12, tags: ['veg'],
      fr: { name: 'Nachos Cheddar', desc: 'Chips de maïs, crème de cheddar, pico de gallo, salsa maison' },
      en: { name: 'Cheddar Nachos', desc: 'Corn chips, cheddar cheese sauce, pico de gallo and house salsa' } },
    { id: 'mais-grille', cat: 'entrees', price: 10, tags: ['veg', 'spicy'],
      fr: { name: 'Maïs Grillé', desc: 'Feta, spicy mayo, pickles, coriandre' },
      en: { name: 'Grilled Corn', desc: 'Feta, spicy mayo, pickles, cilantro' } },
    { id: 'oeuf-casa', cat: 'entrees', price: 10, tags: ['veg'],
      fr: { name: 'L’œuf de la Casa', desc: 'Œuf parfait, espuma de maïs, légumes du marché' },
      en: { name: 'L’œuf de la Casa', desc: '63 °C egg, sweet corn espuma and seasonal vegetables' } },

    // SALADES
    { id: 'la-verde', cat: 'salades', price: 14, tags: ['veg'],
      fr: { name: 'La Verde', desc: 'Burrata, jeunes pousses d’épinards, petits pois, menthe fraîche, parmesan, mélange de graines, vinaigrette maison' },
      en: { name: 'La Verde', desc: 'Burrata, baby spinach, green peas, fresh mint, Parmesan, mixed seeds, house vinaigrette' } },
    { id: 'la-roja', cat: 'salades', price: 14, tags: ['veg'],
      fr: { name: 'La Roja', desc: 'Carpaccio de betteraves, feta, roquette, noix concassées, pickles, vinaigrette maison' },
      en: { name: 'La Roja', desc: 'Beetroot carpaccio, feta, arugula, crushed walnuts, pickles, house vinaigrette' } },
    { id: 'ephemere', cat: 'salades', price: null,
      fr: { name: 'L’Éphémère', desc: 'Notre création du moment, imaginée selon les produits de saison' },
      en: { name: 'L’Éphémère', desc: 'Our seasonal creation, inspired by the freshest ingredients available' } },

    // PLATS DE LA CASA
    { id: 'carne-asada', cat: 'plats', price: 28,
      fr: { name: 'Carne Asada', desc: 'Cœur de rumsteak, mariné et saisi à la plancha, légumes grillés, sauce chimichurri' },
      en: { name: 'Carne Asada', desc: 'Marinated rump steak, grilled à la plancha, grilled vegetables, house chimichurri' } },
    { id: 'ceviche', cat: 'plats', price: 26,
      fr: { name: 'Ceviche', desc: 'Daurade marinée au citron vert, avocat, mangue, concombre, oignon rouge, mousseline de petits pois à la menthe, pickles' },
      en: { name: 'Ceviche', desc: 'Sea bream cured in lime, avocado, mango, cucumber, red onion, mint pea mousseline, pickles' } },
    { id: 'thon-snacke', cat: 'plats', price: 25,
      fr: { name: 'Thon Snacké', desc: 'Thon juste saisi, mousseline de patate douce, jeunes pousses, pickles, sauce au sésame' },
      en: { name: 'Thon Snacké', desc: 'Lightly seared tuna, sweet potato mousseline, baby greens, pickles, sesame dressing' } },

    // TACOS (prix de la paire)
    { id: 'taco-tinga', cat: 'tacos', price: 8,
      fr: { name: 'Tinga de Poulet', desc: 'Poulet, marinade maison, feta, pickles d’oignons rouges' },
      en: { name: 'Chicken Tinga', desc: 'House-marinated chicken, feta and house pickles' } },
    { id: 'taco-pibil', cat: 'tacos', price: 8,
      fr: { name: 'Porc Pibil', desc: 'Porc mariné, ananas rôti, pickles de chou rouge' },
      en: { name: 'Pork Pibil', desc: 'House-marinated pork, roasted pineapple, house pickles' } },
    { id: 'taco-barbacoa', cat: 'tacos', price: 8,
      fr: { name: 'Barbacoa de Bœuf', desc: 'Bœuf mijoté, pico de gallo, salsa verde' },
      en: { name: 'Beef Barbacoa', desc: 'Slow-cooked beef, pico de gallo, salsa verde' } },
    { id: 'taco-veggie', cat: 'tacos', price: 8, tags: ['veg'],
      fr: { name: 'Veggie du Moment', desc: 'Création végétarienne selon les produits de saison' },
      en: { name: 'Veggie', desc: 'Chef’s seasonal creation' } },
    { id: 'taco-artichaut', cat: 'tacos', price: 8, tags: ['veg', 'spicy'],
      fr: { name: 'Artichaut Pané', desc: 'Artichaut croustillant, spicy mayo, pickles' },
      en: { name: 'Crispy Artichoke', desc: 'Crispy artichoke, spicy mayo, house pickles' } },
    { id: 'taco-birria', cat: 'tacos', price: 10,
      fr: { name: 'Birria', desc: 'Barbacoa de bœuf, fromage, consommé maison' },
      en: { name: 'Birria', desc: 'Slow-cooked beef, melted cheese and house consommé' } },
    { id: 'taco-crevette', cat: 'tacos', price: 12, tags: ['spicy'],
      fr: { name: 'Crevette', desc: 'Crevettes marinées, guacamole, spicy mayo' },
      en: { name: 'Shrimp', desc: 'Grilled shrimp, guacamole, spicy mayo' } },

    // QUESADILLAS (option Cheesy crust +2 €)
    { id: 'quesa-tinga', cat: 'quesadillas', price: 14, cheesy: true,
      fr: { name: 'Tinga de Poulet', desc: 'Poulet, marinade maison' },
      en: { name: 'Chicken Tinga', desc: 'House-marinated chicken' } },
    { id: 'quesa-pibil', cat: 'quesadillas', price: 14, cheesy: true,
      fr: { name: 'Porc Pibil', desc: 'Porc mariné' },
      en: { name: 'Pork Pibil', desc: 'House-marinated pork' } },
    { id: 'quesa-barbacoa', cat: 'quesadillas', price: 14, cheesy: true,
      fr: { name: 'Barbacoa de Bœuf', desc: 'Bœuf mijoté' },
      en: { name: 'Beef Barbacoa', desc: 'Slow-cooked beef' } },
    { id: 'quesa-choriqueso', cat: 'quesadillas', price: 14, cheesy: true,
      fr: { name: 'Choriqueso', desc: 'Chorizo, jeunes pousses' },
      en: { name: 'Choriqueso', desc: 'Chorizo and fresh greens' } },
    { id: 'quesa-veggie', cat: 'quesadillas', price: 14, cheesy: true, tags: ['veg'],
      fr: { name: 'Veggie du Moment', desc: 'Création végétarienne selon les produits de saison' },
      en: { name: 'Veggie', desc: 'Chef’s seasonal creation' } },
    { id: 'quesa-clasica', cat: 'quesadillas', price: 12, cheesy: true, tags: ['veg'],
      fr: { name: 'La Clásica au Fromage', desc: 'Notre mélange signature de trois fromages' },
      en: { name: 'The Classic', desc: 'Our signature three-cheese blend' } },

    // DESSERTS
    { id: 'brownie', cat: 'desserts', price: 10,
      fr: { name: 'Brownie', desc: 'Brownie au chocolat, dulce de leche' },
      en: { name: 'Brownie', desc: 'Chocolate brownie, dulce de leche' } },
    { id: 'flan-fuego', cat: 'desserts', price: 10,
      fr: { name: 'Flan Fuego', desc: 'Notre flan mexicain, flambé à la tequila' },
      en: { name: 'Flan Fuego', desc: 'Our Mexican flan, flambéed with tequila' } },
    { id: 'crumble', cat: 'desserts', price: 10,
      fr: { name: 'Crumble de la Casa', desc: 'Fruits de saison, crème fouettée' },
      en: { name: 'Crumble de la Casa', desc: 'Seasonal fruits, whipped cream' } },
  ],

  CHEESY_CRUST: 2,
};

const DOMAIN_EVENTS = {
  CLIENT_CREE: 'client_cree',
  CLIENT_MODIFIE: 'client_modifie',
  CLIENT_SUPPRIME: 'client_supprime',
  PRODUIT_CREE: 'produit_cree',
  PRODUIT_MODIFIE: 'produit_modifie',
  PRODUIT_SUPPRIME: 'produit_supprime',
  FACTURE_CREEE: 'facture_creee',
  FACTURE_SUPPRIMEE: 'facture_supprimee',
  AVOIR_CREE: 'avoir_cree',
  AVOIR_APPROUVE: 'avoir_approuve',
  AVOIR_REMBOURSE: 'avoir_rembourse',
  AVOIR_DEDUIT: 'avoir_deduit',
  AVOIR_ANNULE: 'avoir_annule',
  AJUSTEMENT_STOCK: 'ajustement_stock',
  PAIEMENT_RECU: 'paiement_recu',
  RETOUR_PRODUIT: 'retour_produit',
  STOCK_FAIBLE: 'stock_faible',
  FACTURE_EN_RETARD: 'facture_en_retard'
};

const DOMAIN_EVENT_LIST = Object.values(DOMAIN_EVENTS);

module.exports = {
  DOMAIN_EVENTS,
  DOMAIN_EVENT_LIST
};

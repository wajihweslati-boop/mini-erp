/**
 * Fichier: frontend/src/setupWarnings.js
 * 
 * Configure les avertissements et messages de développement
 * À importer dans index.js au démarrage de l'app
 */

export const setupWarnings = () => {
  if (import.meta.env.DEV) {
    const stripeKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY || import.meta.env.REACT_APP_STRIPE_PUBLIC_KEY;
    const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.REACT_APP_API_URL;
    
    if (!stripeKey || stripeKey === 'pk_test_placeholder' || stripeKey === 'pk_test_51...') {
      console.warn(
        '%c⚠️  STRIPE NON CONFIGURÉ%c\n' +
        'Pour activer les paiements Stripe:\n' +
        '1. Créez un compte sur https://stripe.com\n' +
        '2. Copiez votre clé "Publishable key"\n' +
        '3. Mettez-la dans frontend/.env:\n' +
        '   VITE_STRIPE_PUBLIC_KEY=pk_test_votre_clé\n' +
        '4. Redémarrez l\'app (npm run dev)\n' +
        'Pour plus d\'aide: voir STRIPE_SETUP_GUIDE.md',
        'color: #f39c12; font-weight: bold; font-size: 14px;',
        'color: inherit; font-size: 12px;'
      );
    } else if (stripeKey.startsWith('pk_test_')) {
      console.log(
        '%c✅ STRIPE CONFIGURÉ (MODE TEST)%c\n' +
        'Utilisez ces données de test:\n' +
        'Carte: 4242 4242 4242 4242\n' +
        'Exp: 12/25 | CVC: 123\n' +
        'Plus de cartes de test: https://stripe.com/docs/testing',
        'color: #27ae60; font-weight: bold; font-size: 14px;',
        'color: inherit; font-size: 12px;'
      );
    } else if (stripeKey.startsWith('pk_live_')) {
      console.error(
        '%c🚨 ATTENTION: MODE PRODUCTION LIVE%c\n' +
        'Vous êtes en DÉVELOPPEMENT avec une clé PRODUCTION\n' +
        'Remplacez IMMÉDIATEMENT par une clé pk_test_\n' +
        'Sinon vos clients vont déjà être chargés!',
        'color: #e74c3c; font-weight: bold; font-size: 14px;',
        'color: inherit; font-size: 12px;'
      );
    }

    // Afficher l'URL de l'API
    console.log(
      '%cℹ️  API URL: %c' + apiUrl,
      'font-weight: bold;',
      'font-family: monospace;'
    );
  }
};

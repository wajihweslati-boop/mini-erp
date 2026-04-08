#!/bin/bash

# ============================================
# Script de Configuration Login/Register
# ============================================
# 
# Ce script réinitialise la base de données
# et configure correctement les identifiants admin
#
# ============================================

echo "=================================="
echo "🔐 Configuration Login/Register"
echo "=================================="
echo ""

# Vérifier que MySQL est disponible
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL client non trouvé. Installez-le d'abord."
    exit 1
fi

# Configuration
DB_USER="root"
DB_PASSWORD="wajih123"
DB_NAME="mini_erp"
DB_HOST="localhost"

echo "📋 Configuration :"
echo "   Host: $DB_HOST"
echo "   User: $DB_USER"
echo "   Database: $DB_NAME"
echo ""

# 1. Demander confirmation
read -p "Êtes-vous sûr de vouloir réinitialiser la base de données ? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Opération annulée"
    exit 1
fi

echo ""
echo "⏳ Réinitialisation en cours..."
echo ""

# 2. Exécuter le script SQL complet
mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD < database.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Base de données réinitialisée avec succès !"
    echo ""
    echo "=================================="
    echo "📝 Identifiants de connexion :"
    echo "=================================="
    echo ""
    echo "   Email: admin@erp.com"
    echo "   Mot de passe: admin123"
    echo ""
    echo "=================================="
    echo "🎉 Vous pouvez maintenant vous connecter !"
    echo "=================================="
else
    echo ""
    echo "❌ Erreur lors de la réinitialisation"
    exit 1
fi

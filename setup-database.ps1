# ============================================
# Script PowerShell - Configuration Login/Register
# ============================================
# 
# Ce script réinitialise la base de données et configure les identifiants admin
# 
# À exécuter dans PowerShell depuis le dossier racine du projet
# ============================================

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "🔐 Configuration Login/Register" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que MySQL est disponible
$mysqlCheck = cmd /c "where mysql" 2>$null
if (-not $mysqlCheck) {
    Write-Host "❌ MySQL client non trouvé." -ForegroundColor Red
    Write-Host "   Installez MySQL Community Server ou ajoutez MySQL aux variables d'environnement" -ForegroundColor Yellow
    exit 1
}

# Configuration
$DB_USER = "root"
$DB_PASSWORD = "wajih123"
$DB_NAME = "mini_erp"
$DB_HOST = "localhost"

Write-Host "📋 Configuration :" -ForegroundColor Green
Write-Host "   Host: $DB_HOST"
Write-Host "   User: $DB_USER"
Write-Host "   Database: $DB_NAME"
Write-Host ""

# Demander confirmation
$confirmation = Read-Host "Êtes-vous sûr de vouloir réinitialiser la base de données ? (y/n)"
if ($confirmation -ne "y" -and $confirmation -ne "Y") {
    Write-Host "❌ Opération annulée" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "⏳ Réinitialisation en cours..." -ForegroundColor Yellow
Write-Host ""

# Exécuter le script SQL
try {
    # Vérifier que le fichier existe
    if (-not (Test-Path "database.sql")) {
        Write-Host "❌ Erreur: database.sql non trouvé" -ForegroundColor Red
        exit 1
    }

    # Lire le fichier SQL
    $sqlContent = Get-Content -Path "database.sql" -Raw
    
    # Exécuter via MySQL
    $sqlContent | mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Base de données réinitialisée avec succès !" -ForegroundColor Green
        Write-Host ""
        Write-Host "==================================" -ForegroundColor Green
        Write-Host "📝 Identifiants de connexion :" -ForegroundColor Green
        Write-Host "==================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "   Email: admin@erp.com" -ForegroundColor Yellow
        Write-Host "   Mot de passe: admin123" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "==================================" -ForegroundColor Green
        Write-Host "🎉 Vous pouvez maintenant vous connecter !" -ForegroundColor Green
        Write-Host "==================================" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "❌ Erreur lors de la réinitialisation" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Erreur: $_" -ForegroundColor Red
    exit 1
}

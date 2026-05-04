// ===== DONNÉES GLOBALES =====
let accounts = JSON.parse(localStorage.getItem('accounts')) || [];
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// ===== MENU LATÉRAL =====
function loadSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const currentPage = window.location.pathname.split('/').pop();
    sidebar.innerHTML = `
        <div class="sidebar">
            <div class="logo">
                <i class="fas fa-seedling"></i>
                <span>CashFlow</span>
            </div>
            <nav>
                <a href="dashboard.html" class="nav-link ${currentPage === 'dashboard.html' ? 'active' : ''}">
                    <i class="fas fa-home"></i>
                    <span>Accueil</span>
                </a>
                <a href="accounts.html" class="nav-link ${currentPage === 'accounts.html' ? 'active' : ''}">
                    <i class="fas fa-wallet"></i>
                    <span>Mes Comptes</span>
                </a>
                <a href="transactions.html" class="nav-link ${currentPage === 'transactions.html' ? 'active' : ''}">
                    <i class="fas fa-exchange-alt"></i>
                    <span>Activité</span>
                </a>
                <a href="analytics.html" class="nav-link ${currentPage === 'analytics.html' ? 'active' : ''}">
                    <i class="fas fa-chart-line"></i>
                    <span>Analytics</span>
                </a>
            </nav>
            <div class="sidebar-footer">
                <div class="theme-toggle">
                    <i class="fas fa-moon"></i>
                </div>
                <div class="ai-assistant">
                    <i class="fas fa-robot"></i>
                    <span>Assistant</span>
                </div>
            </div>
        </div>
    `;
}

// ===== SAUVEGARDE DES DONNÉES =====
function saveData() {
    localStorage.setItem('accounts', JSON.stringify(accounts));
    localStorage.setItem('transactions', JSON.stringify(transactions));
        updateAI(); // <-- AJOUTE CETTE LIGNE

}
// ===== 1. INITIALISATION DE L'IA =====
document.addEventListener('DOMContentLoaded', () => {
    // Récupérer vos données existantes (adaptez ces lignes)
    const accounts = getAccounts(); // Remplacez par votre méthode
    const transactions = getTransactions(); // Remplacez par votre méthode

    // Initialiser l'IA
    const financialAI = new FinancialAI();
    financialAI.setUserData({ accounts, transactions });

    // Stocker l'instance pour y accéder partout
    window.financialAI = financialAI;

    // Lancer la première analyse
    financialAI.runFullAnalysis();
});

// ===== 2. MISE À JOUR AUTOMATIQUE DE L'IA =====
// Appelez cette fonction après chaque modification de données
function updateAI() {
    if (window.financialAI) {
        const accounts = getAccounts(); // Votre méthode existante
        const transactions = getTransactions(); // Votre méthode existante
        financialAI.setUserData({ accounts, transactions });
        financialAI.runFullAnalysis();
    }
}

// ===== 3. AFFICHAGE DES CONSEILS (optionnel) =====
function displayAdvice() {
    if (!window.financialAI) return;

    const adviceContainer = document.getElementById('ai-advice') ||
                           document.createElement('div');
    adviceContainer.id = 'ai-advice';

    const state = financialAI.getAIState();
    adviceContainer.innerHTML = `
        <h3>Conseils financiers</h3>
        ${state.savingsOpportunities.map(opp => `
            <div class="advice">
                <strong>${financialAI.getOpportunityTypeLabel(opp.type)}</strong>
                <p>${opp.description}</p>
                <small>Économie potentielle: ${opp.potentialSavings}€</small>
            </div>
        `).join('')}
    `;

    if (!document.getElementById('ai-advice')) {
        document.body.appendChild(adviceContainer);
    }
}

// ===== VARIABLES GLOBALES =====
let expenseChart, incomeChart, monthlyChart;
const categories = {
    expense: [
        { id: 'food', name: 'Alimentation', icon: 'fa-utensils' },
        { id: 'transport', name: 'Transport', icon: 'fa-car' },
        { id: 'housing', name: 'Logement', icon: 'fa-home' },
        { id: 'entertainment', name: 'Loisirs', icon: 'fa-gamepad' },
        { id: 'shopping', name: 'Shopping', icon: 'fa-shopping-bag' },
        { id: 'health', name: 'Santé', icon: 'fa-heartbeat' },
        { id: 'bills', name: 'Factures', icon: 'fa-file-invoice' },
        { id: 'other', name: 'Autre', icon: 'fa-ellipsis-h' }
    ],
    income: [
        { id: 'salary', name: 'Salaire', icon: 'fa-money-bill-wave' },
        { id: 'gift', name: 'Cadeau', icon: 'fa-gift' },
        { id: 'investment', name: 'Investissement', icon: 'fa-chart-line' },
        { id: 'other', name: 'Autre', icon: 'fa-ellipsis-h' }
    ]
};

// ===== INITIALISATION =====
function initAnalytics() {
    loadSummaryCards();
    loadExpensePieChart();
    loadMonthlyLineChart();
    loadCategoryDetails();
    generateAIAdvice();
}

// ===== GESTION DE LA PÉRIODE =====
function setupPeriodSelector() {
    const periodSelect = document.getElementById('period-select');
    const customPeriod = document.querySelectorAll('.custom-period');
    const startDate = document.getElementById('start-date');
    const endDate = document.getElementById('end-date');
    const applyBtn = document.getElementById('apply-period');

    // Dates par défaut
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const firstDayOfYear = new Date(today.getFullYear(), 0, 1);

    startDate.value = firstDayOfMonth.toISOString().split('T')[0];
    endDate.value = today.toISOString().split('T')[0];

    periodSelect.addEventListener('change', () => {
        if (periodSelect.value === 'custom') {
            customPeriod.forEach(el => el.style.display = 'flex');
        } else {
            customPeriod.forEach(el => el.style.display = 'none');

            // Mettre à jour les dates selon la période sélectionnée
            if (periodSelect.value === 'month') {
                startDate.value = firstDayOfMonth.toISOString().split('T')[0];
                endDate.value = today.toISOString().split('T')[0];
            } else if (periodSelect.value === 'last-month') {
                const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                const lastDayOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                startDate.value = lastMonth.toISOString().split('T')[0];
                endDate.value = lastDayOfLastMonth.toISOString().split('T')[0];
            } else if (periodSelect.value === 'year') {
                startDate.value = firstDayOfYear.toISOString().split('T')[0];
                endDate.value = today.toISOString().split('T')[0];
            }
        }
    });

    applyBtn.addEventListener('click', () => {
        loadSummaryCards();
        loadExpensePieChart();
        loadMonthlyLineChart();
        loadCategoryDetails();
        generateAIAdvice();
    });
}

// ===== CARTES DE SYNTHÈSE =====
function loadSummaryCards() {
    const { startDate, endDate } = getPeriodDates();
    const transactions = getTransactionsInPeriod(startDate, endDate);

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(transaction => {
        if (transaction.type === 'income') {
            totalIncome += parseFloat(transaction.amount);
        } else {
            totalExpenses += parseFloat(transaction.amount);
        }
    });

    const netBalance = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? ((netBalance / totalIncome) * 100).toFixed(1) : 0;

    document.getElementById('net-balance').textContent = `${netBalance.toFixed(2)} €`;
    document.getElementById('total-income').textContent = `${totalIncome.toFixed(2)} €`;
    document.getElementById('total-expenses').textContent = `${totalExpenses.toFixed(2)} €`;
    document.getElementById('savings-rate').textContent = `${savingsRate}%`;

    // Mise à jour des couleurs selon le solde
    const netBalanceElement = document.getElementById('net-balance');
    if (netBalance > 0) {
        netBalanceElement.style.color = 'var(--success)';
    } else if (netBalance < 0) {
        netBalanceElement.style.color = 'var(--danger)';
    } else {
        netBalanceElement.style.color = 'var(--dark)';
    }
}

// ===== GRAPHIQUE CIRCULAIRE (DÉPENSES) =====
function loadExpensePieChart() {
    const { startDate, endDate } = getPeriodDates();
    const transactions = getTransactionsInPeriod(startDate, endDate);
    const expenseTransactions = transactions.filter(t => t.type === 'expense');

    // Regrouper par catégorie
    const categoryData = {};
    expenseTransactions.forEach(transaction => {
        if (!categoryData[transaction.categoryId]) {
            categoryData[transaction.categoryId] = 0;
        }
        categoryData[transaction.categoryId] += parseFloat(transaction.amount);
    });

    // Préparer les données pour le graphique
    const labels = [];
    const data = [];
    const backgroundColors = [];

    categories.expense.forEach(category => {
        if (categoryData[category.id]) {
            labels.push(category.name);
            data.push(categoryData[category.id]);
            backgroundColors.push(getCategoryColor(category.id));
        }
    });

    // Détruire le graphique précédent s'il existe
    if (expenseChart) {
        expenseChart.destroy();
    }

    const ctx = document.getElementById('expense-pie-chart').getContext('2d');
    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} € (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// ===== GRAPHIQUE LINÉAIRE (ÉVOLUTION MENSUELLE) =====
function loadMonthlyLineChart() {
    const { startDate, endDate } = getPeriodDates();
    const transactions = getTransactionsInPeriod(startDate, endDate);

    // Regrouper par mois
    const monthlyData = {};
    transactions.forEach(transaction => {
        const date = new Date(transaction.date);
        const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;

        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {
                income: 0,
                expense: 0,
                monthName: date.toLocaleString('fr-FR', { month: 'long', year: 'numeric' })
            };
        }

        if (transaction.type === 'income') {
            monthlyData[monthKey].income += parseFloat(transaction.amount);
        } else {
            monthlyData[monthKey].expense += parseFloat(transaction.amount);
        }
    });

    // Préparer les données pour le graphique
    const labels = [];
    const incomeData = [];
    const expenseData = [];

    Object.keys(monthlyData).sort().forEach(key => {
        labels.push(monthlyData[key].monthName);
        incomeData.push(monthlyData[key].income);
        expenseData.push(monthlyData[key].expense);
    });

    // Détruire le graphique précédent s'il existe
    if (monthlyChart) {
        monthlyChart.destroy();
    }

    const ctx = document.getElementById('monthly-line-chart').getContext('2d');
    monthlyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Revenus',
                    data: incomeData,
                    borderColor: 'var(--success)',
                    backgroundColor: 'rgba(46, 125, 50, 0.1)',
                    tension: 0.1,
                    fill: true
                },
                {
                    label: 'Dépenses',
                    data: expenseData,
                    borderColor: 'var(--danger)',
                    backgroundColor: 'rgba(211, 47, 47, 0.1)',
                    tension: 0.1,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw} €`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value + ' €';
                        }
                    }
                }
            }
        }
    });
}

// ===== DÉTAILS PAR CATÉGORIE =====
function loadCategoryDetails() {
    const { startDate, endDate } = getPeriodDates();
    const transactions = getTransactionsInPeriod(startDate, endDate);

    // Calculer les totaux par catégorie
    const expenseData = calculateCategoryTotals(transactions, 'expense');
    const incomeData = calculateCategoryTotals(transactions, 'income');

    // Afficher les dépenses
    displayCategoryTable('expense-categories', expenseData, 'expense');

    // Afficher les revenus
    displayCategoryTable('income-categories', incomeData, 'income');
}

function calculateCategoryTotals(transactions, type) {
    const categoryData = {};
    const filteredTransactions = transactions.filter(t => t.type === type);

    filteredTransactions.forEach(transaction => {
        if (!categoryData[transaction.categoryId]) {
            categoryData[transaction.categoryId] = 0;
        }
        categoryData[transaction.categoryId] += parseFloat(transaction.amount);
    });

    // Convertir en tableau et trier
    const result = [];
    let total = 0;

    categories[type].forEach(category => {
        if (categoryData[category.id]) {
            result.push({
                id: category.id,
                name: category.name,
                amount: categoryData[category.id],
                icon: category.icon
            });
            total += categoryData[category.id];
        }
    });

    // Calculer les pourcentages
    result.forEach(item => {
        item.percentage = total > 0 ? ((item.amount / total) * 100).toFixed(1) : 0;
    });

    // Trier par montant décroissant
    result.sort((a, b) => b.amount - a.amount);

    return { items: result, total: total };
}

function displayCategoryTable(elementId, data, type) {
    const container = document.getElementById(elementId);
    container.innerHTML = '';

    if (data.items.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-inbox"></i>
                <p>Aucune donnée disponible pour cette période</p>
            </div>
        `;
        return;
    }

    data.items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'table-row';
        row.innerHTML = `
            <div>
                <i class="fas ${item.icon} category-icon ${type}"></i>
                <span>${item.name}</span>
            </div>
            <div>${item.amount.toFixed(2)} €</div>
            <div>${item.percentage}%</div>
            <div>
                <span class="trend-indicator ${getTrendIndicator(item.amount, data.total)}">
                    <i class="fas ${getTrendIcon(item.amount, data.total)}"></i>
                </span>
            </div>
        `;
        container.appendChild(row);
    });
}

// ===== CONSEILS IA =====
function generateAIAdvice() {
    const { startDate, endDate } = getPeriodDates();
    const transactions = getTransactionsInPeriod(startDate, endDate);
    const adviceContainer = document.getElementById('ai-advice-content');

    // Simuler un chargement
    adviceContainer.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Analyse en cours...</p>
        </div>
    `;

    // Calculer les données nécessaires
    const { totalIncome, totalExpenses, netBalance } = calculateFinancialSummary(transactions);
    const expenseData = calculateCategoryTotals(transactions, 'expense');
    const incomeData = calculateCategoryTotals(transactions, 'income');

    // Générer des conseils
    setTimeout(() => {
        const advice = generateAdvice(totalIncome, totalExpenses, netBalance, expenseData, incomeData);
        adviceContainer.innerHTML = advice;
    }, 1000);
}

function calculateFinancialSummary(transactions) {
    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(transaction => {
        if (transaction.type === 'income') {
            totalIncome += parseFloat(transaction.amount);
        } else {
            totalExpenses += parseFloat(transaction.amount);
        }
    });

    return {
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses
    };
}

function generateAdvice(totalIncome, totalExpenses, netBalance, expenseData, incomeData) {
    const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;
    const advice = [];

    // Conseil 1: Solde net
    if (netBalance > 0) {
        advice.push(`
            <div class="advice-card success">
                <div class="advice-icon">
                    <i class="fas fa-thumbs-up"></i>
                </div>
                <div class="advice-content">
                    <h4>Bon travail !</h4>
                    <p>Votre solde net est positif (${netBalance.toFixed(2)} €). Continuez comme ça !</p>
                    <p>Votre taux d'épargne est de ${savingsRate.toFixed(1)}%, ce qui est excellent.</p>
                </div>
            </div>
        `);
    } else if (netBalance < 0) {
        advice.push(`
            <div class="advice-card warning">
                <div class="advice-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="advice-content">
                    <h4>Attention à vos dépenses</h4>
                    <p>Votre solde net est négatif (${netBalance.toFixed(2)} €). Vous dépensez plus que vous ne gagnez.</p>
                    <p>Votre taux d'épargne est de ${savingsRate.toFixed(1)}%. Essayez de réduire vos dépenses dans les catégories suivantes :</p>
                    <ul>
                        ${expenseData.items.slice(0, 3).map(item => `
                            <li>${item.name}: ${item.amount.toFixed(2)} € (${item.percentage}% de vos dépenses)</li>
                        `).join('')}
                    </ul>
                </div>
            </div>
        `);
    } else {
        advice.push(`
            <div class="advice-card info">
                <div class="advice-icon">
                    <i class="fas fa-info-circle"></i>
                </div>
                <div class="advice-content">
                    <h4>Équilibre parfait</h4>
                    <p>Vos revenus et dépenses sont équilibrés. C'est bien, mais essayez d'épargner un peu plus.</p>
                </div>
            </div>
        `);
    }

    // Conseil 2: Catégories de dépenses
    if (expenseData.items.length > 0) {
        const topExpense = expenseData.items[0];
        if (topExpense.percentage > 30) {
            advice.push(`
                <div class="advice-card">
                    <div class="advice-icon">
                        <i class="fas fa-chart-pie"></i>
                    </div>
                    <div class="advice-content">
                        <h4>Catégorie dominante</h4>
                        <p>Vos dépenses en <strong>${topExpense.name}</strong> représentent ${topExpense.percentage}% de vos dépenses totales.</p>
                        <p>C'est une part importante. Voici quelques conseils pour réduire ces dépenses :</p>
                        ${getCategorySpecificAdvice(topExpense.id)}
                    </div>
                </div>
            `);
        }
    }

    // Conseil 3: Revenus
    if (incomeData.items.length === 1 && incomeData.items[0].percentage > 90) {
        advice.push(`
            <div class="advice-card warning">
                <div class="advice-icon">
                    <i class="fas fa-exclamation-circle"></i>
                </div>
                <div class="advice-content">
                    <h4>Dépendance à une seule source de revenus</h4>
                    <p>${incomeData.items[0].name} représente ${incomeData.items[0].percentage}% de vos revenus totaux.</p>
                    <p>Il est risqué de dépendre d'une seule source de revenus. Voici quelques idées pour diversifier :</p>
                    <ul>
                        <li>Investissements (livrets, bourse, immobilier)</li>
                        <li>Freelance ou travail indépendant</li>
                        <li>Création d'un revenu passif (blog, formation en ligne)</li>
                    </ul>
                </div>
            </div>
        `);
    }

    // Conseil 4: Épargne
    if (savingsRate < 10) {
        advice.push(`
            <div class="advice-card">
                <div class="advice-icon">
                    <i class="fas fa-piggy-bank"></i>
                </div>
                <div class="advice-content">
                    <h4>Améliorez votre épargne</h4>
                    <p>Votre taux d'épargne est de ${savingsRate.toFixed(1)}%. Les experts recommandent d'épargner au moins 10-20% de vos revenus.</p>
                    <p>Voici quelques astuces :</p>
                    <ul>
                        <li>Automatisez votre épargne (virement automatique le jour de paie)</li>
                        <li>Utilisez la règle 50/30/20 (50% besoins, 30% loisirs, 20% épargne)</li>
                        <li>Évitez les dépenses impulsives</li>
                    </ul>
                </div>
            </div>
        `);
    }

    if (advice.length === 0) {
        return `
            <div class="no-advice">
                <i class="fas fa-lightbulb"></i>
                <p>Aucun conseil spécifique pour cette période. Continuez votre bonne gestion !</p>
            </div>
        `;
    }

    return advice.join('');
}

function getCategorySpecificAdvice(categoryId) {
    const advice = {
        food: `
            <ul>
                <li>Planifiez vos repas pour la semaine</li>
                <li>Achetez en gros pour les produits non périssables</li>
                <li>Évitez les restaurants et les livraisons trop fréquentes</li>
                <li>Utilisez des applications de cashback pour vos courses</li>
            </ul>
        `,
        transport: `
            <ul>
                <li>Privilégiez les transports en commun</li>
                <li>Covoiturez avec des collègues ou amis</li>
                <li>Marchez ou utilisez un vélo pour les petits trajets</li>
                <li>Comparez les prix des carburants avec des apps comme Gasoil Now</li>
            </ul>
        `,
        housing: `
            <ul>
                <li>Négociez votre loyer ou votre prêt immobilier</li>
                <li>Réduisez votre consommation d'énergie (éteignez les appareils en veille)</li>
                <li>Envisagez de partager votre logement si possible</li>
                <li>Comparez les fournisseurs d'énergie et d'internet</li>
            </ul>
        `,
        entertainment: `
            <ul>
                <li>Profitez des activités gratuites (parcs, musées gratuits, etc.)</li>
                <li>Annulez les abonnements que vous n'utilisez pas</li>
                <li>Organisez des soirées jeux à la maison plutôt qu'au restaurant</li>
                <li>Utilisez des cartes de fidélité pour les cinémas et spectacles</li>
            </ul>
        `,
        shopping: `
            <ul>
                <li>Attendez les soldes pour les achats importants</li>
                <li>Faites une liste avant d'aller faire du shopping</li>
                <li>Évitez les achats impulsifs (attendez 24h avant d'acheter)</li>
                <li>Comparez les prix en ligne avant d'acheter</li>
            </ul>
        `,
        default: `
            <ul>
                <li>Passez en revue vos dépenses dans cette catégorie</li>
                <li>Identifiez les dépenses inutiles ou excessives</li>
                <li>Fixez-vous un budget mensuel pour cette catégorie</li>
            </ul>
        `
    };

    return advice[categoryId] || advice.default;
}

// ===== ONGLETS CATÉGORIES =====
function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Désactiver tous les onglets
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

            // Activer l'onglet sélectionné
            btn.classList.add('active');
            document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
        });
    });
}

// ===== FONCTIONS UTILITAIRES =====
function getPeriodDates() {
    const periodSelect = document.getElementById('period-select');
    const startDateInput = document.getElementById('start-date');
    const endDateInput = document.getElementById('end-date');

    return {
        startDate: startDateInput.value,
        endDate: endDateInput.value
    };
}

function getTransactionsInPeriod(startDate, endDate) {
    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    let allTransactions = [];

    accounts.forEach(account => {
        account.transactions?.forEach(transaction => {
            const transactionDate = new Date(transaction.date);
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (transactionDate >= start && transactionDate <= end) {
                allTransactions.push({
                    ...transaction,
                    accountId: account.id,
                    accountName: account.name
                });
            }
        });
    });

    return allTransactions;
}

function getCategoryColor(categoryId) {
    const colors = {
        food: '#4CAF50',
        transport: '#2196F3',
        housing: '#FF9800',
        entertainment: '#9C27B0',
        shopping: '#E91E63',
        health: '#F44336',
        bills: '#607D8B',
        salary: '#8BC34A',
        gift: '#FFC107',
        investment: '#00BCD4',
        other: '#9E9E9E'
    };

    return colors[categoryId] || '#9E9E9E';
}

function getTrendIndicator(amount, total) {
    if (total === 0) return 'neutral';
    const percentage = (amount / total) * 100;

    if (percentage > 30) return 'high';
    if (percentage > 15) return 'medium';
    return 'low';
}

function getTrendIcon(amount, total) {
    const indicator = getTrendIndicator(amount, total);

    if (indicator === 'high') return 'fa-arrow-up';
    if (indicator === 'medium') return 'fa-arrow-right';
    return 'fa-arrow-down';
}

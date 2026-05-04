// =============================================
// AI-ENGINE.JS - VOTRE COACH FINANCIER PERSONNEL
// =============================================

class FinancialAI {
    constructor() {
        this.userData = {
            accounts: [],
            transactions: [],
            settings: {},
            recurringTransactions: []
        };
        this.aiState = {
            lastAnalysis: null,
            financialHealthScore: 100,
            riskLevel: 'low',
            savingsOpportunities: [],
            debtWarnings: [],
            spendingPatterns: {},
            monthlyTrends: {},
            cashFlowForecast: []
        };
        this.learningData = {
            userPreferences: {},
            pastAdvice: [],
            ignoredAdvice: []
        };
        this.init();
    }

    // ===== INITIALISATION =====
    init() {
        this.loadData();
        this.setupEventListeners();
        this.startPeriodicAnalysis();
    }

    loadData() {
        try {
            this.userData.accounts = JSON.parse(localStorage.getItem('accounts')) || [];
            this.userData.transactions = JSON.parse(localStorage.getItem('transactions')) || [];
            this.userData.settings = JSON.parse(localStorage.getItem('userSettings')) || {};
            this.userData.recurringTransactions = JSON.parse(localStorage.getItem('recurringTransactions')) || [];

            // Charger l'état de l'IA si existant
            const savedState = localStorage.getItem('aiState');
            if (savedState) {
                this.aiState = JSON.parse(savedState);
            }

            this.updateFinancialHealthScore();
        } catch (error) {
            console.error("Erreur de chargement des données:", error);
            this.showAIMessage("Erreur de chargement des données financières. Veuillez vérifier vos données.", "error");
        }
    }

    saveAIState() {
        localStorage.setItem('aiState', JSON.stringify(this.aiState));
    }

    setupEventListeners() {
        // Écouter les changements de données
        window.addEventListener('storage', (e) => {
            if (e.key === 'accounts' || e.key === 'transactions' || e.key === 'recurringTransactions') {
                this.loadData();
                this.analyzeInRealTime();
            }
        });

        // Écouter les nouvelles transactions
        document.addEventListener('transactionAdded', () => {
            this.loadData();
            this.analyzeInRealTime();
        });

        // Écouter les changements de compte
        document.addEventListener('accountUpdated', () => {
            this.loadData();
            this.updateFinancialHealthScore();
        });
    }

    // ===== ANALYSE EN TEMPS RÉEL =====
    analyzeInRealTime() {
        const now = new Date();
        const lastAnalysis = this.aiState.lastAnalysis ? new Date(this.aiState.lastAnalysis) : null;

        // Analyser si nouvelle transaction ou si dernière analyse > 1h
        if (!lastAnalysis || (now - lastAnalysis) > 3600000) {
            this.performFullAnalysis();
        } else {
            this.performQuickCheck();
        }
    }

    performQuickCheck() {
        const lastTransaction = this.getLastTransaction();
        if (!lastTransaction) return;

        // Vérifier si la transaction est inhabituelle
        this.checkUnusualSpending(lastTransaction);

        // Vérifier si on approche d'un découvert
        this.checkLowBalance();

        // Vérifier si une dépense récurrente est manquée
        this.checkMissedRecurringPayments();
    }

    performFullAnalysis() {
        this.updateFinancialHealthScore();
        this.analyzeSpendingPatterns();
        this.analyzeCashFlow();
        this.detectSavingsOpportunities();
        this.detectDebtRisks();
        this.generateCashFlowForecast();
        this.generatePersonalizedAdvice();

        this.aiState.lastAnalysis = new Date().toISOString();
        this.saveAIState();
    }

    startPeriodicAnalysis() {
        // Analyse complète toutes les 24h
        setInterval(() => {
            this.performFullAnalysis();
        }, 86400000);

        // Vérification rapide toutes les heures
        setInterval(() => {
            this.performQuickCheck();
        }, 3600000);
    }

    // ===== ANALYSE FINANCIÈRE =====
    updateFinancialHealthScore() {
        let score = 100;
        const today = new Date();

        // 1. Vérifier les découverts
        const accountsWithOverdraft = this.userData.accounts.filter(acc =>
            acc.balance < 0 && (!acc.overdraftLimit || Math.abs(acc.balance) > acc.overdraftLimit)
        );

        if (accountsWithOverdraft.length > 0) {
            score -= 30;
            this.aiState.riskLevel = 'high';
        } else {
            const accountsNearOverdraft = this.userData.accounts.filter(acc =>
                acc.balance < 100 && (!acc.overdraftLimit || acc.balance < acc.overdraftLimit * 0.2)
            );

            if (accountsNearOverdraft.length > 0) {
                score -= 15;
                this.aiState.riskLevel = 'medium';
            } else {
                this.aiState.riskLevel = 'low';
            }
        }

        // 2. Vérifier le taux d'épargne
        const monthlyIncome = this.calculateMonthlyIncome();
        const monthlyExpenses = this.calculateMonthlyExpenses();
        const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0;

        if (savingsRate < 5) {
            score -= 20;
        } else if (savingsRate < 15) {
            score -= 10;
        }

        // 3. Vérifier les dépenses imprévues
        const unexpectedExpenses = this.userData.transactions.filter(t =>
            t.type === 'expense' &&
            !t.recurring &&
            !this.isExpectedExpense(t.categoryId)
        ).reduce((sum, t) => sum + t.amount, 0);

        if (unexpectedExpenses > 200) {
            score -= 10;
        }

        // 4. Vérifier la diversification des revenus
        const incomeSources = this.userData.transactions.filter(t => t.type === 'income');
        const uniqueIncomeSources = [...new Set(incomeSources.map(t => t.categoryId))];

        if (uniqueIncomeSources.length < 2 && monthlyIncome > 1500) {
            score -= 15;
        }

        // 5. Vérifier les dettes à taux élevé
        const highInterestDebts = this.userData.accounts.filter(acc =>
            acc.type === 'credit' && acc.interestRate > 10
        ).reduce((sum, acc) => sum + acc.balance, 0);

        if (highInterestDebts > 0) {
            score -= 25;
            this.aiState.riskLevel = 'high';
        }

        // Limiter le score entre 0 et 100
        this.aiState.financialHealthScore = Math.max(0, Math.min(100, score));

        // Mettre à jour l'UI
        this.updateFinancialHealthUI();
    }

    calculateMonthlyIncome() {
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return this.userData.transactions
            .filter(t => t.type === 'income' && new Date(t.date) >= firstDayOfMonth)
            .reduce((sum, t) => sum + t.amount, 0);
    }

    calculateMonthlyExpenses() {
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return this.userData.transactions
            .filter(t => t.type === 'expense' && new Date(t.date) >= firstDayOfMonth)
            .reduce((sum, t) => sum + t.amount, 0);
    }

    isExpectedExpense(categoryId) {
        const expectedCategories = [
            'rent', 'mortgage', 'utilities', 'groceries', 'transport',
            'insurance', 'loan', 'subscription', 'education'
        ];
        return expectedCategories.includes(categoryId);
    }

    // ===== DÉTECTION DE PATRONS =====
    analyzeSpendingPatterns() {
        const now = new Date();
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

        const transactions = this.userData.transactions.filter(t =>
            new Date(t.date) >= threeMonthsAgo && t.type === 'expense'
        );

        // Regrouper par catégorie
        const spendingByCategory = {};
        transactions.forEach(t => {
            if (!spendingByCategory[t.categoryId]) {
                spendingByCategory[t.categoryId] = {
                    total: 0,
                    count: 0,
                    avgAmount: 0,
                    transactions: []
                };
            }
            spendingByCategory[t.categoryId].total += t.amount;
            spendingByCategory[t.categoryId].count++;
            spendingByCategory[t.categoryId].transactions.push(t);
        });

        // Calculer les moyennes
        Object.keys(spendingByCategory).forEach(category => {
            spendingByCategory[category].avgAmount =
                spendingByCategory[category].total / spendingByCategory[category].count;
        });

        // Détecter les augmentations significatives
        const monthlyPatterns = {};
        for (let i = 0; i < 3; i++) {
            const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

            const monthTransactions = transactions.filter(t =>
                new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd
            );

            const monthSpending = {};
            monthTransactions.forEach(t => {
                if (!monthSpending[t.categoryId]) {
                    monthSpending[t.categoryId] = 0;
                }
                monthSpending[t.categoryId] += t.amount;
            });

            monthlyPatterns[`month-${i}`] = monthSpending;
        }

        // Comparer les mois
        const currentMonth = monthlyPatterns['month-0'];
        const previousMonth = monthlyPatterns['month-1'];

        const spendingChanges = {};
        Object.keys(currentMonth).forEach(category => {
            const current = currentMonth[category];
            const previous = previousMonth[category] || 0;
            const change = previous > 0 ? ((current - previous) / previous) * 100 : 100;

            if (Math.abs(change) > 30) { // Changement de plus de 30%
                spendingChanges[category] = {
                    current,
                    previous,
                    change,
                    direction: change > 0 ? 'increase' : 'decrease'
                };
            }
        });

        this.aiState.spendingPatterns = {
            byCategory: spendingByCategory,
            monthlyPatterns,
            significantChanges: spendingChanges
        };
    }

    // ===== PRÉVISION DE TRÉSORERIE =====
    generateCashFlowForecast() {
        const now = new Date();
        const forecast = [];
        const accounts = this.userData.accounts;
        const recurringTransactions = this.userData.recurringTransactions;

        // Prévoir pour les 3 prochains mois
        for (let i = 0; i < 3; i++) {
            const month = new Date(now.getFullYear(), now.getMonth() + i, 1);
            const monthKey = `${month.getFullYear()}-${month.getMonth() + 1}`;

            // Calculer les revenus prévus
            let expectedIncome = this.calculateExpectedIncome(month);

            // Calculer les dépenses prévues
            let expectedExpenses = this.calculateExpectedExpenses(month);

            // Calculer les dépenses récurrentes
            const monthRecurring = recurringTransactions.filter(rt => {
                const nextDate = this.calculateNextRecurringDate(rt, month);
                return nextDate && nextDate.getMonth() === month.getMonth();
            });

            const recurringExpenses = monthRecurring
                .filter(rt => rt.type === 'expense')
                .reduce((sum, rt) => sum + rt.amount, 0);

            const recurringIncome = monthRecurring
                .filter(rt => rt.type === 'income')
                .reduce((sum, rt) => sum + rt.amount, 0);

            expectedIncome += recurringIncome;
            expectedExpenses += recurringExpenses;

            // Calculer le solde prévu
            const currentBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
            const previousMonth = i === 0 ? 0 : forecast[i-1].balance;
            const balance = previousMonth + expectedIncome - expectedExpenses;

            // Détecter les risques
            let risk = 'none';
            if (balance < 0) {
                risk = 'overdraft';
            } else if (balance < 100) {
                risk = 'low_balance';
            }

            forecast.push({
                month: month.toLocaleString('default', { month: 'long', year: 'numeric' }),
                monthKey,
                expectedIncome,
                expectedExpenses,
                recurringIncome,
                recurringExpenses,
                balance,
                risk,
                riskDetails: this.generateRiskDetails(balance, expectedIncome, expectedExpenses)
            });
        }

        this.aiState.cashFlowForecast = forecast;
        this.updateCashFlowForecastUI();
    }

    calculateExpectedIncome(month) {
        // Moyenne des revenus des 3 derniers mois
        const now = new Date();
        let totalIncome = 0;
        let count = 0;

        for (let i = 1; i <= 3; i++) {
            const pastMonth = new Date(month.getFullYear(), month.getMonth() - i, 1);
            const monthIncome = this.userData.transactions
                .filter(t =>
                    t.type === 'income' &&
                    new Date(t.date).getMonth() === pastMonth.getMonth() &&
                    new Date(t.date).getFullYear() === pastMonth.getFullYear()
                )
                .reduce((sum, t) => sum + t.amount, 0);

            if (monthIncome > 0) {
                totalIncome += monthIncome;
                count++;
            }
        }

        return count > 0 ? totalIncome / count : 0;
    }

    calculateExpectedExpenses(month) {
        // Moyenne des dépenses des 3 derniers mois (hors dépenses exceptionnelles)
        const now = new Date();
        let totalExpenses = 0;
        let count = 0;

        for (let i = 1; i <= 3; i++) {
            const pastMonth = new Date(month.getFullYear(), month.getMonth() - i, 1);
            const monthExpenses = this.userData.transactions
                .filter(t =>
                    t.type === 'expense' &&
                    new Date(t.date).getMonth() === pastMonth.getMonth() &&
                    new Date(t.date).getFullYear() === pastMonth.getFullYear() &&
                    this.isExpectedExpense(t.categoryId)
                )
                .reduce((sum, t) => sum + t.amount, 0);

            if (monthExpenses > 0) {
                totalExpenses += monthExpenses;
                count++;
            }
        }

        return count > 0 ? totalExpenses / count : 0;
    }

    calculateNextRecurringDate(recurringTransaction, referenceMonth) {
        const now = new Date();
        const startDate = new Date(recurringTransaction.startDate);

        if (startDate > referenceMonth) return null;

        let nextDate = new Date(startDate);

        while (nextDate <= referenceMonth) {
            switch (recurringTransaction.frequency) {
                case 'daily':
                    nextDate.setDate(nextDate.getDate() + 1);
                    break;
                case 'weekly':
                    nextDate.setDate(nextDate.getDate() + 7);
                    break;
                case 'biweekly':
                    nextDate.setDate(nextDate.getDate() + 14);
                    break;
                case 'monthly':
                    nextDate.setMonth(nextDate.getMonth() + 1);
                    break;
                case 'yearly':
                    nextDate.setFullYear(nextDate.getFullYear() + 1);
                    break;
            }

            if (recurringTransaction.endDate && nextDate > new Date(recurringTransaction.endDate)) {
                return null;
            }
        }

        return nextDate;
    }

    generateRiskDetails(balance, income, expenses) {
        if (balance >= 0) return null;

        const deficit = Math.abs(balance);
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const dailyDeficit = deficit / daysInMonth;

        return {
            deficitAmount: deficit,
            daysToCover: Math.ceil(deficit / (income / daysInMonth)),
            dailySavingsNeeded: dailyDeficit,
            suggestions: this.generateDeficitSolutions(deficit, income, expenses)
        };
    }

    // ===== DÉTECTION D'OPPORTUNITÉS =====
    detectSavingsOpportunities() {
        const opportunities = [];
        const spendingPatterns = this.aiState.spendingPatterns.byCategory || {};
        const monthlyIncome = this.calculateMonthlyIncome();
        const monthlyExpenses = this.calculateMonthlyExpenses();

        // 1. Dépenses récurrentes élevées
        Object.keys(spendingPatterns).forEach(category => {
            const categoryData = spendingPatterns[category];
            if (categoryData.total > monthlyIncome * 0.1 && categoryData.count > 2) {
                opportunities.push({
                    type: 'high_recurring_expense',
                    category,
                    amount: categoryData.total,
                    avgAmount: categoryData.avgAmount,
                    count: categoryData.count,
                    potentialSavings: categoryData.total * 0.15, // 15% d'économie potentielle
                    advice: this.generateSavingsAdvice(category, categoryData.total)
                });
            }
        });

        // 2. Abonnements inutilisés
        const subscriptions = this.userData.transactions.filter(t =>
            t.categoryId === 'subscription' &&
            t.recurring &&
            t.amount > 5
        );

        subscriptions.forEach(sub => {
            const lastTransaction = this.userData.transactions
                .filter(t => t.categoryId === sub.categoryId && t.description === sub.description)
                .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

            if (lastTransaction && (new Date() - new Date(lastTransaction.date)) > 60 * 24 * 60 * 60 * 1000) {
                opportunities.push({
                    type: 'unused_subscription',
                    description: sub.description,
                    amount: sub.amount,
                    lastUsed: lastTransaction.date,
                    potentialSavings: sub.amount * 3, // 3 mois d'économie
                    advice: `Vous n'avez pas utilisé ${sub.description} depuis plus de 2 mois. Envisagez de résilier cet abonnement.`
                });
            }
        });

        // 3. Faible taux d'épargne
        const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0;
        if (savingsRate < 10 && monthlyIncome > 1000) {
            opportunities.push({
                type: 'low_savings_rate',
                currentRate: savingsRate,
                targetRate: 15,
                potentialSavings: monthlyIncome * 0.05,
                advice: this.generateSavingsRateAdvice(savingsRate, monthlyIncome)
            });
        }

        // 4. Dépenses impulsives
        const impulseCategories = ['shopping', 'entertainment', 'eating_out'];
        let impulseSpending = 0;

        impulseCategories.forEach(category => {
            if (spendingPatterns[category]) {
                impulseSpending += spendingPatterns[category].total;
            }
        });

        if (impulseSpending > monthlyIncome * 0.1) {
            opportunities.push({
                type: 'impulse_spending',
                amount: impulseSpending,
                percentage: (impulseSpending / monthlyIncome) * 100,
                potentialSavings: impulseSpending * 0.3, // 30% d'économie potentielle
                advice: this.generateImpulseSpendingAdvice(impulseSpending, monthlyIncome)
            });
        }

        this.aiState.savingsOpportunities = opportunities;
        this.updateSavingsOpportunitiesUI();
    }

    // ===== DÉTECTION DE RISQUES =====
    detectDebtRisks() {
        const risks = [];
        const accounts = this.userData.accounts;
        const monthlyIncome = this.calculateMonthlyIncome();

        // 1. Découverts non autorisés
        accounts.forEach(acc => {
            if (acc.balance < 0 && (!acc.overdraftLimit || Math.abs(acc.balance) > acc.overdraftLimit)) {
                risks.push({
                    type: 'unauthorized_overdraft',
                    accountId: acc.id,
                    accountName: acc.name,
                    amount: Math.abs(acc.balance),
                    limit: acc.overdraftLimit || 0,
                    advice: this.generateOverdraftAdvice(acc, monthlyIncome)
                });
            }
        });

        // 2. Dettes à taux d'intérêt élevé
        const highInterestDebts = accounts.filter(acc =>
            acc.type === 'credit' && acc.interestRate > 10
        );

        highInterestDebts.forEach(debt => {
            const monthlyPayment = debt.balance * (debt.interestRate / 100 / 12);
            if (monthlyPayment > monthlyIncome * 0.1) {
                risks.push({
                    type: 'high_interest_debt',
                    accountId: debt.id,
                    accountName: debt.name,
                    balance: debt.balance,
                    interestRate: debt.interestRate,
                    monthlyPayment,
                    advice: this.generateHighInterestDebtAdvice(debt, monthlyIncome)
                });
            }
        });

        // 3. Ratio dette/revenu élevé
        const totalDebt = accounts
            .filter(acc => acc.type === 'credit')
            .reduce((sum, acc) => sum + acc.balance, 0);

        const debtToIncomeRatio = monthlyIncome > 0 ? (totalDebt / (monthlyIncome * 12)) * 100 : 0;

        if (debtToIncomeRatio > 30) {
            risks.push({
                type: 'high_debt_to_income',
                ratio: debtToIncomeRatio,
                totalDebt,
                annualIncome: monthlyIncome * 12,
                advice: this.generateDebtToIncomeAdvice(debtToIncomeRatio, totalDebt, monthlyIncome)
            });
        }

        // 4. Paiements manqués
        const missedPayments = this.userData.transactions.filter(t =>
            t.type === 'expense' &&
            t.recurring &&
            new Date(t.date) < new Date() &&
            new Date(t.date) > new Date(new Date().setDate(new Date().getDate() - 30))
        );

        if (missedPayments.length > 0) {
            risks.push({
                type: 'missed_payments',
                count: missedPayments.length,
                totalAmount: missedPayments.reduce((sum, t) => sum + t.amount, 0),
                transactions: missedPayments,
                advice: this.generateMissedPaymentsAdvice(missedPayments)
            });
        }

        this.aiState.debtWarnings = risks;
        this.updateDebtWarningsUI();
    }

    // ===== GÉNÉRATION DE CONSEILS =====
    generatePersonalizedAdvice() {
        const adviceList = [];
        const today = new Date();
        const monthlyIncome = this.calculateMonthlyIncome();
        const monthlyExpenses = this.calculateMonthlyExpenses();
        const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0;

        // 1. Conseils basés sur le score de santé financière
        if (this.aiState.financialHealthScore < 50) {
            adviceList.push({
                id: 'urgent_financial_help',
                title: "🚨 Situation financière critique",
                message: `Votre score de santé financière est très bas (${this.aiState.financialHealthScore}/100). Il est urgent d'agir pour éviter des problèmes majeurs.`,
                priority: 'high',
                actions: [
                    "Contactez votre banque pour discuter des options de découvert",
                    "Priorisez le paiement des dettes à taux d'intérêt élevé",
                    "Réduisez immédiatement les dépenses non essentielles",
                    "Envisagez de consulter un conseiller financier"
                ],
                category: 'urgent'
            });
        } else if (this.aiState.financialHealthScore < 70) {
            adviceList.push({
                id: 'improve_financial_health',
                title: "⚠️ Améliorez votre santé financière",
                message: `Votre score de santé financière est moyen (${this.aiState.financialHealthScore}/100). Voici comment l'améliorer :`,
                priority: 'medium',
                actions: [
                    "Augmentez votre taux d'épargne (actuellement ${savingsRate.toFixed(1)}%)",
                    "Identifiez et réduisez les dépenses inutiles",
                    "Créez un fonds d'urgence si ce n'est pas déjà fait",
                    "Envisagez de consolider vos dettes si vous en avez plusieurs"
                ],
                category: 'improvement'
            });
        }

        // 2. Conseils basés sur les opportunités d'épargne
        if (this.aiState.savingsOpportunities.length > 0) {
            this.aiState.savingsOpportunities.forEach(opp => {
                adviceList.push({
                    id: `savings_${opp.type}`,
                    title: this.getSavingsOpportunityTitle(opp),
                    message: opp.advice,
                    priority: opp.potentialSavings > 100 ? 'high' : 'medium',
                    amount: opp.potentialSavings,
                    category: 'savings'
                });
            });
        }

        // 3. Conseils basés sur les risques de dette
        if (this.aiState.debtWarnings.length > 0) {
            this.aiState.debtWarnings.forEach(risk => {
                adviceList.push({
                    id: `debt_${risk.type}`,
                    title: this.getDebtRiskTitle(risk),
                    message: risk.advice,
                    priority: 'high',
                    amount: risk.amount || risk.balance || risk.totalAmount,
                    category: 'debt'
                });
            });
        }

        // 4. Conseils basés sur les prévisions de trésorerie
        const currentForecast = this.aiState.cashFlowForecast[0];
        if (currentForecast && currentForecast.risk !== 'none') {
            adviceList.push({
                id: 'cash_flow_risk',
                title: "💰 Risque de trésorerie ce mois-ci",
                message: `D'après nos prévisions, vous pourriez finir le mois avec un solde négatif de ${Math.abs(currentForecast.balance).toFixed(2)}€. Voici comment l'éviter :`,
                priority: 'high',
                actions: currentForecast.riskDetails.suggestions,
                category: 'cash_flow'
            });
        }

        // 5. Conseils saisonniers
        const month = today.getMonth();
        if (month === 11 || month === 0) { // Décembre ou Janvier
            adviceList.push({
                id: 'seasonal_holidays',
                title: "🎄 Conseils pour les fêtes",
                message: "Les mois de décembre et janvier sont souvent coûteux. Voici quelques conseils :",
                priority: 'medium',
                actions: [
                    "Établissez un budget spécifique pour les cadeaux et les repas de fête",
                    "Évitez les achats impulsifs - faites une liste et tenez-vous y",
                    "Profitez des soldes de janvier pour les achats nécessaires",
                    "Planifiez vos dépenses pour éviter un choc financier en janvier"
                ],
                category: 'seasonal'
            });
        }

        // 6. Conseils basés sur les changements de dépenses
        if (this.aiState.spendingPatterns.significantChanges) {
            Object.keys(this.aiState.spendingPatterns.significantChanges).forEach(category => {
                const change = this.aiState.spendingPatterns.significantChanges[category];
                if (change.direction === 'increase' && change.change > 50) {
                    adviceList.push({
                        id: `spending_increase_${category}`,
                        title: `📈 Augmentation des dépenses en ${this.getCategoryName(category)}`,
                        message: `Vos dépenses en ${this.getCategoryName(category)} ont augmenté de ${change.change.toFixed(1)}% ce mois-ci. Voici quelques pistes :`,
                        priority: change.change > 100 ? 'high' : 'medium',
                        actions: this.generateSpendingIncreaseAdvice(category, change),
                        category: 'spending'
                    });
                }
            });
        }

        // 7. Conseils d'épargne réguliers
        if (savingsRate < 15 && monthlyIncome > 1500) {
            adviceList.push({
                id: 'increase_savings',
                title: "💸 Augmentez votre épargne",
                message: `Vous épargnez actuellement ${savingsRate.toFixed(1)}% de vos revenus. Voici comment augmenter ce taux :`,
                priority: 'medium',
                actions: [
                    "Automatisez votre épargne en configurant un virement automatique le jour de votre paie",
                    "Fixez-vous un objectif d'épargne mensuel (15-20% est idéal)",
                    "Utilisez des comptes d'épargne à taux d'intérêt élevé",
                    "Épargnez vos bonus ou revenus exceptionnels"
                ],
                category: 'savings'
            });
        }

        // 8. Conseils pour les comptes multiples
        if (this.userData.accounts.length > 1) {
            const mainAccount = this.userData.accounts.find(acc => acc.isMain);
            const otherAccounts = this.userData.accounts.filter(acc => !acc.isMain);

            if (otherAccounts.length > 0) {
                const totalOtherBalances = otherAccounts.reduce((sum, acc) => sum + acc.balance, 0);
                if (totalOtherBalances > 1000) {
                    adviceList.push({
                        id: 'optimize_accounts',
                        title: "🏦 Optimisez vos comptes bancaires",
                        message: `Vous avez ${totalOtherBalances.toFixed(2)}€ répartis sur des comptes secondaires. Voici comment optimiser :`,
                        priority: 'low',
                        actions: [
                            "Consolidez vos comptes si possible pour réduire les frais bancaires",
                            "Utilisez les comptes secondaires pour des objectifs spécifiques (épargne, projets)",
                            "Vérifiez que vous n'avez pas de comptes inutilisés avec des frais",
                            "Automatisez les transferts entre comptes pour optimiser les intérêts"
                        ],
                        category: 'accounts'
                    });
                }
            }
        }

        // Trier les conseils par priorité
        adviceList.sort((a, b) => {
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        });

        this.aiState.personalizedAdvice = adviceList;
        this.updateAdviceUI();
    }

    // ===== GÉNÉRATEURS DE CONSEILS SPÉCIFIQUES =====
    generateSavingsAdvice(category, amount) {
        const categoryName = this.getCategoryName(category);
        const monthlyIncome = this.calculateMonthlyIncome();

        switch(category) {
            case 'groceries':
                return `Vos dépenses en courses (${amount.toFixed(2)}€) représentent ${(amount/monthlyIncome*100).toFixed(1)}% de vos revenus.
                Voici comment économiser :
                - Planifiez vos repas pour la semaine et faites une liste de courses
                - Achetez en vrac pour les produits non périssables
                - Profitez des promotions et des marques distributeur
                - Évitez de faire les courses le ventre vide
                - Utilisez des applications de cashback comme Shopmium ou iGraal`;

            case 'transport':
                return `Vos dépenses de transport (${amount.toFixed(2)}€) sont élevées. Voici des alternatives :
                - Envisagez le covoiturage ou les transports en commun
                - Si vous avez une voiture, vérifiez si le télétravail est possible quelques jours par semaine
                - Comparez les prix des carburants avec des apps comme Gasoil Now
                - Entretenez régulièrement votre véhicule pour éviter les réparations coûteuses
                - Si possible, marchez ou utilisez un vélo pour les petits trajets`;

            case 'subscription':
                return `Vos abonnements représentent une part importante de vos dépenses (${amount.toFixed(2)}€).
                Voici comment optimiser :
                - Faites l'inventaire de tous vos abonnements et résiliez ceux que vous n'utilisez pas
                - Partagez les abonnements familiaux (Netflix, Spotify, etc.)
                - Profitez des essais gratuits pour les services que vous voulez tester
                - Négociez avec vos fournisseurs (internet, mobile) pour obtenir de meilleurs tarifs
                - Utilisez des services comme Rocket Money pour suivre vos abonnements`;

            case 'eating_out':
                return `Vous dépensez ${amount.toFixed(2)}€ en restaurants et livraisons. Voici comment réduire :
                - Limitez les sorties au restaurant à 1-2 fois par semaine
                - Préparez vos repas à la maison et emportez votre déjeuner au travail
                - Utilisez des apps comme Too Good To Go pour des repas à prix réduits
                - Profitez des happy hours pour les boissons
                - Évitez les livraisons qui ajoutent des frais de service élevés`;

            default:
                return `Vos dépenses en ${categoryName} sont élevées (${amount.toFixed(2)}€).
                Voici quelques conseils généraux :
                - Fixez-vous un budget mensuel pour cette catégorie
                - Suivez vos dépenses en temps réel avec l'application
                - Identifiez les déclencheurs de vos dépenses (stress, ennui, etc.)
                - Attendez 24h avant tout achat non essentiel
                - Comparez les prix avant d'acheter`;
        }
    }

    generateSavingsRateAdvice(currentRate, monthlyIncome) {
        if (currentRate < 5) {
            return `Votre taux d'épargne est très faible (${currentRate.toFixed(1)}%).
            Voici comment l'augmenter rapidement :
            - Commencez par épargner ne serait-ce que 5% de vos revenus (${(monthlyIncome * 0.05).toFixed(2)}€/mois)
            - Automatisez votre épargne avec un virement automatique le jour de votre paie
            - Réduisez une dépense non essentielle (abonnements, sorties) pour libérer de l'argent
            - Ouvrez un compte d'épargne à taux d'intérêt élevé
            - Fixez-vous un objectif d'épargne motivant (ex: vacances, fonds d'urgence)`;
        } else if (currentRate < 10) {
            return `Votre taux d'épargne est de ${currentRate.toFixed(1)}%, ce qui est correct mais peut être amélioré.
            Voici comment atteindre 15% :
            - Augmentez progressivement votre épargne de 1% chaque mois
            - Utilisez la règle 50/30/20 : 50% besoins, 30% envies, 20% épargne
            - Épargnez vos augmentations de salaire ou bonus
            - Trouvez une source de revenus supplémentaire
            - Investissez une partie de votre épargne pour la faire fructifier`;
        } else {
            return `Votre taux d'épargne est de ${currentRate.toFixed(1)}%, ce qui est bien !
            Voici comment optimiser davantage :
            - Diversifiez vos placements (livret A, assurance-vie, ETF)
            - Fixez-vous des objectifs d'épargne spécifiques (retraite, immobilier)
            - Automatisez vos investissements avec des plans d'épargne
            - Profitez des avantages fiscaux (PEA, PER)
            - Réévaluez régulièrement votre stratégie d'épargne`;
        }
    }

    generateImpulseSpendingAdvice(amount, monthlyIncome) {
        const percentage = (amount / monthlyIncome) * 100;

        return `Vos dépenses impulsives représentent ${percentage.toFixed(1)}% de vos revenus.
        Voici comment les contrôler :
        - Établissez une liste de courses et tenez-vous y
        - Attendez 24h avant tout achat non essentiel
        - Évitez les sites de shopping et les newsletters promotionnelles
        - Utilisez des enveloppes budgétaires pour les catégories à risque
        - Identifiez vos déclencheurs émotionnels (stress, ennui, fatigue)
        - Fixez-vous un budget mensuel pour les dépenses discrétionnaires
        - Utilisez des apps comme Spendee ou YNAB pour suivre vos dépenses en temps réel`;
    }

    generateOverdraftAdvice(account, monthlyIncome) {
        const overdraftAmount = Math.abs(account.balance);
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const dailyIncome = monthlyIncome / daysInMonth;
        const daysToCover = Math.ceil(overdraftAmount / dailyIncome);

        return `Votre compte "${account.name}" est à découvert de ${overdraftAmount.toFixed(2)}€.
        Voici comment sortir de cette situation :
        - Contactez immédiatement votre banque pour discuter des options (autorisation de découvert temporaire)
        - Priorisez les dépenses essentielles (loyer, factures, nourriture)
        - Reportez les dépenses non essentielles jusqu'à ce que votre solde soit positif
        - Vendez des objets inutilisés pour générer des liquidités rapidement
        - Envisagez un prêt personnel à taux réduit si nécessaire (mais comparez les offres)
        - À court terme, vous aurez besoin d'environ ${daysToCover} jours de revenus pour couvrir ce découvert
        - Une fois sorti du découvert, constituez un fonds d'urgence pour éviter de futures situations similaires`;
    }

    generateHighInterestDebtAdvice(debt, monthlyIncome) {
        const monthlyPayment = debt.balance * (debt.interestRate / 100 / 12);
        const yearsToRepay = debt.balance / (monthlyPayment * 12);

        return `Votre dette "${debt.name}" a un taux d'intérêt élevé (${debt.interestRate}%).
        Voici comment la gérer :
        - Priorisez le remboursement de cette dette avant les autres dettes à taux plus faible
        - Si possible, consolidez cette dette avec un prêt à taux plus bas
        - Contactez votre créancier pour négocier un taux réduit
        - Augmentez vos paiements mensuels pour réduire la durée du prêt
        - Actuellement, avec un paiement mensuel de ${monthlyPayment.toFixed(2)}€, il vous faudrait ${yearsToRepay.toFixed(1)} ans pour rembourser
        - Évitez d'utiliser cette carte de crédit jusqu'à ce que la dette soit remboursée
        - Envisagez des revenus supplémentaires pour accélérer le remboursement`;
    }

    generateDebtToIncomeAdvice(ratio, totalDebt, monthlyIncome) {
        return `Votre ratio dette/revenu est de ${ratio.toFixed(1)}%, ce qui est élevé.
        Voici comment l'améliorer :
        - Établissez un plan de remboursement agressif pour vos dettes
        - Commencez par les dettes à taux d'intérêt élevé (méthode avalanche)
        - Ou commencez par les petites dettes pour des victoires rapides (méthode boule de neige)
        - Évitez de contracter de nouvelles dettes
        - Augmentez vos revenus avec un travail supplémentaire ou des compétences valorisables
        - Réduisez vos dépenses pour libérer plus d'argent pour le remboursement
        - Considérez la consolidation de dettes si vous avez plusieurs prêts
        - Avec un revenu mensuel de ${monthlyIncome.toFixed(2)}€ et une dette totale de ${totalDebt.toFixed(2)}€,
          visez un ratio inférieur à 30% pour une meilleure santé financière`;
    }

    generateMissedPaymentsAdvice(missedPayments) {
        const totalAmount = missedPayments.reduce((sum, t) => sum + t.amount, 0);

        return `Vous avez manqué ${missedPayments.length} paiements récurrents pour un total de ${totalAmount.toFixed(2)}€.
        Voici comment éviter cela à l'avenir :
        - Configurez des rappels automatiques pour vos paiements récurrents
        - Activez les prélèvements automatiques quand c'est possible
        - Consolidez vos paiements sur une seule date si possible
        - Vérifiez que vous avez suffisamment de fonds avant la date de prélèvement
        - Contactez vos créanciers pour expliquer la situation et demander un report si nécessaire
        - Priorisez les paiements essentiels (loyer, factures, dettes)
        - Les paiements manqués peuvent affecter votre score de crédit et entraîner des frais`;
    }

    generateDeficitSolutions(deficit, income, expenses) {
        const solutions = [];
        const dailyDeficit = deficit / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

        // 1. Réduire les dépenses
        solutions.push(`Réduisez vos dépenses discrétionnaires de ${(dailyDeficit * 10).toFixed(2)}€/jour.
        Voici des catégories où vous pourriez économiser :
        - Abonnements inutilisés
        - Sorties au restaurant
        - Achats impulsifs
        - Transport (covoiturage, transports en commun)`);

        // 2. Augmenter les revenus
        solutions.push(`Augmentez vos revenus de ${(dailyDeficit * 10).toFixed(2)}€/jour.
        Voici quelques idées :
        - Vendez des objets inutilisés
        - Faites des heures supplémentaires
        - Trouvez un travail temporaire ou freelance
        - Louez une chambre ou un espace de stockage
        - Monétisez un hobby ou une compétence`);

        // 3. Utiliser l'épargne
        const totalSavings = this.userData.accounts
            .filter(acc => acc.type === 'savings')
            .reduce((sum, acc) => sum + acc.balance, 0);

        if (totalSavings > 0) {
            solutions.push(`Utilisez une partie de votre épargne (${totalSavings.toFixed(2)}€ disponibles).
            Il est préférable d'utiliser votre épargne plutôt que de payer des frais de découvert.`);
        }

        // 4. Reporter des dépenses
        solutions.push(`Reportez les dépenses non essentielles au mois prochain.
        Voici ce que vous pourriez reporter :
        - Achats de vêtements ou électronique
        - Vacances ou loisirs coûteux
        - Rénovations non urgentes
        - Cadeaux (privilégiez des alternatives moins chères)`);

        // 5. Emprunter temporairement
        solutions.push(`Empruntez temporairement si nécessaire.
        Voici les options par ordre de préférence :
        1. Demandez un prêt à un proche (avec accord écrit)
        2. Utilisez une carte de crédit à taux 0% (si disponible)
        3. Contractez un prêt personnel à taux réduit
        4. Utilisez votre découvert autorisé (en dernier recours)`);

        // 6. Combinaison
        solutions.push(`Combinez plusieurs solutions pour couvrir le déficit.
        Par exemple :
        - Réduisez vos dépenses de ${(dailyDeficit * 5).toFixed(2)}€/jour
        - Augmentez vos revenus de ${(dailyDeficit * 3).toFixed(2)}€/jour
        - Utilisez ${(deficit * 0.2).toFixed(2)}€ de votre épargne`);

        return solutions;
    }

    generateSpendingIncreaseAdvice(category, change) {
        const categoryName = this.getCategoryName(category);
        const actions = [];

        switch(category) {
            case 'groceries':
                actions.push(
                    "Vérifiez si cette augmentation est due à l'inflation ou à un changement d'habitudes",
                    "Planifiez vos repas pour la semaine et faites une liste de courses",
                    "Achetez en vrac pour les produits non périssables",
                    "Profitez des promotions et des marques distributeur",
                    "Évitez le gaspillage alimentaire en utilisant les restes"
                );
                break;

            case 'utilities':
                actions.push(
                    "Vérifiez si cette augmentation est saisonnière (chauffage, climatisation)",
                    "Comparez les fournisseurs d'énergie pour trouver de meilleures offres",
                    "Isolez mieux votre logement pour réduire les coûts de chauffage/climatisation",
                    "Installez des thermostats intelligents pour optimiser la consommation",
                    "Éteignez les appareils en veille et utilisez des multiprises"
                );
                break;

            case 'transport':
                actions.push(
                    "Vérifiez si cette augmentation est due à une hausse des prix du carburant",
                    "Envisagez le covoiturage ou les transports en commun",
                    "Faites du télétravail si possible",
                    "Entretenez régulièrement votre véhicule pour éviter les réparations coûteuses",
                    "Comparez les prix des carburants avec des apps comme Gasoil Now"
                );
                break;

            case 'health':
                actions.push(
                    "Vérifiez si cette augmentation est due à des dépenses médicales exceptionnelles",
                    "Utilisez votre mutuelle pour réduire les coûts",
                    "Privilégiez les génériques aux médicaments de marque",
                    "Adoptez un mode de vie plus sain pour réduire les risques de maladie",
                    "Comparez les prix des médicaments entre différentes pharmacies"
                );
                break;

            default:
                actions.push(
                    `Analysez pourquoi vos dépenses en ${categoryName} ont augmenté`,
                    "Fixez-vous un budget mensuel pour cette catégorie",
                    "Identifiez les déclencheurs de ces dépenses supplémentaires",
                    "Attendez 24h avant tout achat non essentiel",
                    "Comparez les prix avant d'acheter"
                );
        }

        actions.push(
            `Cette augmentation de ${change.change.toFixed(1)}% représente ${change.current.toFixed(2)}€ ce mois-ci.
            Si elle est temporaire, pas de problème. Si elle est permanente, ajustez votre budget en conséquence.`
        );

        return actions;
    }

    // ===== GÉNÉRATION DE TITRES =====
    getSavingsOpportunityTitle(opportunity) {
        switch(opportunity.type) {
            case 'high_recurring_expense':
                return `💰 Économisez ${opportunity.potentialSavings.toFixed(2)}€ sur ${this.getCategoryName(opportunity.category)}`;
            case 'unused_subscription':
                return `📱 Résiliez ${opportunity.description} pour économiser ${opportunity.potentialSavings.toFixed(2)}€`;
            case 'low_savings_rate':
                return `🐷 Augmentez votre épargne de ${opportunity.potentialSavings.toFixed(2)}€/mois`;
            case 'impulse_spending':
                return `🛍️ Réduisez vos achats impulsifs de ${opportunity.potentialSavings.toFixed(2)}€`;
            default:
                return "💡 Opportunité d'épargne détectée";
        }
    }

    getDebtRiskTitle(risk) {
        switch(risk.type) {
            case 'unauthorized_overdraft':
                return `🚨 Découvert non autorisé de ${risk.amount.toFixed(2)}€ sur ${risk.accountName}`;
            case 'high_interest_debt':
                return `⚠️ Dette à taux élevé (${risk.interestRate}%) sur ${risk.accountName}`;
            case 'high_debt_to_income':
                return `📉 Ratio dette/revenu trop élevé (${risk.ratio.toFixed(1)}%)`;
            case 'missed_payments':
                return `💳 ${risk.count} paiements manqués (${risk.totalAmount.toFixed(2)}€)`;
            default:
                return "⚠️ Risque financier détecté";
        }
    }

    // ===== INTERACTION AVEC L'UTILISATEUR =====
    showAIMessage(message, type = "info", options = {}) {
        const aiMessagesContainer = document.getElementById('ai-messages');
        if (!aiMessagesContainer) return;

        const messageElement = document.createElement('div');
        messageElement.className = `ai-message ${type}`;

        const icon = {
            info: 'ℹ️',
            warning: '⚠️',
            error: '🚨',
            success: '✅',
            tip: '💡'
        }[type] || 'ℹ️';

        messageElement.innerHTML = `
            <div class="ai-message-header">
                <span class="ai-message-icon">${icon}</span>
                <span class="ai-message-type">${type.toUpperCase()}</span>
                <button class="ai-message-close">&times;</button>
            </div>
            <div class="ai-message-content">${message}</div>
            ${options.actions ? `
            <div class="ai-message-actions">
                ${options.actions.map(action => `
                    <button class="ai-action-btn" data-action="${action}">${action}</button>
                `).join('')}
            </div>
            ` : ''}
        `;

        aiMessagesContainer.appendChild(messageElement);
        aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;

        // Ajouter les événements
        messageElement.querySelector('.ai-message-close').addEventListener('click', () => {
            messageElement.classList.add('fade-out');
            setTimeout(() => {
                messageElement.remove();
            }, 300);
        });

        if (options.actions) {
            messageElement.querySelectorAll('.ai-action-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.handleAIAction(btn.dataset.action);
                    messageElement.classList.add('fade-out');
                    setTimeout(() => {
                        messageElement.remove();
                    }, 300);
                });
            });
        }
    }

    handleAIAction(action) {
        // Implémenter les actions spécifiques
        console.log("Action déclenchée:", action);

        // Exemples d'actions
        if (action.includes("Contactez votre banque")) {
            this.showAIMessage("Pour contacter votre banque, utilisez les coordonnées sur votre relevé bancaire ou leur site web. Expliquez calmement votre situation et demandez quelles options sont disponibles.", "info");
        } else if (action.includes("Priorisez le paiement")) {
            this.showAIMessage("Voici comment prioriser vos dettes :<br>" +
                "1. Dettes à taux d'intérêt élevé (cartes de crédit, crédits revolving)<br>" +
                "2. Dettes avec pénalités de retard (loyer, factures)<br>" +
                "3. Dettes avec garanties (prêt immobilier, prêt auto)<br>" +
                "4. Autres dettes", "info");
        } else if (action.includes("Réduisez immédiatement")) {
            this.showAIMessage("Voici une liste de dépenses non essentielles que vous pourriez réduire :<br>" +
                "- Abonnements inutilisés<br>" +
                "- Sorties au restaurant<br>" +
                "- Achats impulsifs<br>" +
                "- Loisirs coûteux<br>" +
                "- Transport (privilégiez les alternatives moins chères)", "info");
        } else if (action.includes("consulter un conseiller financier")) {
            this.showAIMessage("Pour trouver un conseiller financier :<br>" +
                "- Demandez des recommandations à votre entourage<br>" +
                "- Consultez les annuaires professionnels (CNCGP, ANACOFI)<br>" +
                "- Vérifiez les avis en ligne<br>" +
                "- Privilégiez les conseillers indépendants plutôt que ceux liés à des banques", "info");
        }
    }

    // ===== MISE À JOUR DE L'UI =====
    updateFinancialHealthUI() {
        const healthScoreElement = document.getElementById('financial-health-score');
        const healthDescriptionElement = document.getElementById('financial-health-description');
        const healthIconElement = document.getElementById('financial-health-icon');

        if (!healthScoreElement || !healthDescriptionElement || !healthIconElement) return;

        healthScoreElement.textContent = `${this.aiState.financialHealthScore}/100`;

        // Mettre à jour la jauge
        const healthGauge = document.querySelector('.financial-health-gauge');
        if (healthGauge) {
            healthGauge.style.setProperty('--health-percentage', `${this.aiState.financialHealthScore}%`);
        }

        // Mettre à jour la description et l'icône
        if (this.aiState.financialHealthScore >= 80) {
            healthDescriptionElement.textContent = "Excellente santé financière";
            healthIconElement.innerHTML = "😊";
        } else if (this.aiState.financialHealthScore >= 60) {
            healthDescriptionElement.textContent = "Bonne santé financière";
            healthIconElement.innerHTML = "🙂";
        } else if (this.aiState.financialHealthScore >= 40) {
            healthDescriptionElement.textContent = "Santé financière moyenne";
            healthIconElement.innerHTML = "😐";
        } else if (this.aiState.financialHealthScore >= 20) {
            healthDescriptionElement.textContent = "Santé financière préoccupante";
            healthIconElement.innerHTML = "😕";
        } else {
            healthDescriptionElement.textContent = "Situation financière critique";
            healthIconElement.innerHTML = "😨";
        }

        // Mettre à jour le niveau de risque
        const riskElement = document.getElementById('financial-risk-level');
        if (riskElement) {
            riskElement.textContent = this.aiState.riskLevel === 'high' ? "Élevé" :
                                     this.aiState.riskLevel === 'medium' ? "Moyen" : "Faible";
            riskElement.className = `risk-level ${this.aiState.riskLevel}`;
        }
    }

    updateCashFlowForecastUI() {
        const forecastContainer = document.getElementById('cash-flow-forecast');
        if (!forecastContainer) return;

        forecastContainer.innerHTML = `
            <div class="forecast-header">
                <h3>Prévision de Trésorerie</h3>
                <div class="forecast-legend">
                    <div class="legend-item">
                        <div class="legend-color income"></div>
                        <span>Revenus</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color expenses"></div>
                        <span>Dépenses</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color balance"></div>
                        <span>Solde</span>
                    </div>
                </div>
            </div>
            <div class="forecast-chart">
                ${this.aiState.cashFlowForecast.map(month => `
                    <div class="forecast-month">
                        <div class="month-label">${month.month}</div>
                        <div class="month-bars">
                            <div class="bar income" style="height: ${Math.min(100, month.expectedIncome / 100)}%"></div>
                            <div class="bar expenses" style="height: ${Math.min(100, month.expectedExpenses / 100)}%"></div>
                            <div class="bar balance ${month.balance < 0 ? 'negative' : ''}"
                                 style="height: ${Math.min(100, Math.abs(month.balance) / 100)}%">
                                <div class="bar-value">${month.balance > 0 ? '+' : ''}${month.balance.toFixed(2)}€</div>
                            </div>
                        </div>
                        ${month.risk !== 'none' ? `
                        <div class="forecast-risk ${month.risk}">
                            <i class="fas fa-exclamation-triangle"></i>
                            ${month.risk === 'overdraft' ? 'Risque de découvert' :
                              month.risk === 'low_balance' ? 'Solde faible' : ''}
                        </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    updateSavingsOpportunitiesUI() {
        const opportunitiesContainer = document.getElementById('savings-opportunities');
        if (!opportunitiesContainer) return;

        if (this.aiState.savingsOpportunities.length === 0) {
            opportunitiesContainer.innerHTML = `
                <div class="no-opportunities">
                    <i class="fas fa-check-circle"></i>
                    <p>Aucune opportunité d'épargne significative détectée.</p>
                    <p>Continuez comme ça !</p>
                </div>
            `;
            return;
        }

        opportunitiesContainer.innerHTML = `
            <div class="opportunities-header">
                <h3>Opportunités d'Épargne</h3>
                <div class="opportunities-summary">
                    <span class="total-savings">
                        <i class="fas fa-coins"></i>
                        ${this.aiState.savingsOpportunities.reduce((sum, opp) => sum + opp.potentialSavings, 0).toFixed(2)}€
                        <span class="savings-label">d'économies potentielles</span>
                    </span>
                </div>
            </div>
            <div class="opportunities-list">
                ${this.aiState.savingsOpportunities.map(opp => `
                    <div class="opportunity-card ${opp.priority}">
                        <div class="opportunity-header">
                            <h4>${this.getSavingsOpportunityTitle(opp)}</h4>
                            <span class="opportunity-amount">${opp.potentialSavings.toFixed(2)}€</span>
                        </div>
                        <div class="opportunity-body">
                            <p>${opp.advice}</p>
                            ${opp.actions ? `
                            <div class="opportunity-actions">
                                ${opp.actions.map(action => `
                                    <button class="opportunity-action" data-action="${action}">
                                        ${action}
                                    </button>
                                `).join('')}
                            </div>
                            ` : ''}
                        </div>
                        <div class="opportunity-footer">
                            <span class="opportunity-type">${this.getOpportunityTypeLabel(opp.type)}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Ajouter les événements aux boutons d'action
        opportunitiesContainer.querySelectorAll('.opportunity-action').forEach(btn => {
            btn.addEventListener('click', () => {
                this.handleAIAction(btn.dataset.action);
            });
        });
    }

    updateDebtWarningsUI() {
        const warningsContainer = document.getElementById('debt-warnings');
        if (!warningsContainer) return;

        if (this.aiState.debtWarnings.length === 0) {
            warningsContainer.innerHTML = `
                <div class="no-warnings">
                    <i class="fas fa-check-circle"></i>
                    <p>Aucun risque de dette détecté.</p>
                    <p>Votre situation est saine !</p>
                </div>
            `;
            return;
        }

        warningsContainer.innerHTML = `
            <div class="warnings-header">
                <h3>Alertes de Dette</h3>
                <div class="warnings-summary">
                    <span class="total-debt">
                        <i class="fas fa-exclamation-triangle"></i>
                        ${this.aiState.debtWarnings.reduce((sum, warning) =>
                            sum + (warning.amount || warning.balance || warning.totalAmount || 0), 0).toFixed(2)}€
                        <span class="debt-label">de dettes/risk à gérer</span>
                    </span>
                </div>
            </div>
            <div class="warnings-list">
                ${this.aiState.debtWarnings.map(warning => `
                    <div class="warning-card ${warning.type}">
                        <div class="warning-header">
                            <h4>${this.getDebtRiskTitle(warning)}</h4>
                            <span class="warning-amount">
                                ${(warning.amount || warning.balance || warning.totalAmount || 0).toFixed(2)}€
                            </span>
                        </div>
                        <div class="warning-body">
                            <p>${warning.advice}</p>
                            ${warning.actions ? `
                            <div class="warning-actions">
                                ${warning.actions.map(action => `
                                    <button class="warning-action" data-action="${action}">
                                        ${action}
                                    </button>
                                `).join('')}
                            </div>
                            ` : ''}
                        </div>
                        <div class="warning-footer">
                            <span class="warning-type">${this.getWarningTypeLabel(warning.type)}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Ajouter les événements aux boutons d'action
        warningsContainer.querySelectorAll('.warning-action').forEach(btn => {
            btn.addEventListener('click', () => {
                this.handleAIAction(btn.dataset.action);
            });
        });
    }

    updateAdviceUI() {
        const adviceContainer = document.getElementById('ai-advice-container');
        if (!adviceContainer) return;

        if (!this.aiState.personalizedAdvice || this.aiState.personalizedAdvice.length === 0) {
            adviceContainer.innerHTML = `
                <div class="no-advice">
                    <i class="fas fa-lightbulb"></i>
                    <p>Aucun conseil personnalisé pour le moment.</p>
                    <p>Ajoutez plus de transactions pour obtenir des recommandations.</p>
                </div>
            `;
            return;
        }

        adviceContainer.innerHTML = `
            <div class="advice-header">
                <h2>Conseils Personnalisés</h2>
                <div class="advice-filters">
                    <button class="filter-btn active" data-filter="all">Tous</button>
                    <button class="filter-btn" data-filter="urgent">Urgents</button>
                    <button class="filter-btn" data-filter="savings">Épargne</button>
                    <button class="filter-btn" data-filter="debt">Dettes</button>
                    <button class="filter-btn" data-filter="improvement">Amélioration</button>
                </div>
            </div>
            <div class="advice-list">
                ${this.aiState.personalizedAdvice.map(advice => `
                    <div class="advice-card ${advice.priority} ${advice.category}">
                        <div class="advice-header">
                            <div class="advice-icon">${this.getAdviceIcon(advice.priority)}</div>
                            <h3>${advice.title}</h3>
                            <div class="advice-priority ${advice.priority}">${advice.priority}</div>
                        </div>
                        <div class="advice-body">
                            <p>${advice.message}</p>
                            ${advice.amount ? `
                            <div class="advice-amount">
                                <i class="fas fa-coins"></i>
                                <span>${advice.amount.toFixed(2)}€ concernés</span>
                            </div>
                            ` : ''}
                            ${advice.actions ? `
                            <div class="advice-actions">
                                ${advice.actions.map(action => `
                                    <button class="advice-action" data-action="${action}">
                                        ${action}
                                    </button>
                                `).join('')}
                            </div>
                            ` : ''}
                        </div>
                        <div class="advice-footer">
                            <span class="advice-category">${this.getAdviceCategoryLabel(advice.category)}</span>
                            <button class="ignore-advice" data-advice-id="${advice.id}">
                                <i class="fas fa-eye-slash"></i> Ignorer
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Ajouter les événements
        adviceContainer.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                adviceContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const filter = btn.dataset.filter;
                adviceContainer.querySelectorAll('.advice-card').forEach(card => {
                    if (filter === 'all' || card.classList.contains(filter)) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
        });

        adviceContainer.querySelectorAll('.advice-action').forEach(btn => {
            btn.addEventListener('click', () => {
                this.handleAIAction(btn.dataset.action);
            });
        });

        adviceContainer.querySelectorAll('.ignore-advice').forEach(btn => {
            btn.addEventListener('click', () => {
                const adviceId = btn.dataset.adviceId;
                this.ignoreAdvice(adviceId);
                btn.closest('.advice-card').remove();
            });
        });
    }

    // ===== FONCTIONS UTILITAIRES =====
    getLastTransaction() {
        if (this.userData.transactions.length === 0) return null;
        return [...this.userData.transactions].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    }

    checkUnusualSpending(transaction) {
        const spendingPatterns = this.aiState.spendingPatterns.byCategory || {};
        const categoryData = spendingPatterns[transaction.categoryId];

        if (!categoryData) return; // Nouvelle catégorie

        // Vérifier si la transaction est significativement plus élevée que la moyenne
        if (transaction.amount > categoryData.avgAmount * 2) {
            this.showAIMessage(
                `⚠️ Dépense inhabituelle détectée : ${transaction.amount.toFixed(2)}€ en ${this.getCategoryName(transaction.categoryId)}.
                Cela représente ${((transaction.amount / categoryData.avgAmount - 1) * 100).toFixed(1)}% de plus que votre moyenne.
                Est-ce une dépense exceptionnelle ou un changement d'habitude ?`,
                "warning",
                {
                    actions: [
                        "C'est une dépense exceptionnelle",
                        "C'est un changement d'habitude",
                        "Voir plus de détails"
                    ]
                }
            );
        }
    }

    checkLowBalance() {
        const accounts = this.userData.accounts;
        const lowBalanceAccounts = accounts.filter(acc =>
            acc.balance < 100 && (!acc.overdraftLimit || acc.balance < acc.overdraftLimit * 0.3)
        );

        if (lowBalanceAccounts.length > 0) {
            const accountList = lowBalanceAccounts.map(acc =>
                `${acc.name}: ${acc.balance.toFixed(2)}€`
            ).join(", ");

            this.showAIMessage(
                `⚠️ Solde faible sur ${lowBalanceAccounts.length > 1 ? 'vos comptes' : 'votre compte'} : ${accountList}.
                Voici quelques actions pour éviter les découverts :`,
                "warning",
                {
                    actions: [
                        "Transférer des fonds depuis un autre compte",
                        "Réduire les dépenses non essentielles",
                        "Reporter des dépenses non urgentes",
                        "Voir les opportunités d'épargne"
                    ]
                }
            );
        }
    }

    checkMissedRecurringPayments() {
        const today = new Date();
        const recurringTransactions = this.userData.recurringTransactions;

        const missedPayments = recurringTransactions.filter(rt => {
            const nextDate = this.calculateNextRecurringDate(rt, today);
            if (!nextDate) return false;

            // Vérifier si la date est passée de plus de 3 jours
            const daysMissed = (today - nextDate) / (1000 * 60 * 60 * 24);
            return daysMissed > 3 && daysMissed < 30; // Pas trop vieux
        });

        if (missedPayments.length > 0) {
            const paymentList = missedPayments.map(p =>
                `${this.getCategoryName(p.categoryId)} (${p.amount.toFixed(2)}€)`
            ).join(", ");

            this.showAIMessage(
                `⚠️ Paiements récurrents manqués détectés : ${paymentList}.
                Voici ce que vous pouvez faire :`,
                "warning",
                {
                    actions: [
                        "Payer immédiatement",
                        "Reporter le paiement",
                        "Annuler l'abonnement",
                        "Voir les détails"
                    ]
                }
            );
        }
    }

    getCategoryName(categoryId) {
        const categories = {
            expense: {
                food: "Alimentation",
                groceries: "Courses",
                transport: "Transport",
                housing: "Logement",
                utilities: "Factures",
                entertainment: "Loisirs",
                shopping: "Shopping",
                health: "Santé",
                education: "Éducation",
                subscription: "Abonnements",
                eating_out: "Restaurants",
                travel: "Voyages",
                gifts: "Cadeaux",
                other: "Autre"
            },
            income: {
                salary: "Salaire",
                bonus: "Prime",
                freelance: "Freelance",
                investment: "Investissement",
                gift: "Cadeau",
                refund: "Remboursement",
                other: "Autre"
            }
        };

        if (categories.expense[categoryId]) return categories.expense[categoryId];
        if (categories.income[categoryId]) return categories.income[categoryId];
        return categoryId;
    }
    getOpportunityTypeLabel(type) {
        const labels = {
            high_recurring_expense: "Dépense récurrente élevée",
            unused_subscription: "Abonnement inutilisé",
            low_savings_rate: "Faible taux d'épargne",
            impulse_spending: "Dépenses impulsives",
            high_utility_bill: "Facture d'énergie excessive",
            bank_fees: "Frais bancaires élevés",
            insurance_overpayment: "Assurance surpayée",
            tax_optimization: "Optimisation fiscale possible",
            investment_opportunity: "Opportunité d'investissement"
        };
        return labels[type] || type.replace(/_/g, ' ').toLowerCase();
    }

    // =============================================
    // ANALYSE DES OPPORTUNITÉS D'ÉPARGNE
    // =============================================
    detectSavingsOpportunities() {
        const opportunities = [];
        const now = new Date();
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

        // 1. Dépenses récurrentes élevées
        this.userData.recurringTransactions
            .filter(rt => rt.type === 'expense')
            .forEach(rt => {
                const monthlyCost = rt.amount * (rt.frequency === 'monthly' ? 1 :
                                               rt.frequency === 'weekly' ? 4.33 : 0.23);
                if (monthlyCost > 50) { // Seuil arbitraire
                    opportunities.push({
                        type: 'high_recurring_expense',
                        category: rt.categoryId,
                        description: rt.description,
                        amount: rt.amount,
                        frequency: rt.frequency,
                        potentialSavings: monthlyCost * 0.2, // 20% d'économie potentielle
                        actions: [
                            `Négocier avec le fournisseur (${rt.description})`,
                            "Trouver une alternative moins chère",
                            "Partager l'abonnement avec des proches",
                            "Résilier si non essentiel"
                        ]
                    });
                }
            });

        // 2. Abonnements inutilisés
        const subscriptionCategories = ['subscription', 'streaming', 'membership'];
        const recentTransactions = this.userData.transactions.filter(t =>
            t.type === 'expense' &&
            subscriptionCategories.includes(t.categoryId) &&
            new Date(t.date) > threeMonthsAgo
        );

        this.userData.recurringTransactions
            .filter(rt => subscriptionCategories.includes(rt.categoryId))
            .forEach(rt => {
                const usageCount = recentTransactions.filter(t =>
                    t.description === rt.description ||
                    t.categoryId === rt.categoryId
                ).length;

                if (usageCount < 2) { // Utilisé moins de 2 fois en 3 mois
                    opportunities.push({
                        type: 'unused_subscription',
                        description: rt.description,
                        amount: rt.amount,
                        frequency: rt.frequency,
                        potentialSavings: rt.amount * (rt.frequency === 'monthly' ? 12 :
                                                     rt.frequency === 'weekly' ? 52 : 4),
                        actions: [
                            "Résilier immédiatement",
                            "Trouver une alternative moins chère",
                            "Partager avec des amis/famille",
                            "Vérifier les offres promotionnelles"
                        ]
                    });
                }
            });

        // 3. Dépenses impulsives
        const impulseCategories = ['shopping', 'entertainment', 'eating_out'];
        const impulseTransactions = this.userData.transactions.filter(t =>
            t.type === 'expense' &&
            impulseCategories.includes(t.categoryId) &&
            t.amount > 30 && // Seuil arbitraire
            new Date(t.date) > threeMonthsAgo
        );

        if (impulseTransactions.length > 5) { // Plus de 5 dépenses impulsives en 3 mois
            const totalImpulse = impulseTransactions.reduce((sum, t) => sum + t.amount, 0);
            opportunities.push({
                type: 'impulse_spending',
                category: 'multiple',
                amount: totalImpulse,
                count: impulseTransactions.length,
                potentialSavings: totalImpulse * 0.3, // 30% d'économie potentielle
                actions: [
                    "Établir une règle des 24h avant tout achat",
                    "Créer un budget mensuel pour les loisirs",
                    "Trouver des alternatives gratuites",
                    "Utiliser une liste de courses"
                ]
            });
        }

        this.aiState.savingsOpportunities = opportunities;
        this.updateSavingsOpportunitiesUI();
    }

    // =============================================
    // DÉTECTION DE DETTES ET RISQUES
    // =============================================
    detectDebtRisks() {
        const warnings = [];
        const accounts = this.userData.accounts;
        const today = new Date();
        const monthlyIncome = this.calculateMonthlyIncome();

        // 1. Découverts non autorisés
        const overdraftAccounts = accounts.filter(acc =>
            acc.balance < 0 &&
            (!acc.overdraftLimit || Math.abs(acc.balance) > acc.overdraftLimit)
        );

        // [Le reste de la fonction detectDebtRisks() reste inchangé...]


        overdraftAccounts.forEach(acc => {
            warnings.push({
                type: 'unauthorized_overdraft',
                accountId: acc.id,
                accountName: acc.name,
                balance: acc.balance,
                overdraftLimit: acc.overdraftLimit || 0,
                amount: Math.abs(acc.balance),
                advice: this.generateOverdraftAdvice(acc),
                actions: [
                    "Négocier un découvert autorisé",
                    "Transférer des fonds depuis un autre compte",
                    "Réduire les dépenses non essentielles",
                    "Contacter ma banque"
                ],
                priority: 'high'
            });
        });

        // 2. Découverts approchant la limite
        const nearOverdraftAccounts = accounts.filter(acc =>
            acc.balance < 100 &&
            acc.overdraftLimit &&
            acc.balance > -acc.overdraftLimit &&
            acc.balance < acc.overdraftLimit * 0.3
        );

        nearOverdraftAccounts.forEach(acc => {
            warnings.push({
                type: 'near_overdraft',
                accountId: acc.id,
                accountName: acc.name,
                balance: acc.balance,
                overdraftLimit: acc.overdraftLimit,
                amount: acc.overdraftLimit - Math.abs(acc.balance),
                advice: `Votre compte ${acc.name} approche de sa limite de découvert autorisé (${acc.overdraftLimit}€).
                Il vous reste ${(acc.overdraftLimit - Math.abs(acc.balance)).toFixed(2)}€ avant d'entrer en découvert non autorisé.
                Voici quelques actions pour éviter les frais :`,
                actions: [
                    "Transférer des fonds depuis un autre compte",
                    "Reporter des dépenses non urgentes",
                    "Vendre des objets inutilisés",
                    "Demander une avance sur salaire"
                ],
                priority: 'medium'
            });
        });

        // 3. Crédits à taux élevé
        const highInterestAccounts = accounts.filter(acc =>
            acc.type === 'credit' &&
            acc.interestRate > 10 &&
            acc.balance > 0
        );

        highInterestAccounts.forEach(acc => {
            const monthlyInterest = acc.balance * (acc.interestRate / 100 / 12);
            warnings.push({
                type: 'high_interest_debt',
                accountId: acc.id,
                accountName: acc.name,
                balance: acc.balance,
                interestRate: acc.interestRate,
                monthlyInterest: monthlyInterest,
                totalAmount: acc.balance,
                advice: `Votre crédit ${acc.name} a un taux d'intérêt élevé (${acc.interestRate}%).
                Vous payez ${monthlyInterest.toFixed(2)}€ d'intérêts par mois, ce qui représente ${(monthlyInterest * 12).toFixed(2)}€ par an.
                Voici comment réduire ce coût :`,
                actions: [
                    "Rembourser ce crédit en priorité",
                    "Consolider avec un prêt à taux plus bas",
                    "Négocier le taux avec ma banque",
                    "Augmenter mes revenus pour rembourser plus vite"
                ],
                priority: 'high'
            });
        });

        // 4. Dettes avec paiements manqués
        const missedPayments = this.userData.transactions.filter(t =>
            t.type === 'expense' &&
            t.categoryId === 'loan' &&
            t.status === 'pending' &&
            new Date(t.date) < new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7)
        );

        missedPayments.forEach(payment => {
            warnings.push({
                type: 'missed_payment',
                transactionId: payment.id,
                description: payment.description,
                amount: payment.amount,
                date: payment.date,
                daysLate: Math.floor((today - new Date(payment.date)) / (1000 * 60 * 60 * 24)),
                advice: `Vous avez manqué un paiement de ${payment.amount.toFixed(2)}€ pour "${payment.description}" il y a ${Math.floor((today - new Date(payment.date)) / (1000 * 60 * 60 * 24))} jours.
                Les retards de paiement peuvent entraîner des frais supplémentaires et affecter votre score de crédit.
                Voici ce que vous pouvez faire :`,
                actions: [
                    "Payer immédiatement",
                    "Contacter le créancier pour négocier",
                    "Demander un report de paiement",
                    "Voir les options de consolidation"
                ],
                priority: 'high'
            });
        });

        // 5. Ratio dette/revenu trop élevé
        const monthlyIncome = this.calculateMonthlyIncome();
        const totalDebt = accounts
            .filter(acc => acc.type === 'credit' || acc.type === 'loan')
            .reduce((sum, acc) => sum + acc.balance, 0);

        if (monthlyIncome > 0 && totalDebt > 0) {
            const debtToIncomeRatio = (totalDebt / (monthlyIncome * 12)) * 100;

            if (debtToIncomeRatio > 40) {
                warnings.push({
                    type: 'high_debt_to_income',
                    totalDebt: totalDebt,
                    monthlyIncome: monthlyIncome,
                    ratio: debtToIncomeRatio,
                    advice: `Votre ratio dette/revenu est de ${debtToIncomeRatio.toFixed(1)}%, ce qui est considéré comme élevé.
                    Cela signifie que vous consacrez une part importante de vos revenus au remboursement de dettes.
                    Voici comment améliorer cette situation :`,
                    actions: [
                        "Établir un plan de remboursement prioritaire",
                        "Réduire les dépenses non essentielles",
                        "Augmenter mes revenus",
                        "Consulter un conseiller en crédit"
                    ],
                    priority: 'medium'
                });
            }
        }

        this.aiState.debtWarnings = warnings;
        this.updateDebtWarningsUI();
    }

    // ===== GÉNÉRATION DE CONSEILS PERSONNALISÉS =====
    generatePersonalizedAdvice() {
        const adviceList = [];
        const today = new Date();
        const monthlyIncome = this.calculateMonthlyIncome();
        const monthlyExpenses = this.calculateMonthlyExpenses();
        const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0;

        // 1. Conseils basés sur le score de santé financière
        if (this.aiState.financialHealthScore < 40) {
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Situation financière critique",
                message: `Votre score de santé financière est très bas (${this.aiState.financialHealthScore}/100).
                Il est urgent d'agir pour éviter des problèmes financiers graves.
                Voici les étapes prioritaires :`,
                category: "urgent",
                priority: "high",
                actions: [
                    "Établir un budget d'urgence",
                    "Identifier les dépenses non essentielles à supprimer",
                    "Contacter mes créanciers pour négocier",
                    "Chercher des sources de revenus supplémentaires"
                ]
            });
        } else if (this.aiState.financialHealthScore < 60) {
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Amélioration nécessaire",
                message: `Votre score de santé financière est moyen (${this.aiState.financialHealthScore}/100).
                Voici comment l'améliorer :`,
                category: "improvement",
                priority: "medium",
                actions: [
                    "Analyser mes dépenses des 3 derniers mois",
                    "Établir un plan de remboursement des dettes",
                    "Créer un fonds d'urgence",
                    "Optimiser mes abonnements"
                ]
            });
        }

        // 2. Conseils basés sur le taux d'épargne
        if (savingsRate < 5 && monthlyIncome > 1000) {
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Faible taux d'épargne",
                message: `Vous épargnez seulement ${savingsRate.toFixed(1)}% de vos revenus.
                Un taux d'épargne sain se situe entre 15% et 20%.
                Voici comment augmenter votre épargne :`,
                category: "savings",
                priority: "medium",
                amount: monthlyIncome * 0.1, // 10% du revenu mensuel
                actions: [
                    "Automatiser un virement d'épargne dès réception de salaire",
                    "Réduire les dépenses variables de 10%",
                    "Trouver des sources de revenus supplémentaires",
                    "Utiliser des outils d'arrondi sur les dépenses"
                ]
            });
        }

        // 3. Conseils basés sur les opportunités d'épargne
        if (this.aiState.savingsOpportunities.length > 0) {
            const totalSavings = this.aiState.savingsOpportunities.reduce((sum, opp) => sum + opp.potentialSavings, 0);

            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Opportunités d'épargne détectées",
                message: `Nous avons identifié ${this.aiState.savingsOpportunities.length} opportunités qui pourraient vous faire économiser ${totalSavings.toFixed(2)}€.
                Voici les plus importantes :`,
                category: "savings",
                priority: "medium",
                amount: totalSavings,
                actions: [
                    "Voir les détails des opportunités",
                    "Établir un plan d'action",
                    "Automatiser des virements d'épargne",
                    "Comparer les offres d'abonnements"
                ]
            });
        }

        // 4. Conseils basés sur les dettes
        if (this.aiState.debtWarnings.length > 0) {
            const totalDebt = this.aiState.debtWarnings.reduce((sum, warning) =>
                sum + (warning.amount || warning.balance || warning.totalAmount || 0), 0);

            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Gestion des dettes",
                message: `Vous avez ${this.aiState.debtWarnings.length} alertes de dette pour un total de ${totalDebt.toFixed(2)}€.
                Voici comment mieux gérer vos dettes :`,
                category: "debt",
                priority: "high",
                amount: totalDebt,
                actions: [
                    "Établir un plan de remboursement prioritaire",
                    "Consolider les dettes à taux élevé",
                    "Négocier avec les créanciers",
                    "Éviter de nouvelles dettes non essentielles"
                ]
            });
        }

        // 5. Conseils basés sur les prévisions de trésorerie
        if (this.aiState.cashFlowForecast.some(month => month.risk !== 'none')) {
            const riskyMonths = this.aiState.cashFlowForecast.filter(month => month.risk !== 'none');

            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Risques de trésorerie détectés",
                message: `Votre prévision de trésorerie montre des risques pour ${riskyMonths.length} mois à venir.
                Voici comment anticiper :`,
                category: "urgent",
                priority: "high",
                actions: [
                    "Voir les détails de la prévision",
                    "Établir un plan de trésorerie",
                    "Reporter des dépenses non urgentes",
                    "Trouver des sources de revenus temporaires"
                ]
            });
        }

        // 6. Conseils saisonniers
        const month = today.getMonth();
        if (month === 11 || month === 0) { // Décembre ou Janvier
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Préparation aux dépenses de fin d'année",
                message: `Les mois de décembre et janvier sont souvent chargés en dépenses (cadeaux, vacances, impôts).
                Voici comment bien les préparer :`,
                category: "seasonal",
                priority: "medium",
                actions: [
                    "Établir un budget spécial pour les fêtes",
                    "Commencer à épargner dès maintenant",
                    "Comparer les prix avant les achats",
                    "Profiter des soldes pour les cadeaux"
                ]
            });
        } else if (month === 8) { // Septembre
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Rentrée scolaire/universitaire",
                message: `Septembre est un mois coûteux pour les familles (fournitures, inscriptions, etc.).
                Voici comment bien gérer ces dépenses :`,
                category: "seasonal",
                priority: "medium",
                actions: [
                    "Faire l'inventaire des fournitures existantes",
                    "Profiter des promotions de rentrée",
                    "Étaler les achats sur plusieurs mois",
                    "Chercher des aides financières"
                ]
            });
        }

        // 7. Conseils basés sur les habitudes de dépenses
        if (this.aiState.spendingPatterns.significantChanges) {
            Object.keys(this.aiState.spendingPatterns.significantChanges).forEach(category => {
                const change = this.aiState.spendingPatterns.significantChanges[category];

                if (change.direction === 'increase') {
                    adviceList.push({
                        id: `advice-${generateId()}`,
                        title: `Augmentation des dépenses en ${this.getCategoryName(category)}`,
                        message: `Vos dépenses en ${this.getCategoryName(category)} ont augmenté de ${change.change.toFixed(1)}% ce mois-ci.
                        Voici comment mieux les contrôler :`,
                        category: "spending",
                        priority: "medium",
                        amount: change.current,
                        actions: [
                            "Analyser les transactions concernées",
                            "Établir un budget pour cette catégorie",
                            "Trouver des alternatives moins chères",
                            "Reporter des achats non essentiels"
                        ]
                    });
                }
            });
        }

        // 8. Conseils pour les utilisateurs avec peu d'épargne
        const totalSavings = accounts
            .filter(acc => acc.type === 'savings')
            .reduce((sum, acc) => sum + acc.balance, 0);

        if (totalSavings < monthlyIncome * 0.5 && monthlyIncome > 1500) {
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Fonds d'urgence insuffisant",
                message: `Votre épargne de précaution (${totalSavings.toFixed(2)}€) ne couvre que ${(totalSavings / monthlyIncome).toFixed(1)} mois de dépenses.
                Un fonds d'urgence devrait couvrir 3 à 6 mois de dépenses.
                Voici comment le constituer :`,
                category: "savings",
                priority: "medium",
                amount: monthlyIncome * 3 - totalSavings, // 3 mois de revenus
                actions: [
                    "Ouvrir un compte d'épargne dédié",
                    "Automatiser des virements mensuels",
                    "Réduire les dépenses non essentielles",
                    "Vendre des objets inutilisés"
                ]
            });
        }

        // 9. Conseils pour optimiser les revenus
        if (monthlyIncome < 2000) {
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Optimisation des revenus",
                message: `Vos revenus mensuels (${monthlyIncome.toFixed(2)}€) pourraient être optimisés.
                Voici quelques pistes :`,
                category: "income",
                priority: "medium",
                actions: [
                    "Négocier une augmentation avec mon employeur",
                    "Chercher un emploi complémentaire",
                    "Monétiser des compétences ou hobbies",
                    "Investir dans la formation pour évoluer"
                ]
            });
        }

        // 10. Conseils pour les utilisateurs avec des dettes importantes
        const totalDebt = accounts
            .filter(acc => acc.type === 'credit' || acc.type === 'loan')
            .reduce((sum, acc) => sum + acc.balance, 0);

        if (totalDebt > monthlyIncome * 6) { // Dette > 6 mois de revenus
            adviceList.push({
                id: `advice-${generateId()}`,
                title: "Dette excessive",
                message: `Votre dette totale (${totalDebt.toFixed(2)}€) représente plus de 6 mois de vos revenus.
                Voici comment la réduire efficacement :`,
                category: "debt",
                priority: "high",
                amount: totalDebt,
                actions: [
                    "Établir un plan de remboursement agressif",
                    "Consolider les dettes à taux élevé",
                    "Chercher des conseils en gestion de dette",
                    "Éviter absolument de nouvelles dettes"
                ]
            });
        }

        // Filtrer les conseils déjà ignorés
        this.aiState.personalizedAdvice = adviceList.filter(advice =>
            !this.learningData.ignoredAdvice.includes(advice.id)
        );

        this.updateAdviceUI();
    }

    // ===== GÉNÉRATION DE CONSEILS SPÉCIFIQUES =====
    generateOverdraftAdvice(account) {
        const advice = [];
        const monthlyIncome = this.calculateMonthlyIncome();

        advice.push(`Votre compte ${account.name} est en découvert non autorisé de ${Math.abs(account.balance).toFixed(2)}€.`);

        if (monthlyIncome > 0) {
            const daysToCover = Math.ceil(Math.abs(account.balance) / (monthlyIncome / 30));
            advice.push(`Avec vos revenus actuels, il vous faudrait environ ${daysToCover} jours pour sortir du découvert.`);
        }

        advice.push("Voici des solutions immédiates :");

        if (this.userData.accounts.some(acc => acc.id !== account.id && acc.balance > 100)) {
            advice.push("- Transférez des fonds depuis un autre compte avec un solde positif");
        }

        advice.push(
            "- Contactez votre banque pour négocier un découvert autorisé temporaire",
            "- Identifiez et supprimez les dépenses non essentielles de ce mois",
            "- Reportez les dépenses non urgentes au mois prochain",
            "- Vendez des objets inutilisés pour générer des liquidités"
        );

        if (monthlyIncome < 2000) {
            advice.push("- Envisagez des sources de revenus supplémentaires (heures sup, freelance, etc.)");
        }

        return advice.join(" ");
    }

    generateSavingsAdvice(category, amount) {
        const categoryName = this.getCategoryName(category);
        const monthlyIncome = this.calculateMonthlyIncome();
        const advice = [];

        advice.push(`Vos dépenses en ${categoryName} représentent ${(amount / monthlyIncome * 100).toFixed(1)}% de vos revenus mensuels.`);

        switch(category) {
            case 'subscription':
                advice.push(
                    "Voici comment réduire ces dépenses :",
                    "- Faites l'inventaire de tous vos abonnements et résiliez ceux que vous n'utilisez pas",
                    "- Partagez les abonnements familiaux avec des proches",
                    "- Profitez des offres d'essai gratuites avant de vous engager",
                    "- Comparez les prix avec des alternatives moins chères"
                );
                break;

            case 'groceries':
                advice.push(
                    "Voici comment économiser sur vos courses :",
                    "- Planifiez vos repas à l'avance pour éviter le gaspillage",
                    "- Faites une liste de courses et tenez-vous-y",
                    "- Achetez en vrac pour les produits non périssables",
                    "- Profitez des promotions et des marques distributeurs",
                    "- Évitez de faire les courses quand vous avez faim"
                );
                break;

            case 'eating_out':
                advice.push(
                    "Voici comment réduire les dépenses en restaurants :",
                    "- Limitez les sorties au restaurant à 1-2 fois par semaine",
                    "- Privilégiez les plats à emporter plutôt que la restauration sur place",
                    "- Profitez des offres happy hour ou des menus midi",
                    "- Préparez des repas maison et emportez-les au travail",
                    "- Utilisez des applications de cashback pour les restaurants"
                );
                break;

            case 'transport':
                advice.push(
                    "Voici comment réduire vos dépenses de transport :",
                    "- Privilégiez les transports en commun ou le covoiturage",
                    "- Marchez ou utilisez un vélo pour les trajets courts",
                    "- Comparez les prix des carburants dans différentes stations",
                    "- Entretenez régulièrement votre véhicule pour éviter les pannes coûteuses",
                    "- Envisagez le télétravail si possible"
                );
                break;

            case 'shopping':
                advice.push(
                    "Voici comment contrôler vos dépenses shopping :",
                    "- Établissez un budget mensuel pour les achats non essentiels",
                    "- Attendez 24-48h avant d'effectuer un achat pour éviter les impulsions",
                    "- Faites une liste avant de faire du shopping et tenez-vous-y",
                    "- Profitez des soldes et des promotions",
                    "- Vendez des vêtements ou objets que vous n'utilisez plus"
                );
                break;

            default:
                advice.push(
                    "Voici quelques pistes pour réduire ces dépenses :",
                    "- Comparez les prix avant d'acheter",
                    "- Attendez les promotions ou soldes",
                    "- Envisagez des alternatives moins chères",
                    "- Réduisez la fréquence de ces dépenses",
                    "- Fixez-vous un budget mensuel pour cette catégorie"
                );
        }

        return advice.join(" ");
    }

    generateSavingsRateAdvice(currentRate, monthlyIncome) {
        const targetRate = 15;
        const additionalSavings = monthlyIncome * ((targetRate - currentRate) / 100);
        const advice = [];

        advice.push(`Votre taux d'épargne actuel est de ${currentRate.toFixed(1)}%, ce qui est en dessous de l'objectif recommandé de ${targetRate}%.`);

        if (currentRate < 5) {
            advice.push("Voici des actions urgentes pour augmenter votre épargne :");
        } else {
            advice.push("Voici comment augmenter progressivement votre épargne :");
        }

        advice.push(
            "- Automatisez un virement vers votre compte épargne dès réception de votre salaire",
            "- Identifiez et réduisez les dépenses non essentielles",
            "- Fixez-vous un objectif d'épargne mensuel réaliste",
            "- Utilisez des outils d'arrondi sur les dépenses (chaque dépense est arrondie à l'euro supérieur, la différence est épargnée)",
            "- Consacrez une partie de vos revenus supplémentaires (bonus, cadeaux, etc.) à l'épargne"
        );

        if (additionalSavings > 100) {
            advice.push(`Pour atteindre ${targetRate}% d'épargne, vous devriez épargner environ ${additionalSavings.toFixed(2)}€ de plus par mois.`);
        }

        return advice.join(" ");
    }

    generateDeficitSolutions(deficit, income, expenses) {
        const solutions = [];
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const dailyDeficit = deficit / daysInMonth;

        solutions.push(`Pour couvrir ce déficit de ${deficit.toFixed(2)}€, voici des solutions classées par efficacité :`);

        // 1. Réduire les dépenses
        const nonEssentialExpenses = this.userData.transactions
            .filter(t => t.type === 'expense' && !this.isExpectedExpense(t.categoryId))
            .reduce((sum, t) => sum + t.amount, 0);

        if (nonEssentialExpenses > deficit * 0.5) {
            solutions.push(`- Réduisez vos dépenses non essentielles (${nonEssentialExpenses.toFixed(2)}€ ce mois-ci) :
                * Reportez les achats non urgents
                * Annulez les abonnements inutilisés
                * Limitez les sorties et loisirs coûteux`);
        }

        // 2. Augmenter les revenus
        if (income < 2500) {
            solutions.push(`- Augmentez vos revenus temporairement :
                * Faites des heures supplémentaires
                * Vendez des objets inutilisés
                * Proposez des services freelance
                * Louez une chambre ou un espace de stockage`);
        }

        // 3. Utiliser l'épargne
        const savingsAccounts = this.userData.accounts.filter(acc => acc.type === 'savings');
        const totalSavings = savingsAccounts.reduce((sum, acc) => sum + acc.balance, 0);

        if (totalSavings > deficit * 1.5) {
            solutions.push(`- Utilisez une partie de votre épargne (${totalSavings.toFixed(2)}€ disponibles) :
                * Transférez ${deficit.toFixed(2)}€ depuis votre compte épargne
                * Cela vous permettra de couvrir le déficit sans frais`);
        }

        // 4. Solutions de dernier recours
        solutions.push(`- Solutions de dernier recours (à éviter si possible) :
            * Demandez un découvert autorisé à votre banque
            * Reportez le paiement de certaines factures (avec accord du créancier)
            * Utilisez une carte de crédit avec un taux d'intérêt bas`);

        // 5. Plan d'action quotidien
        solutions.push(`- Plan d'action quotidien :
            * Épargnez ${dailyDeficit.toFixed(2)}€ par jour pour couvrir le déficit
            * Suivez vos dépenses quotidiennement pour éviter les dépassements
            * Priorisez les dépenses essentielles (logement, nourriture, factures)`);

        return solutions;
    }

    // ===== GESTION DES ACTIONS DE L'IA =====
    handleAIAction(action) {
        switch(action) {
            case "Établir un budget d'urgence":
                this.createEmergencyBudget();
                break;

            case "Identifier les dépenses non essentielles à supprimer":
                this.showNonEssentialExpenses();
                break;

            case "Contacter mes créanciers pour négocier":
                this.showCreditorContactInfo();
                break;

            case "Chercher des sources de revenus supplémentaires":
                this.showIncomeOpportunities();
                break;

            case "Automatiser un virement d'épargne dès réception de salaire":
                this.setupAutomaticSavings();
                break;

            case "Réduire les dépenses variables de 10%":
                this.createSpendingReductionPlan();
                break;

            case "Voir les opportunités d'épargne":
                this.showSavingsOpportunities();
                break;

            case "Établir un plan de remboursement prioritaire":
                this.createDebtRepaymentPlan();
                break;

            case "Consolider les dettes à taux élevé":
                this.showDebtConsolidationOptions();
                break;

            case "Négocier avec les créanciers":
                this.showNegotiationTips();
                break;

            case "Voir les détails de la prévision":
                this.showCashFlowDetails();
                break;

            case "Établir un plan de trésorerie":
                this.createCashFlowPlan();
                break;

            case "Transférer des fonds depuis un autre compte":
                this.showTransferOptions();
                break;

            case "Réduire les dépenses non essentielles":
                this.showNonEssentialExpenses();
                break;

            case "Reporter des dépenses non urgentes":
                this.showDeferrableExpenses();
                break;

            case "Vendre des objets inutilisés":
                this.showSellingTips();
                break;

            case "Négocier un découvert autorisé":
                this.showOverdraftNegotiationTips();
                break;

            case "C'est une dépense exceptionnelle":
                this.handleExceptionalExpense();
                break;

            case "C'est un changement d'habitude":
                this.handleSpendingHabitChange();
                break;

            case "Payer immédiatement":
                this.showPaymentOptions();
                break;

            case "Contacter le créancier pour négocier":
                this.showCreditorContactInfo();
                break;

            case "Demander un report de paiement":
                this.showPaymentDeferralOptions();
                break;

            case "Voir les options de consolidation":
                this.showDebtConsolidationOptions();
                break;

            case "Voir plus de détails":
                this.showTransactionDetails();
                break;

            case "Analyser les transactions concernées":
                this.showCategoryTransactions();
                break;

            case "Établir un budget pour cette catégorie":
                this.createCategoryBudget();
                break;

            case "Trouver des alternatives moins chères":
                this.showCheaperAlternatives();
                break;

            case "Reporter des achats non essentiels":
                this.showDeferrableExpenses();
                break;

            case "Ouvrir un compte d'épargne dédié":
                this.showSavingsAccountOptions();
                break;

            case "Négocier une augmentation avec mon employeur":
                this.showSalaryNegotiationTips();
                break;

            case "Chercher un emploi complémentaire":
                this.showSideJobOpportunities();
                break;

            case "Monétiser des compétences ou hobbies":
                this.showMonetizationIdeas();
                break;

            case "Investir dans la formation pour évoluer":
                this.showTrainingOpportunities();
                break;

            case "Contacter ma banque":
                this.showBankContactInfo();
                break;

            default:
                this.showAIMessage(`Action "${action}" non implémentée pour le moment.`, "info");
        }
    }

    ignoreAdvice(adviceId) {
        if (!this.learningData.ignoredAdvice) {
            this.learningData.ignoredAdvice = [];
        }
        this.learningData.ignoredAdvice.push(adviceId);
        localStorage.setItem('aiLearningData', JSON.stringify(this.learningData));
    }

    // ===== FONCTIONS D'ACTION CONCRÈTES =====
    createEmergencyBudget() {
        const monthlyIncome = this.calculateMonthlyIncome();
        const essentialExpenses = this.calculateEssentialExpenses();

        const budget = {
            income: monthlyIncome,
            essentialExpenses: essentialExpenses,
            nonEssentialExpenses: 0,
            savings: 0,
            remaining: monthlyIncome - essentialExpenses
        };

        this.showAIMessage(
            `Voici votre budget d'urgence pour ce mois :<br>
            <div class="budget-table">
                <div class="budget-row">
                    <span>Revenus mensuels :</span>
                    <span>${monthlyIncome.toFixed(2)}€</span>
                </div>
                <div class="budget-row">
                    <span>Dépenses essentielles :</span>
                    <span>${essentialExpenses.toFixed(2)}€</span>
                </div>
                <div class="budget-row total">
                    <span>Reste à vivre :</span>
                    <span>${budget.remaining.toFixed(2)}€</span>
                </div>
            </div>
            <p>Ce budget ne comprend que les dépenses essentielles (logement, nourriture, factures, transports).
            Vous devez éviter toutes les dépenses non essentielles jusqu'à ce que votre situation s'améliore.</p>`,
            "warning",
            {
                actions: [
                    "Voir la liste des dépenses essentielles",
                    "Créer un plan de réduction des dépenses",
                    "Retour aux conseils"
                ]
            }
        );
    }

    calculateEssentialExpenses() {
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return this.userData.transactions
            .filter(t =>
                t.type === 'expense' &&
                new Date(t.date) >= firstDayOfMonth &&
                this.isExpectedExpense(t.categoryId)
            )
            .reduce((sum, t) => sum + t.amount, 0);
    }

    showNonEssentialExpenses() {
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const nonEssential = this.userData.transactions
            .filter(t =>
                t.type === 'expense' &&
                new Date(t.date) >= firstDayOfMonth &&
                !this.isExpectedExpense(t.categoryId)
            )
            .sort((a, b) => b.amount - a.amount);

        if (nonEssential.length === 0) {
            this.showAIMessage("Aucune dépense non essentielle détectée ce mois-ci.", "info");
            return;
        }

        const total = nonEssential.reduce((sum, t) => sum + t.amount, 0);

        let message = `Voici vos dépenses non essentielles ce mois-ci (total : ${total.toFixed(2)}€) :<br>
        <div class="expense-list">`;

        nonEssential.forEach(expense => {
            message += `
            <div class="expense-item">
                <span class="expense-date">${new Date(expense.date).toLocaleDateString()}</span>
                <span class="expense-description">${expense.description || this.getCategoryName(expense.categoryId)}</span>
                <span class="expense-amount">${expense.amount.toFixed(2)}€</span>
            </div>`;
        });

        message += `</div>
        <p>Ces dépenses représentent ${(total / this.calculateMonthlyIncome() * 100).toFixed(1)}% de vos revenus.
        En les supprimant, vous pourriez améliorer significativement votre situation financière.</p>`;

        this.showAIMessage(message, "warning", {
            actions: [
                "Supprimer ces dépenses de mon budget",
                "Établir un plan de réduction",
                "Retour aux conseils"
            ]
        });
    }

    showCreditorContactInfo() {
        const creditors = [...new Set(
            this.userData.transactions
                .filter(t => t.type === 'expense' && t.categoryId === 'loan')
                .map(t => t.description)
        )];

        if (creditors.length === 0) {
            this.showAIMessage("Aucun créancier détecté dans vos transactions.", "info");
            return;
        }

        let message = "Voici les créanciers identifiés dans vos transactions :<br><br>";

        creditors.forEach(creditor => {
            message += `<div class="creditor-info">
                <h4>${creditor}</h4>
                <p>Conseils pour négocier :</p>
                <ul>
                    <li>Préparez vos arguments (difficultés financières, historique de paiement)</li>
                    <li>Proposez un plan de remboursement réaliste</li>
                    <li>Demandez une réduction des frais ou des intérêts</li>
                    <li>Obtenez tout accord par écrit</li>
                </ul>
                <p>Contact : Recherchez le service client sur leur site web ou vos documents contractuels</p>
            </div>`;
        });

        this.showAIMessage(message, "info", {
            actions: [
                "Voir mes dettes en détail",
                "Retour aux conseils"
            ]
        });
    }

    showIncomeOpportunities() {
        const monthlyIncome = this.calculateMonthlyIncome();
        const opportunities = [];

        if (monthlyIncome < 2000) {
            opportunities.push(
                "Heures supplémentaires : Demandez à votre employeur si des heures supplémentaires sont disponibles",
                "Freelance : Proposez vos compétences sur des plateformes comme Malt, Upwork ou Fiverr",
                "Vente d'objets : Vendez des objets inutilisés sur Leboncoin, Vinted ou eBay",
                "Micro-travail : Effectuez des petites tâches rémunérées sur Amazon Mechanical Turk ou Foule Factory"
            );
        }

        if (monthlyIncome < 3000) {
            opportunities.push(
                "Formation rémunérée : Suivez une formation certifiante dans un domaine porteur (développement web, data, etc.)",
                "Location : Louez une chambre ou un espace de stockage sur Airbnb ou Yescapa",
                "Enquêtes rémunérées : Participez à des études de marché sur Toluna ou YouGov"
            );
        }

        opportunities.push(
            "Optimisation fiscale : Vérifiez que vous bénéficiez de toutes les aides et réductions d'impôts possibles",
            "Cashback : Utilisez des applications de cashback comme iGraal ou Shopmium pour vos achats en ligne"
        );

        let message = "Voici des opportunités pour augmenter vos revenus :<br><br>";

        opportunities.forEach((opp, index) => {
            message += `<div class="income-opportunity">
                <h4>${index + 1}. ${opp.split(':')[0]}</h4>
                <p>${opp.split(':')[1]}</p>
            </div>`;
        });

        this.showAIMessage(message, "info", {
            actions: [
                "Voir les détails d'une opportunité",
                "Retour aux conseils"
            ]
        });
    }

    setupAutomaticSavings() {
        const monthlyIncome = this.calculateMonthlyIncome();
        const savingsRate = 10; // 10% par défaut
        const suggestedAmount = monthlyIncome * (savingsRate / 100);

        this.showAIMessage(
            `Pour automatiser votre épargne :<br>
            <ol>
                <li>Ouvrez un compte épargne dédié (si ce n'est pas déjà fait)</li>
                <li>Configurez un virement automatique de ${suggestedAmount.toFixed(2)}€
                    <ul>
                        <li>Date : Le jour de réception de votre salaire</li>
                        <li>Fréquence : Mensuelle</li>
                        <li>Compte source : Votre compte courant</li>
                        <li>Compte destination : Votre compte épargne</li>
                    </ul>
                </li>
                <li>Augmentez progressivement le montant (ex: +5% chaque trimestre)</li>
            </ol>
            <p>Astuce : Utilisez des applications comme Lydia ou Revolut qui permettent d'arrondir vos dépenses et d'épargner la différence.</p>`,
            "info",
            {
                actions: [
                    "Voir les comptes épargne disponibles",
                    "Configurer le virement maintenant",
                    "Retour aux conseils"
                ]
            }
        );
    }

    // ===== FONCTIONS D'INTERFACE UTILISATEUR =====
    showAIMessage(message, type = "info", options = {}) {
        const aiMessagesContainer = document.getElementById('ai-messages');
        if (!aiMessagesContainer) return;

        const messageId = `ai-message-${Date.now()}`;
        const actionsHtml = options.actions ? `
            <div class="ai-message-actions">
                ${options.actions.map(action => `
                    <button class="ai-action-btn" data-action="${action}">${action}</button>
                `).join('')}
            </div>
        ` : '';

        aiMessagesContainer.innerHTML += `
            <div id="${messageId}" class="ai-message ${type}">
                <div class="ai-message-content">
                    ${message}
                </div>
                ${actionsHtml}
                <div class="ai-message-footer">
                    <span class="ai-message-time">${new Date().toLocaleTimeString()}</span>
                    <button class="close-message" data-message-id="${messageId}">×</button>
                </div>
            </div>
        `;

        // Faire défiler vers le nouveau message
        aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;

        // Ajouter les événements
        document.querySelectorAll(`#${messageId} .ai-action-btn`).forEach(btn => {
            btn.addEventListener('click', () => {
                this.handleAIAction(btn.dataset.action);
                document.getElementById(messageId).remove();
            });
        });

        document.querySelector(`#${messageId} .close-message`).addEventListener('click', () => {
            document.getElementById(messageId).remove();
        });
    }

    getAdviceIcon(priority) {
        const icons = {
            high: "⚠️",
            medium: "ℹ️",
            low: "💡"
        };
        return icons[priority] || "💡";
    }

    getAdviceCategoryLabel(category) {
        const labels = {
            urgent: "Urgent",
            savings: "Épargne",
            debt: "Dette",
            improvement: "Amélioration",
            spending: "Dépenses",
            income: "Revenus",
            seasonal: "Saisonnier"
        };
        return labels[category] || category;
    }

    getSavingsOpportunityTitle(opportunity) {
        switch(opportunity.type) {
            case 'high_recurring_expense':
                return `Dépense récurrente élevée : ${this.getCategoryName(opportunity.category)}`;
            case 'unused_subscription':
                return `Abonnement inutilisé : ${opportunity.description}`;
            case 'low_savings_rate':
                return "Faible taux d'épargne";
            case 'impulse_spending':
                return "Dépenses impulsives";
            default:
                return "Opportunité d'épargne";
        }
    }

    getOpportunityTypeLabel(type) {
        const labels = {
            high_recurring_expense: "Dépense récurrente",
            unused_subscription: "Abonnement inutilisé",
            low_savings_rate: "Taux d'épargne",
            impulse_spending: "Dépense impulsive"
        };
        return labels[type] || type;
    }

    getDebtRiskTitle(warning) {
        switch(warning.type) {
            case 'unauthorized_overdraft':
                return `Découvert non autorisé : ${warning.accountName}`;
            case 'near_overdraft':
                return `Découvert approchant : ${warning.accountName}`;
            case 'high_interest_debt':
                return `Dette à taux élevé : ${warning.accountName}`;
            case 'missed_payment':
                return `Paiement manqué : ${warning.description}`;
            case 'high_debt_to_income':
                return "Ratio dette/revenu élevé";
            default:
                return "Alerte de dette";
        }
    }

    getWarningTypeLabel(type) {
        const labels = {
            unauthorized_overdraft: "Découvert non autorisé",
            near_overdraft: "Découvert approchant",
            high_interest_debt: "Dette à taux élevé",
            missed_payment: "Paiement manqué",
            high_debt_to_income: "Ratio dette/revenu"
        };
        return labels[type] || type;
    }

    // ===== FONCTIONS D'APPRENTISSAGE =====
    learnFromUserBehavior() {
        // Analyser les conseils ignorés pour améliorer les futures recommandations
        if (this.learningData.ignoredAdvice && this.learningData.ignoredAdvice.length > 0) {
            const ignoredCategories = this.aiState.personalizedAdvice
                .filter(advice => this.learningData.ignoredAdvice.includes(advice.id))
                .map(advice => advice.category);

            // Ajuster les priorités en fonction des conseils ignorés
            ignoredCategories.forEach(category => {
                if (!this.learningData.userPreferences.ignoredCategories) {
                    this.learningData.userPreferences.ignoredCategories = {};
                }
                this.learningData.userPreferences.ignoredCategories[category] =
                    (this.learningData.userPreferences.ignoredCategories[category] || 0) + 1;
            });
        }

        // Analyser les actions prises par l'utilisateur
        // (Cette partie serait implémentée en fonction des interactions réelles)

        localStorage.setItem('aiLearningData', JSON.stringify(this.learningData));
    }

    // ===== FONCTIONS DE MISE À JOUR =====
    updateAllUI() {
        this.updateFinancialHealthUI();
        this.updateCashFlowForecastUI();
        this.updateSavingsOpportunitiesUI();
        this.updateDebtWarningsUI();
        this.updateAdviceUI();
    }
}

// ===== INITIALISATION =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialiser l'IA financière
    const financialAI = new FinancialAI();

    // Exposer l'instance à l'application globale si nécessaire
    window.financialAI = financialAI;

    // Mettre à jour l'UI après le chargement des données
    setTimeout(() => {
        financialAI.updateAllUI();
    }, 500);
}
// ===== IA FINANCIÈRE (À COPIER-COLLER TEL QUEL) =====
class FinancialAI {
    constructor() {
        this.accounts = JSON.parse(localStorage.getItem('accounts')) || [];
        this.transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        this.savingsOpportunities = [];
    }

    // Analyse les dépenses et donne des conseils
    analyze() {
        // Exemple : Détecter les abonnements inutiles
        const subscriptions = this.transactions.filter(t => t.category === "subscription");
        const totalSubscriptions = subscriptions.reduce((sum, t) => sum + t.amount, 0);

        if (totalSubscriptions > 50) {
            this.savingsOpportunities.push({
                type: "Abonnements inutiles",
                description: `Vous dépensez ${totalSubscriptions}€/mois en abonnements.`,
                savings: totalSubscriptions * 0.3 // 30% d'économie possible
            });
        }

        // Exemple : Frais bancaires élevés
        const bankFees = this.transactions.filter(t => t.category === "bank_fees");
        const totalFees = bankFees.reduce((sum, t) => sum + t.amount, 0);

        if (totalFees > 10) {
            this.savingsOpportunities.push({
                type: "Frais bancaires",
                description: `Vous payez ${totalFees}€/mois en frais bancaires.`,
                savings: totalFees * 0.5 // 50% d'économie possible
            });
        }
    }

    // Affiche les conseils dans la page
    showAdvice() {
        const adviceDiv = document.getElementById('ai-advice') || document.createElement('div');
        adviceDiv.id = 'ai-advice';
        adviceDiv.style.padding = '15px';
        adviceDiv.style.backgroundColor = '#f8f9fa';
        adviceDiv.style.borderLeft = '4px solid #4e73df';
        adviceDiv.style.margin = '20px 0';

        adviceDiv.innerHTML = '<h3>Conseils financiers</h3>';

        if (this.savingsOpportunities.length > 0) {
            this.savingsOpportunities.forEach(opp => {
                adviceDiv.innerHTML += `
                    <div style="background: white; padding: 10px; margin: 10px 0; border-radius: 4px;">
                        <strong>${opp.type}</strong>
                        <p>${opp.description}</p>
                        <small>Économie possible : ${opp.savings.toFixed(2)}€</small>
                    </div>
                `;
            });
        } else {
            adviceDiv.innerHTML += '<p>Aucun conseil pour le moment.</p>';
        }

        document.body.appendChild(adviceDiv);
    }
}

// Initialise l'IA quand la page charge
document.addEventListener('DOMContentLoaded', () => {
    const ai = new FinancialAI();
    ai.analyze();
    ai.showAdvice();
});

// Met à jour l'IA quand tu sauves des données
function updateAI() {
    const ai = new FinancialAI();
    ai.analyze();
    ai.showAdvice();
}
);

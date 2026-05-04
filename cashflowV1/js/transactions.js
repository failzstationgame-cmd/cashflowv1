// ===== DONNÉES GLOBALES =====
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

// ===== CHARGEMENT DES TRANSACTIONS =====
function loadTransactions() {
    const transactionsList = document.getElementById('transactions-list');
    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];

    // Fusionner les transactions de tous les comptes
    let allTransactions = [];
    accounts.forEach(account => {
        account.transactions?.forEach(transaction => {
            allTransactions.push({
                ...transaction,
                accountId: account.id,
                accountName: account.name
            });
        });
    });

    // Trier par date (du plus récent au plus ancien)
    allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Afficher les transactions
    if (allTransactions.length === 0) {
        transactionsList.innerHTML = `
            <div class="no-transactions">
                <i class="fas fa-receipt"></i>
                <p>Aucune transaction trouvée. Ajoutez-en une !</p>
            </div>
        `;
        return;
    }

    transactionsList.innerHTML = '';
    allTransactions.forEach(transaction => {
        const transactionElement = document.createElement('div');
        transactionElement.className = `transaction ${transaction.type}`;
        transactionElement.innerHTML = `
            <div class="transaction-icon">
                <i class="fas ${getCategoryIcon(transaction.categoryId, transaction.type)}"></i>
            </div>
            <div class="transaction-details">
                <div class="transaction-header">
                    <span class="transaction-category">${getCategoryName(transaction.categoryId, transaction.type)}</span>
                    <span class="transaction-account">${transaction.accountName}</span>
                </div>
                <div class="transaction-description">${transaction.description || 'Aucune description'}</div>
                <div class="transaction-date">${formatDate(transaction.date)}</div>
            </div>
            <div class="transaction-amount ${transaction.type}">
                ${transaction.type === 'expense' ? '-' : '+'}${Math.abs(transaction.amount)} €
            </div>
            <div class="transaction-actions">
                <button class="btn btn-edit" onclick="editTransaction('${transaction.id}', '${transaction.accountId}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-delete" onclick="deleteTransaction('${transaction.id}', '${transaction.accountId}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        transactionsList.appendChild(transactionElement);
    });

    // Mettre à jour les filtres
    updateFilterOptions(accounts);
}

// ===== CONFIGURATION DU MODAL TRANSACTION =====
function setupTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    const btn = document.getElementById('add-transaction-btn');
    const span = document.querySelector('.close');
    const form = document.getElementById('transaction-form');
    const typeBtns = document.querySelectorAll('.type-btn');
    const categorySelector = document.querySelector('.category-selector');
    const accountSelect = document.getElementById('transaction-account');

    // Ouvrir le modal
    btn.onclick = () => {
        modal.style.display = 'block';
        form.reset();
        form.dataset.editing = '';
        updateCategories();
        updateAccountSelect();
    };

    // Fermer le modal
    span.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

    // Gestion du type de transaction
    typeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            typeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            updateCategories();
        });
    });

    // Soumission du formulaire
    form.onsubmit = (e) => {
        e.preventDefault();
        const type = document.querySelector('.type-btn.active').getAttribute('data-type');
        const amount = parseFloat(document.getElementById('transaction-amount').value);
        const categoryId = document.querySelector('.category-btn.active')?.getAttribute('data-category');
        const accountId = document.getElementById('transaction-account').value;
        const description = document.getElementById('transaction-description').value;
        const date = document.getElementById('transaction-date').value;
        const transactionId = form.dataset.editing || Date.now().toString();

        if (!categoryId) {
            alert('Veuillez sélectionner une catégorie');
            return;
        }

        // Trouver le compte
        const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
        const account = accounts.find(acc => acc.id === accountId);
        if (!account) {
            alert('Compte introuvable');
            return;
        }

        // Créer/modifier la transaction
        const transaction = {
            id: transactionId,
            type,
            amount: amount.toFixed(2),
            categoryId,
            description,
            date: date || new Date().toISOString().split('T')[0]
        };

        // Mettre à jour le solde du compte
        if (form.dataset.editing) {
            // Modification
            const existingTransactionIndex = account.transactions.findIndex(t => t.id === transactionId);
            if (existingTransactionIndex !== -1) {
                const existingTransaction = account.transactions[existingTransactionIndex];
                const existingAmount = parseFloat(existingTransaction.amount);

                // Annuler l'effet de l'ancienne transaction
                if (existingTransaction.type === 'expense') {
                    account.balance += existingAmount;
                } else {
                    account.balance -= existingAmount;
                }

                // Appliquer la nouvelle transaction
                account.transactions[existingTransactionIndex] = transaction;
            }
        } else {
            // Nouvelle transaction
            if (!account.transactions) account.transactions = [];
            account.transactions.push(transaction);
        }

        // Appliquer le nouveau solde
        if (type === 'expense') {
            account.balance -= amount;
        } else {
            account.balance += amount;
        }

        // Sauvegarder
        localStorage.setItem('accounts', JSON.stringify(accounts));
        loadTransactions();
        modal.style.display = 'none';
    };
}

// ===== FONCTIONS UTILITAIRES =====
function updateCategories() {
    const type = document.querySelector('.type-btn.active').getAttribute('data-type');
    const categoryContainer = document.querySelector('.category-selector');
    categoryContainer.innerHTML = '';

    categories[type].forEach(category => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'category-btn';
        btn.setAttribute('data-category', category.id);
        btn.innerHTML = `
            <i class="fas ${category.icon}"></i>
            <span>${category.name}</span>
        `;
        btn.addEventListener('click', () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
        categoryContainer.appendChild(btn);
    });

    // Sélectionner la première catégorie par défaut
    if (categories[type].length > 0) {
        categoryContainer.firstChild.classList.add('active');
    }
}

function updateAccountSelect() {
    const accountSelect = document.getElementById('transaction-account');
    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    accountSelect.innerHTML = '';

    accounts.forEach(account => {
        const option = document.createElement('option');
        option.value = account.id;
        option.textContent = account.name;
        accountSelect.appendChild(option);
    });
}

function getCategoryIcon(categoryId, type) {
    const category = categories[type].find(c => c.id === categoryId);
    return category ? category.icon : 'fa-ellipsis-h';
}

function getCategoryName(categoryId, type) {
    const category = categories[type].find(c => c.id === categoryId);
    return category ? category.name : 'Autre';
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
}

// ===== GESTION DES FILTRES =====
function setupFilters() {
    const applyBtn = document.getElementById('apply-filters');
    const resetBtn = document.getElementById('reset-filters');

    applyBtn.addEventListener('click', applyFilters);
    resetBtn.addEventListener('click', resetFilters);
}

function updateFilterOptions(accounts) {
    const accountFilter = document.getElementById('filter-account');
    accountFilter.innerHTML = '<option value="all">Tous les comptes</option>';

    accounts.forEach(account => {
        const option = document.createElement('option');
        option.value = account.id;
        option.textContent = account.name;
        accountFilter.appendChild(option);
    });
}

function applyFilters() {
    const accountFilter = document.getElementById('filter-account').value;
    const typeFilter = document.getElementById('filter-type').value;
    const dateFilter = document.getElementById('filter-date').value;

    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    let allTransactions = [];

    // Fusionner toutes les transactions
    accounts.forEach(account => {
        account.transactions?.forEach(transaction => {
            allTransactions.push({
                ...transaction,
                accountId: account.id,
                accountName: account.name
            });
        });
    });

    // Appliquer les filtres
    let filteredTransactions = allTransactions.filter(transaction => {
        const accountMatch = accountFilter === 'all' || transaction.accountId === accountFilter;
        const typeMatch = typeFilter === 'all' || transaction.type === typeFilter;
        const dateMatch = !dateFilter || transaction.date === dateFilter;
        return accountMatch && typeMatch && dateMatch;
    });

    // Trier par date
    filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Afficher les résultats
    const transactionsList = document.getElementById('transactions-list');
    if (filteredTransactions.length === 0) {
        transactionsList.innerHTML = `
            <div class="no-transactions">
                <i class="fas fa-receipt"></i>
                <p>Aucune transaction trouvée avec ces filtres.</p>
            </div>
        `;
        return;
    }

    transactionsList.innerHTML = '';
    filteredTransactions.forEach(transaction => {
        const transactionElement = document.createElement('div');
        transactionElement.className = `transaction ${transaction.type}`;
        transactionElement.innerHTML = `
            <div class="transaction-icon">
                <i class="fas ${getCategoryIcon(transaction.categoryId, transaction.type)}"></i>
            </div>
            <div class="transaction-details">
                <div class="transaction-header">
                    <span class="transaction-category">${getCategoryName(transaction.categoryId, transaction.type)}</span>
                    <span class="transaction-account">${transaction.accountName}</span>
                </div>
                <div class="transaction-description">${transaction.description || 'Aucune description'}</div>
                <div class="transaction-date">${formatDate(transaction.date)}</div>
            </div>
            <div class="transaction-amount ${transaction.type}">
                ${transaction.type === 'expense' ? '-' : '+'}${Math.abs(transaction.amount)} €
            </div>
            <div class="transaction-actions">
                <button class="btn btn-edit" onclick="editTransaction('${transaction.id}', '${transaction.accountId}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-delete" onclick="deleteTransaction('${transaction.id}', '${transaction.accountId}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        transactionsList.appendChild(transactionElement);
    });
}

function resetFilters() {
    document.getElementById('filter-account').value = 'all';
    document.getElementById('filter-type').value = 'all';
    document.getElementById('filter-date').value = '';
    loadTransactions();
}

// ===== GESTION DES TRANSACTIONS =====
function editTransaction(transactionId, accountId) {
    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    const account = accounts.find(acc => acc.id === accountId);
    if (!account) return;

    const transaction = account.transactions?.find(t => t.id === transactionId);
    if (!transaction) return;

    // Ouvrir le modal
    const modal = document.getElementById('transaction-modal');
    const form = document.getElementById('transaction-form');
    modal.style.display = 'block';

    // Remplir le formulaire
    document.querySelector(`.type-btn[data-type="${transaction.type}"]`).click();
    document.getElementById('transaction-amount').value = Math.abs(transaction.amount);
    document.getElementById('transaction-account').value = accountId;
    document.getElementById('transaction-date').value = transaction.date;
    document.getElementById('transaction-description').value = transaction.description || '';

    // Sélectionner la catégorie
    setTimeout(() => {
        const categoryBtn = document.querySelector(`.category-btn[data-category="${transaction.categoryId}"]`);
        if (categoryBtn) categoryBtn.click();
    }, 100);

    // Stocker l'ID de la transaction en cours d'édition
    form.dataset.editing = transactionId;
}

function deleteTransaction(transactionId, accountId) {
    if (!confirm('Voulez-vous vraiment supprimer cette transaction ?')) return;

    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    const account = accounts.find(acc => acc.id === accountId);
    if (!account) return;

    const transactionIndex = account.transactions?.findIndex(t => t.id === transactionId);
    if (transactionIndex === -1 || transactionIndex === undefined) return;

    // Mettre à jour le solde
    const transaction = account.transactions[transactionIndex];
    if (transaction.type === 'expense') {
        account.balance += parseFloat(transaction.amount);
    } else {
        account.balance -= parseFloat(transaction.amount);
    }

    // Supprimer la transaction
    account.transactions.splice(transactionIndex, 1);

    // Sauvegarder
    localStorage.setItem('accounts', JSON.stringify(accounts));
    loadTransactions();
}

// ===== CHARGEMENT DES COMPTES =====
function loadAccounts() {
    const accountsList = document.getElementById('accounts-list');
    accountsList.innerHTML = '';

    if (accounts.length === 0) {
        accountsList.innerHTML = `
            <div class="no-accounts">
                <i class="fas fa-piggy-bank"></i>
                <p>Aucun compte trouvé. Ajoutez-en un !</p>
            </div>
        `;
        return;
    }

    accounts.forEach(account => {
        const accountCard = document.createElement('div');
        accountCard.className = 'account-card';
        accountCard.innerHTML = `
            <div class="account-header">
                <div class="account-icon" style="background: ${getAccountColor(account.type)};">
                    <i class="fas ${getAccountIcon(account.type)}"></i>
                </div>
                <div class="account-info">
                    <h3>${account.name}</h3>
                    <p>${getAccountTypeName(account.type)}</p>
                </div>
                <div class="account-actions">
                    <button class="btn btn-edit" onclick="editAccount('${account.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-delete" onclick="deleteAccount('${account.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="account-balance">
                <span>${account.balance.toFixed(2)} €</span>
                <span class="balance-trend ${account.balance >= 0 ? 'positive' : 'negative'}">
                    <i class="fas ${account.balance >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
                </span>
            </div>
        `;
        accountsList.appendChild(accountCard);
    });
}

// ===== MODAL COMPTE =====
function setupAccountModal() {
    const modal = document.getElementById('account-modal');
    const btn = document.getElementById('add-account-btn');
    const span = document.querySelector('.close');
    const form = document.getElementById('account-form');

    btn.onclick = () => {
        modal.style.display = 'block';
        document.getElementById('modal-title').textContent = 'Ajouter un compte';
        form.reset();
    };

    span.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

    form.onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('account-name').value;
        const type = document.getElementById('account-type').value;
        const balance = parseFloat(document.getElementById('account-balance').value);

        if (form.dataset.editing) {
            const id = form.dataset.editing;
            const account = accounts.find(acc => acc.id === id);
            account.name = name;
            account.type = type;
            account.balance = balance;
        } else {
            accounts.push({
                id: Date.now().toString(),
                name,
                type,
                balance,
                isMain: accounts.length === 0
            });
        }

        saveData();
        loadAccounts();
        modal.style.display = 'none';
    };
}

// ===== FONCTIONS UTILITAIRES =====
function getAccountColor(type) {
    const colors = {
        current: '#6c5ce7',
        savings: '#00b894',
        credit: '#fd79a8'
    };
    return colors[type] || '#6c5ce7';
}

function getAccountIcon(type) {
    const icons = {
        current: 'fa-university',
        savings: 'fa-piggy-bank',
        credit: 'fa-credit-card'
    };
    return icons[type] || 'fa-wallet';
}

function getAccountTypeName(type) {
    const names = {
        current: 'Compte courant',
        savings: 'Épargne',
        credit: 'Carte de crédit'
    };
    return names[type] || 'Compte';
}

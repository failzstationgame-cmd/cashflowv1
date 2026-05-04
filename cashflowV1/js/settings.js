// =============================================
// SETTINGS.JS - GESTION COMPLÈTE DES PARAMÈTRES
// =============================================

// ===== VARIABLES GLOBALES =====
let currentSettings = {};

// ===== FONCTIONS UTILITAIRES =====
function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function getCategoryName(categoryId, type) {
    const categories = {
        expense: [
            { id: 'food', name: 'Alimentation' },
            { id: 'transport', name: 'Transport' },
            { id: 'housing', name: 'Logement' },
            { id: 'entertainment', name: 'Loisirs' },
            { id: 'shopping', name: 'Shopping' },
            { id: 'health', name: 'Santé' },
            { id: 'bills', name: 'Factures' },
            { id: 'other', name: 'Autre' }
        ],
        income: [
            { id: 'salary', name: 'Salaire' },
            { id: 'gift', name: 'Cadeau' },
            { id: 'investment', name: 'Investissement' },
            { id: 'other', name: 'Autre' }
        ]
    };

    const categoryList = categories[type] || [];
    const category = categoryList.find(c => c.id === categoryId);
    return category ? category.name : categoryId;
}

function getCurrencySymbol() {
    const settings = JSON.parse(localStorage.getItem('userSettings')) || {};
    const currency = settings.currency || 'EUR';

    const symbols = {
        'EUR': '€',
        'USD': '$',
        'GBP': '£',
        'JPY': '¥',
        'CAD': 'CA$'
    };

    return symbols[currency] || '€';
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// ===== FONCTIONS DE MODALE =====
function openModal(modal) {
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    modal.classList.remove('show');
    document.body.style.overflow = 'auto';
}

// ===== CHARGEMENT DES PARAMÈTRES =====
function loadUserSettings() {
    const settings = JSON.parse(localStorage.getItem('userSettings')) || {};

    // Profil
    document.getElementById('username').value = settings.username || '';
    document.getElementById('email').value = settings.email || '';
    document.getElementById('currency').value = settings.currency || 'EUR';
    document.getElementById('language').value = settings.language || 'fr';

    // Préférences
    document.getElementById('start-page').value = settings.startPage || 'dashboard';
    document.getElementById('date-format').value = settings.dateFormat || 'dd/mm/yyyy';
    document.getElementById('decimal-separator').value = settings.decimalSeparator || ',';
    document.getElementById('animations').checked = settings.animations !== false;
    document.getElementById('confirm-deletion').checked = settings.confirmDeletion !== false;

    // Notifications
    document.getElementById('low-balance-alert').checked = settings.lowBalanceAlert || false;
    document.getElementById('low-balance-amount').value = settings.lowBalanceAmount || 100;
    document.getElementById('high-expense-alert').checked = settings.highExpenseAlert || false;
    document.getElementById('high-expense-amount').value = settings.highExpenseAmount || 500;
    document.getElementById('monthly-summary').checked = settings.monthlySummary || false;
    document.getElementById('budget-reminders').checked = settings.budgetReminders || false;
    document.getElementById('notification-frequency').value = settings.notificationFrequency || 'immediate';

    // Sécurité
    document.getElementById('two-factor').checked = settings.twoFactor || false;
    document.getElementById('session-timeout').checked = settings.sessionTimeout !== false;
    document.getElementById('timeout-duration').value = settings.timeoutDuration || 30;

    // Mise à jour UI
    updateCurrencySymbols();
    updateThemeButtons(settings.theme || 'system');

    currentSettings = settings;
}

// ===== SAUVEGARDE DES PARAMÈTRES =====
function saveSettings() {
    const settings = {
        // Profil
        username: document.getElementById('username').value,
        email: document.getElementById('email').value,
        currency: document.getElementById('currency').value,
        language: document.getElementById('language').value,

        // Préférences
        startPage: document.getElementById('start-page').value,
        dateFormat: document.getElementById('date-format').value,
        decimalSeparator: document.getElementById('decimal-separator').value,
        animations: document.getElementById('animations').checked,
        confirmDeletion: document.getElementById('confirm-deletion').checked,
        theme: currentSettings.theme || 'system',

        // Notifications
        lowBalanceAlert: document.getElementById('low-balance-alert').checked,
        lowBalanceAmount: document.getElementById('low-balance-amount').value,
        highExpenseAlert: document.getElementById('high-expense-alert').checked,
        highExpenseAmount: document.getElementById('high-expense-amount').value,
        monthlySummary: document.getElementById('monthly-summary').checked,
        budgetReminders: document.getElementById('budget-reminders').checked,
        notificationFrequency: document.getElementById('notification-frequency').value,

        // Sécurité
        twoFactor: document.getElementById('two-factor').checked,
        sessionTimeout: document.getElementById('session-timeout').checked,
        timeoutDuration: document.getElementById('timeout-duration').value
    };

    localStorage.setItem('userSettings', JSON.stringify(settings));
    showToast('Paramètres sauvegardés !', 'success');
    currentSettings = settings;
}

// ===== GESTION DES THÈMES =====
function changeTheme(theme) {
    document.body.className = `theme-${theme}`;
    currentSettings.theme = theme;
    saveSettings();
    updateThemeButtons(theme);
}

function updateThemeButtons(activeTheme) {
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === activeTheme);
    });
}

// ===== NAVIGATION ENTRE SECTIONS =====
function setupSettingsNavigation() {
    const links = document.querySelectorAll('.settings-link');
    const sections = document.querySelectorAll('.settings-section');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            // Désactiver tous les liens et sections
            links.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // Activer le lien et la section sélectionnés
            link.classList.add('active');
            const targetId = link.getAttribute('href').substring(1);
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// ===== GESTION DU PROFIL =====
function setupProfileForm() {
    // Chargement de la photo de profil
    const profilePicUpload = document.getElementById('profile-pic-upload');
    const profilePicPreview = document.getElementById('profile-pic-preview');

    if (profilePicUpload && profilePicPreview) {
        profilePicUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    profilePicPreview.src = event.target.result;
                    currentSettings.profilePic = event.target.result;
                    saveSettings();
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Enregistrement du profil
    const saveProfileBtn = document.getElementById('save-profile');
    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', saveSettings);
    }

    // Annulation des modifications
    const cancelProfileBtn = document.getElementById('cancel-profile');
    if (cancelProfileBtn) {
        cancelProfileBtn.addEventListener('click', () => {
            loadUserSettings();
            showToast('Modifications annulées', 'info');
        });
    }
}

// ===== GESTION DES PRÉFÉRENCES =====
function setupPreferences() {
    // Sélecteur de thème
    const themeBtns = document.querySelectorAll('.theme-btn');
    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            changeTheme(btn.dataset.theme);
        });
    });

    // Enregistrement des préférences
    const savePreferencesBtn = document.getElementById('save-preferences');
    if (savePreferencesBtn) {
        savePreferencesBtn.addEventListener('click', saveSettings);
    }
}

// ===== GESTION DES NOTIFICATIONS =====
function setupNotifications() {
    // Mettre à jour les symboles de devise
    updateCurrencySymbols();

    // Enregistrement des notifications
    const saveNotificationsBtn = document.getElementById('save-notifications');
    if (saveNotificationsBtn) {
        saveNotificationsBtn.addEventListener('click', saveSettings);
    }

    // Changement de devise
    const currencySelect = document.getElementById('currency');
    if (currencySelect) {
        currencySelect.addEventListener('change', updateCurrencySymbols);
    }
}

function updateCurrencySymbols() {
    const currency = document.getElementById('currency').value;
    const symbol = getCurrencySymbol();

    document.querySelectorAll('.currency-symbol').forEach(el => {
        el.textContent = symbol;
    });
}

// ===== GESTION DE LA SÉCURITÉ =====
function setupSecurity() {
    // Force du mot de passe
    const passwordInput = document.getElementById('new-password');
    const strengthBar = document.getElementById('password-strength');
    const strengthText = document.getElementById('password-strength-text');

    if (passwordInput && strengthBar && strengthText) {
        passwordInput.addEventListener('input', () => {
            const password = passwordInput.value;
            const strength = calculatePasswordStrength(password);

            strengthBar.style.width = `${strength.score * 25}%`;
            strengthBar.style.backgroundColor = strength.color;
            strengthText.textContent = strength.text;
            strengthText.style.color = strength.color;
        });
    }

    // Confirmation du mot de passe
    const confirmPasswordInput = document.getElementById('confirm-password');
    if (confirmPasswordInput && passwordInput) {
        confirmPasswordInput.addEventListener('input', () => {
            if (confirmPasswordInput.value && passwordInput.value !== confirmPasswordInput.value) {
                confirmPasswordInput.setCustomValidity("Les mots de passe ne correspondent pas");
            } else {
                confirmPasswordInput.setCustomValidity("");
            }
        });
    }

    // Enregistrement des paramètres de sécurité
    const saveSecurityBtn = document.getElementById('save-security');
    if (saveSecurityBtn) {
        saveSecurityBtn.addEventListener('click', () => {
            const currentPassword = document.getElementById('current-password').value;
            const newPassword = passwordInput ? passwordInput.value : '';
            const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : '';

            if (currentPassword && !verifyCurrentPassword(currentPassword)) {
                showToast('Mot de passe actuel incorrect', 'error');
                return;
            }

            if (newPassword && newPassword !== confirmPassword) {
                showToast('Les mots de passe ne correspondent pas', 'error');
                return;
            }

            saveSettings();
            showToast('Paramètres de sécurité enregistrés', 'success');

            // Réinitialiser les champs
            if (document.getElementById('current-password')) {
                document.getElementById('current-password').value = '';
            }
            if (passwordInput) passwordInput.value = '';
            if (confirmPasswordInput) confirmPasswordInput.value = '';
            if (strengthBar) strengthBar.style.width = '0';
            if (strengthText) strengthText.textContent = 'Faible';
        });
    }
}

function calculatePasswordStrength(password) {
    let score = 0;
    let text = 'Faible';
    let color = '#f44336';

    if (!password) return { score, text, color };

    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) {
        text = 'Faible';
        color = '#f44336';
    } else if (score <= 4) {
        text = 'Moyen';
        color = '#ff9800';
    } else {
        text = 'Fort';
        color = '#4caf50';
    }

    return { score, text, color };
}

function verifyCurrentPassword(password) {
    const settings = JSON.parse(localStorage.getItem('userSettings')) || {};
    return settings.password === password;
}

// ===== GESTION DES DONNÉES =====
function setupDataManagement() {
    // Sélecteur de période pour l'export
    setupExportRangeSelector();

    // Export des données
    const exportBtn = document.getElementById('export-data');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            const format = document.getElementById('export-format').value;
            const range = document.getElementById('export-range').value;
            let startDate, endDate;

            if (range === 'custom') {
                startDate = document.getElementById('export-start').value;
                endDate = document.getElementById('export-end').value;

                if (!startDate || !endDate) {
                    showToast('Veuillez sélectionner une période valide', 'error');
                    return;
                }
            }

            exportData(format, range, startDate, endDate);
        });
    }

    // Import des données
    const importBtn = document.getElementById('import-data');
    if (importBtn) {
        importBtn.addEventListener('click', () => {
            const fileInput = document.getElementById('import-file');
            const file = fileInput.files[0];

            if (!file) {
                showToast('Veuillez sélectionner un fichier', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target.result;
                    showImportPreview(content, file.name);
                } catch (error) {
                    showToast('Erreur lors de la lecture du fichier', 'error');
                }
            };

            if (file.name.endsWith('.json')) {
                reader.readAsText(file);
            } else if (file.name.endsWith('.csv')) {
                reader.readAsText(file);
            } else {
                showToast('Format de fichier non supporté', 'error');
            }
        });
    }

    // Confirmation de réinitialisation
    setupResetConfirmation();
}

function setupExportRangeSelector() {
    const rangeSelect = document.getElementById('export-range');
    const customRange = document.querySelector('.custom-range');

    if (rangeSelect && customRange) {
        rangeSelect.addEventListener('change', () => {
            customRange.style.display = rangeSelect.value === 'custom' ? 'flex' : 'none';
        });
    }
}

function exportData(format, range, startDate, endDate) {
    let data = {};
    let filename = `cashflow-export-${new Date().toISOString().split('T')[0]}`;

    if (range === 'all') {
        data = {
            accounts: JSON.parse(localStorage.getItem('accounts')) || [],
            transactions: getAllTransactions(),
            settings: currentSettings
        };
    } else {
        const { start, end } = getExportDateRange(range, startDate, endDate);
        data = {
            accounts: JSON.parse(localStorage.getItem('accounts')) || [],
            transactions: getTransactionsInDateRange(start, end),
            settings: currentSettings
        };
        filename += `-${start}-${end}`;
    }

    let content, mimeType;
    if (format === 'json') {
        content = JSON.stringify(data, null, 2);
        mimeType = 'application/json';
        filename += '.json';
    } else {
        content = convertToCSV(data);
        mimeType = 'text/csv';
        filename += format === 'excel' ? '.csv' : `.${format}`;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`Données exportées au format ${format.toUpperCase()}`, 'success');
}

function getExportDateRange(range, startDate, endDate) {
    const today = new Date();
    let start, end;

    switch (range) {
        case 'year':
            start = new Date(today.getFullYear(), 0, 1);
            end = today;
            break;
        case 'month':
            start = new Date(today.getFullYear(), today.getMonth(), 1);
            end = today;
            break;
        case 'custom':
            start = new Date(startDate);
            end = new Date(endDate);
            break;
        default:
            start = new Date(0);
            end = today;
    }

    return {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0]
    };
}

function getAllTransactions() {
    const accounts = JSON.parse(localStorage.getItem('accounts')) || [];
    let allTransactions = [];

    accounts.forEach(account => {
        if (account.transactions) {
            allTransactions = allTransactions.concat(account.transactions.map(t => ({
                ...t,
                accountId: account.id,
                accountName: account.name
            })));
        }
    });

    return allTransactions;
}

function getTransactionsInDateRange(start, end) {
    const allTransactions = getAllTransactions();
    const startDate = new Date(start);
    const endDate = new Date(end);

    return allTransactions.filter(transaction => {
        const transactionDate = new Date(transaction.date);
        return transactionDate >= startDate && transactionDate <= endDate;
    });
}

function convertToCSV(data) {
    const headers = [
        'Type', 'Date', 'Montant', 'Catégorie', 'Compte',
        'Description', 'Récurrent', 'Fréquence', 'Fin'
    ];

    let rows = [];
    data.transactions.forEach(transaction => {
        rows.push([
            transaction.type,
            transaction.date,
            transaction.amount,
            getCategoryName(transaction.categoryId, transaction.type),
            transaction.accountName,
            transaction.description || '',
            transaction.recurring || 'Non',
            transaction.frequency || '',
            transaction.endDate || ''
        ]);
    });

    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(field => {
            if (typeof field === 'string' && field.includes(',')) {
                return `"${field}"`;
            }
            return field;
        }).join(',') + '\n';
    });

    return csv;
}

function setupResetConfirmation() {
    const resetBtn = document.getElementById('reset-data');
    const confirmInput = document.getElementById('reset-confirm');
    const confirmModal = document.getElementById('confirm-reset-modal');
    const confirmResetBtn = document.getElementById('confirm-reset');

    if (resetBtn && confirmInput) {
        confirmInput.addEventListener('input', () => {
            resetBtn.disabled = confirmInput.value !== 'CONFIRMER';
        });
    }

    if (resetBtn && confirmModal) {
        resetBtn.addEventListener('click', () => {
            if (!resetBtn.disabled) {
                openModal(confirmModal);
            }
        });
    }

    if (confirmResetBtn) {
        confirmResetBtn.addEventListener('click', () => {
            localStorage.clear();
            showToast('Toutes les données ont été réinitialisées', 'success');
            closeModal(confirmModal);
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        });
    }
}

function setupImportPreview() {
    const confirmImportBtn = document.getElementById('confirm-import');
    const importModal = document.getElementById('import-preview-modal');

    if (confirmImportBtn) {
        confirmImportBtn.addEventListener('click', () => {
            const mergeData = document.getElementById('merge-data').checked;
            const previewContent = document.getElementById('import-preview-content');
            const data = JSON.parse(previewContent.dataset.importData);

            importData(data, mergeData);
            closeModal(importModal);
        });
    }
}

function showImportPreview(content, filename) {
    const importModal = document.getElementById('import-preview-modal');
    const previewContent = document.getElementById('import-preview-content');

    try {
        let data;
        if (filename.endsWith('.json')) {
            data = JSON.parse(content);
        } else if (filename.endsWith('.csv')) {
            data = parseCSV(content);
        } else {
            showToast('Format de fichier non supporté', 'error');
            return;
        }

        if (!data.accounts && !data.transactions) {
            showToast('Fichier invalide: structure non reconnue', 'error');
            return;
        }

        previewContent.innerHTML = `
            <div class="import-preview">
                <h4>Fichier: ${filename}</h4>
                <div class="import-stats">
                    <div class="stat">
                        <i class="fas fa-university"></i>
                        <span>${data.accounts ? data.accounts.length : 0} comptes</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-exchange-alt"></i>
                        <span>${data.transactions ? data.transactions.length : 0} transactions</span>
                    </div>
                </div>

                <div class="import-options">
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="merge-data" checked>
                            <span>Fusionner avec les données existantes</span>
                        </label>
                    </div>
                </div>

                <div class="import-sample">
                    <h5>Aperçu des transactions (5 premières)</h5>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Montant</th>
                                    <th>Catégorie</th>
                                    <th>Compte</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${data.transactions.slice(0, 5).map(transaction => `
                                    <tr>
                                        <td>${transaction.date}</td>
                                        <td>${transaction.amount} ${getCurrencySymbol()}</td>
                                        <td>${getCategoryName(transaction.categoryId, transaction.type)}</td>
                                        <td>${transaction.accountName || transaction.accountId}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        previewContent.dataset.importData = JSON.stringify(data);
        openModal(importModal);
    } catch (error) {
        showToast('Erreur lors de l\'analyse du fichier', 'error');
        console.error(error);
    }
}

function parseCSV(csv) {
    const lines = csv.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));

    const data = {
        accounts: [],
        transactions: []
    };

    const typeIndex = headers.indexOf('Type');
    const dateIndex = headers.indexOf('Date');
    const amountIndex = headers.indexOf('Montant');
    const categoryIndex = headers.indexOf('Catégorie');
    const accountIndex = headers.indexOf('Compte');
    const descriptionIndex = headers.indexOf('Description');
    const recurringIndex = headers.indexOf('Récurrent');
    const frequencyIndex = headers.indexOf('Fréquence');
    const endDateIndex = headers.indexOf('Fin');

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const transaction = {
            id: generateId(),
            type: values[typeIndex],
            date: values[dateIndex],
            amount: parseFloat(values[amountIndex]),
            categoryId: values[categoryIndex],
            accountId: values[accountIndex] || 'imported',
            accountName: values[accountIndex] || 'Compte importé',
            description: values[descriptionIndex] || '',
            recurring: values[recurringIndex] === 'Oui',
            frequency: values[frequencyIndex] || null,
            endDate: values[endDateIndex] || null
        };

        data.transactions.push(transaction);
    }

    return data;
}

function importData(data, merge) {
    if (merge) {
        const existingAccounts = JSON.parse(localStorage.getItem('accounts')) || [];
        const existingSettings = currentSettings;

        data.accounts.forEach(newAccount => {
            const existingAccountIndex = existingAccounts.findIndex(a => a.id === newAccount.id);
            if (existingAccountIndex >= 0) {
                const existingTransactions = existingAccounts[existingAccountIndex].transactions || [];
                newAccount.transactions = [...existingTransactions, ...(newAccount.transactions || [])];
                existingAccounts[existingAccountIndex] = newAccount;
            } else {
                existingAccounts.push(newAccount);
            }
        });

        localStorage.setItem('accounts', JSON.stringify(existingAccounts));
        localStorage.setItem('userSettings', JSON.stringify({
            ...existingSettings,
            ...data.settings
        }));
    } else {
        if (data.accounts) {
            localStorage.setItem('accounts', JSON.stringify(data.accounts));
        }
        if (data.settings) {
            localStorage.setItem('userSettings', JSON.stringify(data.settings));
        }
    }

    showToast('Données importées avec succès', 'success');
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

// ===== INITIALISATION DE LA PAGE =====
document.addEventListener('DOMContentLoaded', () => {
    // Fermer les modales avec le bouton X ou en cliquant à l'extérieur
    document.querySelectorAll('.close-modal').forEach(button => {
        button.addEventListener('click', () => {
            const modal = button.closest('.modal');
            closeModal(modal);
        });
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal);
            }
        });
    });

    // Initialisation des différentes sections
    loadUserSettings();
    setupSettingsNavigation();
    setupProfileForm();
    setupPreferences();
    setupNotifications();
    setupSecurity();
    setupDataManagement();
});

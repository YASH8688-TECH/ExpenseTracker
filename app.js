// State
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
const monthlyBudget = 50000; // Example budget

// DOM Elements
const balanceEl = document.getElementById('totalBalance');
const incomeEl = document.getElementById('totalIncome');
const expenseEl = document.getElementById('totalExpense');
const listEl = document.getElementById('transactionList');
const formEl = document.getElementById('transactionForm');
const progressBarEl = document.getElementById('progressBar');
const budgetPctEl = document.getElementById('budgetPercentage');
const budgetWarningEl = document.getElementById('budgetWarning');
const filterCategoryEl = document.getElementById('filterCategory');
const searchInput = document.getElementById('searchInput');
const darkModeToggle = document.getElementById('darkModeToggle');

// Chart instance
let expenseChart;

// Category Icons Mapping
const categoryIcons = {
    'Food': '🍔',
    'Travel': '🚗',
    'Shopping': '🛍️',
    'Bills': '🧾',
    'Entertainment': '🎬',
    'Health': '💊',
    'Salary': '💰',
    'Other': '✨'
};

// Application Initialization
function init() {
    // Set default date to today
    document.getElementById('date').valueAsDate = new Date();

    // Check dark mode preference
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        darkModeToggle.innerHTML = '<i class="ph-fill ph-sun"></i>';
    }

    updateDOM();
    initChart();
}

// Format Currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

// Generate ID
function generateID() {
    return Math.floor(Math.random() * 100000000).toString();
}

// Update DOM
function updateDOM() {
    // Calculate totals
    const amounts = transactions.map(t => t.type === 'income' ? t.amount : -t.amount);
    const total = amounts.reduce((acc, item) => (acc += item), 0);

    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);

    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);

    // Update Text
    balanceEl.innerText = formatCurrency(total);
    incomeEl.innerText = formatCurrency(income);
    expenseEl.innerText = formatCurrency(expense);

    // Update Progress Bar
    const percentUsed = Math.min((expense / monthlyBudget) * 100, 100);
    progressBarEl.style.width = `${percentUsed}%`;
    budgetPctEl.innerText = `${percentUsed.toFixed(1)}%`;

    if (percentUsed > 80) {
        progressBarEl.style.background = '#ef4444'; // turn red if almost over budget
    } else {
        progressBarEl.style.background = 'white';
    }

    // Warning validation
    if (expense > income && income > 0) {
        budgetWarningEl.classList.remove('hidden');
    } else {
        budgetWarningEl.classList.add('hidden');
    }

    // Filters
    const searchTerm = searchInput.value.toLowerCase();
    const filterCat = filterCategoryEl.value;

    const filteredTransactions = transactions.filter(t => {
        const matchSearch = t.notes.toLowerCase().includes(searchTerm) || t.category.toLowerCase().includes(searchTerm);
        const matchCat = filterCat === 'All' || t.category === filterCat;
        return matchSearch && matchCat;
    });

    renderTransactionsList(filteredTransactions);

    // Update Chart
    if (expenseChart) {
        updateChartData();
    }
}

// Render Transactions List
function renderTransactionsList(list) {
    listEl.innerHTML = '';

    if (list.length === 0) {
        listEl.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-receipt"></i>
                <p>No transactions found</p>
            </div>
        `;
        return;
    }

    // Sort by date descending
    list.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(transaction => {
        const sign = transaction.type === 'income' ? '+' : '-';
        const colorClass = transaction.type === 'income' ? 'text-success' : 'text-danger';

        const item = document.createElement('div');
        item.classList.add('transaction-item');
        item.innerHTML = `
            <div class="tx-left">
                <div class="tx-icon">
                    ${categoryIcons[transaction.category] || '✨'}
                </div>
                <div class="tx-details">
                    <h4>${transaction.category}</h4>
                    <p>${transaction.notes || 'No description'}</p>
                </div>
            </div>
            <div class="tx-right">
                <div>
                    <span class="tx-amount ${colorClass}">${sign}${formatCurrency(transaction.amount)}</span>
                    <span class="tx-date">${new Date(transaction.date).toLocaleDateString()}</span>
                </div>
                <div class="tx-actions">
                    <button class="btn-icon-sm edit" onclick="editTransaction('${transaction.id}')" title="Edit">
                        <i class="ph ph-pencil-simple"></i>
                    </button>
                    <button class="btn-icon-sm delete" onclick="deleteTransaction('${transaction.id}')" title="Delete">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            </div>
        `;
        listEl.appendChild(item);
    });
}

// Add Transaction
formEl.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = +document.getElementById('amount').value;
    const date = document.getElementById('date').value;
    const category = document.getElementById('category').value;
    const notes = document.getElementById('notes').value;

    if (amount <= 0 || !date || !category) {
        alert('Please enter valid details.');
        return;
    }

    const transaction = {
        id: generateID(),
        type,
        amount,
        date,
        category,
        notes
    };

    transactions.push(transaction);
    updateLocalStorage();
    updateDOM();

    // Reset form mostly
    document.getElementById('amount').value = '';
    document.getElementById('notes').value = '';
});

// Delete Transaction
function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        updateLocalStorage();
        updateDOM();
    }
}

// Edit Transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    // Populate form
    document.getElementById(`type${transaction.type === 'income' ? 'Income' : 'Expense'}`).checked = true;
    document.getElementById('amount').value = transaction.amount;
    document.getElementById('date').value = transaction.date;
    document.getElementById('category').value = transaction.category;
    document.getElementById('notes').value = transaction.notes;

    // Remove the old transaction so saving it acts as an update
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    updateDOM();

    // Scroll to form
    document.getElementById('transactionForm').scrollIntoView({ behavior: 'smooth' });
}

// Update Local Storage
function updateLocalStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Filters & Search Events
searchInput.addEventListener('input', updateDOM);
filterCategoryEl.addEventListener('change', updateDOM);

// Dark Mode Toggle
darkModeToggle.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        darkModeToggle.innerHTML = '<i class="ph ph-moon"></i>';
        localStorage.setItem('theme', 'light');
    } else {
        document.body.setAttribute('data-theme', 'dark');
        darkModeToggle.innerHTML = '<i class="ph-fill ph-sun"></i>';
        localStorage.setItem('theme', 'dark');
    }

    // Redraw chart with new theme colors
    if (expenseChart) {
        expenseChart.destroy();
        initChart();
    }
});

// Chart.js Setup
function initChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');

    // Theme aware text color
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#64748b';

    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: getChartData(),
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: textColor, font: { family: 'Inter', size: 13 } }
                },
                tooltip: {
                    backgroundColor: isDark ? '#1e293b' : 'white',
                    titleColor: isDark ? '#f8fafc' : '#1e293b',
                    bodyColor: isDark ? '#cbd5e1' : '#64748b',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderWidth: 1,
                    padding: 12,
                    boxPadding: 6,
                    usePointStyle: true,
                }
            }
        }
    });
}

function updateChartData() {
    expenseChart.data = getChartData();
    expenseChart.update();
}

function getChartData() {
    const expenseTxs = transactions.filter(t => t.type === 'expense');

    const categoryTotals = {};
    expenseTxs.forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    // Fixed colors for categories
    const colors = [
        '#6366f1', // Indigo
        '#ef4444', // Red
        '#f59e0b', // Amber
        '#10b981', // Emerald
        '#8b5cf6', // Violet
        '#ec4899', // Pink
        '#06b6d4', // Cyan
        '#64748b'  // Slate
    ];

    if (labels.length === 0) {
        return {
            labels: ['No Expenses'],
            datasets: [{
                data: [1],
                backgroundColor: ['#e2e8f0'],
                borderWidth: 0
            }]
        };
    }

    return {
        labels: labels,
        datasets: [{
            data: data,
            backgroundColor: colors.slice(0, labels.length),
            borderWidth: 0,
            hoverOffset: 4
        }]
    };
}

// Init run
init();

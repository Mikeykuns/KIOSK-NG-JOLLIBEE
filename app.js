// Paste your Google Apps Script Web App URL here
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwTg1CGBhtX33ZBErNn70Kx2rZxSgTiZgFXLKoxszEezvzztT5w5nyJM5q26GMBv1QA/exec';

let items = [];
let activeTab = 'calculators';

// Show a loading state while fetching data
function initializeApp() {
    const grid = document.getElementById('inventory-grid');
    grid.innerHTML = '<p style="text-align:center; width:100%; grid-column: 1 / -1;">Loading live inventory...</p>';
    
    // Fetch data from Google Sheets
    fetch(SCRIPT_URL, { redirect: 'follow' })
        .then(response => response.json())
        .then(data => {
            items = data;
            loadItems();
        })
        .catch(error => {
            console.error('Error fetching inventory:', error);
            grid.innerHTML = '<p style="text-align:center; color:red;">Failed to load inventory. Please refresh.</p>';
        });
}

function changeScreen(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    window.scrollTo(0, 0);
}

function switchCategory(targetCat) {
    activeTab = targetCat;
    document.getElementById('tab-calculators').classList.toggle('active', targetCat === 'calculators');
    document.getElementById('tab-drafting').classList.toggle('active', targetCat === 'drafting');
    loadItems();
}

// Function to handle borrowing and updating the Google Sheet
function borrowItem(itemName, buttonElement) {
    // Visually disable the button so they don't click twice
    const originalText = buttonElement.innerText;
    buttonElement.innerText = "Processing...";
    buttonElement.classList.add('btn-disabled');

    // Tell the Google Sheet to lower the stock
    fetch(`${SCRIPT_URL}?action=borrow&name=${encodeURIComponent(itemName)}`)
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                // Update local array so UI changes instantly
                let itemIndex = items.findIndex(i => i.name === itemName);
                if(itemIndex !== -1) items[itemIndex].stock -= 1;
                
                loadItems();
                changeScreen('rules-view');
            } else {
                alert("Sorry, this item was just checked out by someone else!");
                initializeApp(); // Reload fresh data
            }
        })
        .catch(error => {
            console.error('Error borrowing:', error);
            buttonElement.innerText = originalText;
            buttonElement.classList.remove('btn-disabled');
            alert("Connection error. Please try again.");
        });
}

function loadItems() {
    const grid = document.getElementById('inventory-grid');
    grid.innerHTML = ''; 
    
    const list = items.filter(i => i.category === activeTab);
    
    list.forEach(i => {
        const outOfStock = i.stock <= 0;
        const card = document.createElement('div');
        card.className = `card ${outOfStock ? 'out-of-stock' : ''}`;
        
        let graphic = '';
        if (i.img && i.img.trim() !== "") {
            graphic = `<img src="${i.img}" alt="${i.name}">`;
        } else {
            let svg = i.type === 'calc'
                ? `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/></svg>`
                : `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 22L22 2H2V22Z"/><path d="M6 18L18 6H6V18Z" stroke-dasharray="2 2"/></svg>`;
            
            graphic = `<div class="fallback-svg-box">${svg}<p class="fallback-label">Image Pending</p></div>`;
        }

        card.innerHTML = `
            <div>
                <div class="img-container">${graphic}</div>
                <div class="item-name">${i.name}</div>
                <span class="badge ${outOfStock ? 'badge-unavailable' : 'badge-available'}">
                    ${outOfStock ? 'Out of Stock' : `Available (${i.stock})`}
                </span>
            </div>
            <button onclick="${outOfStock ? '' : `borrowItem('${i.name}', this)`}" class="btn ${outOfStock ? 'btn-disabled' : ''}">
                ${outOfStock ? 'Unavailable' : 'Borrow Now'}
            </button>
        `;
        grid.appendChild(card);
    });
}

// Start the app by fetching from Google Sheets
initializeApp();
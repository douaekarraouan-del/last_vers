// Cart array to store items
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Get DOM elements
const cartCount = document.getElementById('cart-count');
const cartItems = document.getElementById('cart-items');
const cartTotal = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');
const checkoutForm = document.getElementById('checkout-form');
const productGrid = document.getElementById('product-grid');
const searchInput = document.getElementById('search');
const categoryFilter = document.getElementById('category-filter');
const cancelCheckout = document.getElementById('cancel-checkout');

// Preload images for better user experience
function preloadImages() {
    const images = [
        'redroses.png',
        'tulips.png',
        'Potted_Orchid.png',
        'snake_plant.png',
        'mixed.png',
        'lilly.png',
        'lily_peace.png',
        'sunFlower.png',
        'carnation.png'
    ];
    
    images.forEach(src => {
        const img = new Image();
        img.src = src;
    });
}

// Event listeners for "Add to Cart" buttons
document.querySelectorAll('.add-to-cart').forEach(button => {
    button.addEventListener('click', addToCart);
});

// Search and filter listeners
searchInput.addEventListener('input', filterProducts);
categoryFilter.addEventListener('change', filterProducts);

function addToCart(event) {
    const button = event.target;
    const card = button.closest('.product-card');
    const id = button.dataset.id;
    const name = button.dataset.name;
    const price = parseFloat(button.dataset.price);
    const originalPrice = parseFloat(button.dataset.originalPrice || price);
    const isDiscount = button.dataset.discount === 'true';

    // Get selected color and size
    const color = card.querySelector('.color-select').value;
    const size = card.querySelector('.size-select').value;

    // Check stock
    const stockElement = card.querySelector('.stock-count');
    const stock = parseInt(stockElement.dataset.stock);
    
    if (stock <= 0) {
        alert('Out of stock!');
        updateStockDisplay(stockElement, stock);
        return;
    }

    // Check if item already in cart (same id, color, size)
    const existingItem = cart.find(item => item.id == id && item.color == color && item.size == size);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ 
            id, 
            name, 
            price, 
            originalPrice, 
            isDiscount, 
            quantity: 1, 
            color, 
            size,
            image: card.querySelector('img').src.split('/').pop() // Get image filename
        });
    }

    // Reduce stock
    const newStock = stock - 1;
    stockElement.dataset.stock = newStock;
    updateStockDisplay(stockElement, newStock);

    saveCart();
    updateCart();
}

function updateStockDisplay(stockElement, stock) {
    stockElement.textContent = stock;
    
    // Update stock color based on availability
    stockElement.parentElement.classList.remove('low', 'out');
    if (stock <= 0) {
        stockElement.parentElement.classList.add('out');
    } else if (stock <= 5) {
        stockElement.parentElement.classList.add('low');
    }
    
    // Disable add to cart button if out of stock
    const card = stockElement.closest('.product-card');
    const addButton = card.querySelector('.add-to-cart');
    if (stock <= 0) {
        addButton.disabled = true;
        addButton.textContent = 'Out of Stock';
    } else if (stock <= 5) {
        addButton.textContent = `Add to Cart (Low Stock: ${stock})`;
    } else {
        addButton.disabled = false;
        addButton.textContent = 'Add to Cart';
    }
}

function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase();
    const category = categoryFilter.value;

    Array.from(productGrid.children).forEach(card => {
        const name = card.dataset.name.toLowerCase();
        const cat = card.dataset.category;
        const description = card.querySelector('.description').textContent.toLowerCase();

        const matchesSearch = name.includes(searchTerm) || description.includes(searchTerm);
        const matchesCategory = category === 'all' || cat === category;

        if (matchesSearch && matchesCategory) {
            card.classList.remove('hidden');
        } else {
            card.classList.add('hidden');
        }
    });
}

function updateCart() {
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;

    // Update cart items display
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p>Your cart is empty. Add some flowers!</p>';
    } else {
        cart.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.classList.add('cart-item');
            const subtotal = (item.price * item.quantity).toFixed(2);
            
            // Create a mini image for cart items if available
            const imageHtml = item.image ? 
                `<img src="${item.image}" alt="${item.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; margin-right: 10px;">` : 
                '';
            
            itemDiv.innerHTML = `
                <div style="display: flex; align-items: center;">
                    ${imageHtml}
                    <div>
                        <strong>${item.name}</strong><br>
                        <small>${item.color}, ${item.size}</small><br>
                        <span class="quantity">Quantity: ${item.quantity}</span>
                    </div>
                </div>
                <div class="cart-item-controls">
                    <span style="font-weight: bold;">$${subtotal}</span>
                    <button class="quantity-btn" onclick="changeQuantity(${index}, -1)">-</button>
                    <button class="quantity-btn" onclick="changeQuantity(${index}, 1)">+</button>
                    <button class="remove-btn" onclick="removeItem(${index})">Remove</button>
                </div>
            `;
            cartItems.appendChild(itemDiv);
        });
    }

    // Update total (with discounts already applied in price)
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = total.toFixed(2);

    saveCart();
}

function changeQuantity(index, delta) {
    if (cart[index].quantity + delta > 0) {
        cart[index].quantity += delta;
        
        // Update stock in product display when removing items from cart
        if (delta < 0) {
            const item = cart[index];
            const productCard = document.querySelector(`.product-card [data-id="${item.id}"]`);
            if (productCard) {
                const card = productCard.closest('.product-card');
                const colorSelect = card.querySelector('.color-select');
                const sizeSelect = card.querySelector('.size-select');
                
                // Only update stock if color and size match
                if (colorSelect.value === item.color && sizeSelect.value === item.size) {
                    const stockElement = card.querySelector('.stock-count');
                    const currentStock = parseInt(stockElement.dataset.stock);
                    const newStock = currentStock + 1;
                    stockElement.dataset.stock = newStock;
                    updateStockDisplay(stockElement, newStock);
                }
            }
        }
        
        updateCart();
    }
}

function removeItem(index) {
    const item = cart[index];
    
    // Return stock when item is removed from cart
    const productCard = document.querySelector(`.product-card [data-id="${item.id}"]`);
    if (productCard) {
        const card = productCard.closest('.product-card');
        const stockElement = card.querySelector('.stock-count');
        const currentStock = parseInt(stockElement.dataset.stock);
        const newStock = currentStock + item.quantity;
        stockElement.dataset.stock = newStock;
        updateStockDisplay(stockElement, newStock);
    }
    
    cart.splice(index, 1);
    updateCart();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Checkout functionality
checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    checkoutForm.style.display = 'block';
    checkoutBtn.style.display = 'none';
});

checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = checkoutForm.querySelector('input[type="text"]').value;
    const email = checkoutForm.querySelector('input[type="email"]').value;
    const address = checkoutForm.querySelector('textarea').value;
    
    alert(`Purchase confirmed! Thank you, ${name}.\nTotal: $${cartTotal.textContent}\nA confirmation email has been sent to ${email}.\nYour order will be shipped to: ${address}\n\nCart cleared.`);
    
    cart = [];
    updateCart();
    checkoutForm.reset();
    checkoutForm.style.display = 'none';
    checkoutBtn.style.display = 'block';
});

cancelCheckout.addEventListener('click', () => {
    checkoutForm.style.display = 'none';
    checkoutBtn.style.display = 'block';
});

// Initialize cart on load and preload images
document.addEventListener('DOMContentLoaded', () => {
    updateCart();
    preloadImages();
    
    // Initialize stock display for all products
    document.querySelectorAll('.stock-count').forEach(stockElement => {
        const stock = parseInt(stockElement.dataset.stock);
        updateStockDisplay(stockElement, stock);
    });
});
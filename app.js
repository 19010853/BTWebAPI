// API Base URL
const API_BASE_URL = 'https://jsonplaceholder.typicode.com/users';

// State management
let users = [];
let filteredUsers = [];
let currentPage = 1;
let itemsPerPage = 5;
let editingUserId = null;

// DOM Elements
const usersTableBody = document.getElementById('usersTableBody');
const searchInput = document.getElementById('searchInput');
const addUserBtn = document.getElementById('addUserBtn');
const userModal = document.getElementById('userModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const userForm = document.getElementById('userForm');
const modalTitle = document.getElementById('modalTitle');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');
const errorMessage = document.getElementById('errorMessage');
const itemsPerPageSelect = document.getElementById('itemsPerPageSelect');

// Initialize the application
async function init() {
    try {
        // Set default items per page in select
        itemsPerPageSelect.value = itemsPerPage.toString();
        await loadUsers();
        setupEventListeners();
    } catch (error) {
        showError('Failed to initialize application: ' + error.message);
    }
}

// Setup event listeners
function setupEventListeners() {
    addUserBtn.addEventListener('click', () => openModal());
    closeModal.addEventListener('click', () => closeModalWindow());
    cancelBtn.addEventListener('click', () => closeModalWindow());
    userForm.addEventListener('submit', handleFormSubmit);
    searchInput.addEventListener('input', handleSearch);
    prevBtn.addEventListener('click', () => changePage(-1));
    nextBtn.addEventListener('click', () => changePage(1));
    itemsPerPageSelect.addEventListener('change', handleItemsPerPageChange);
    
    // Close modal when clicking outside
    const modalBackdrop = document.getElementById('modalBackdrop');
    if (modalBackdrop) {
        modalBackdrop.addEventListener('click', () => closeModalWindow());
    }
    
    window.addEventListener('click', (event) => {
        if (event.target === userModal) {
            closeModalWindow();
        }
    });
}

// Load users from API
async function loadUsers() {
    try {
        showError(''); // Clear any previous errors
        const response = await fetch(API_BASE_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        users = await response.json();
        filteredUsers = [...users];
        currentPage = 1;
        renderUsers();
        updatePagination();
    } catch (error) {
        showError('Failed to load users: ' + error.message);
        console.error('Error loading users:', error);
    }
}

// Render users table
function renderUsers() {
    usersTableBody.innerHTML = '';
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const usersToDisplay = filteredUsers.slice(startIndex, endIndex);
    
    if (usersToDisplay.length === 0) {
        usersTableBody.innerHTML = '<tr><td colspan="5" class="no-data">No users found</td></tr>';
        return;
    }
    
    usersToDisplay.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.phone}</td>
            <td class="actions">
                <button class="btn btn-edit" onclick="editUser(${user.id})">Edit</button>
                <button class="btn btn-delete" onclick="deleteUser(${user.id})">Delete</button>
            </td>
        `;
        usersTableBody.appendChild(row);
    });
}

// Handle search
function handleSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        filteredUsers = [...users];
    } else {
        filteredUsers = users.filter(user => 
            user.name.toLowerCase().includes(searchTerm)
        );
    }
    
    currentPage = 1;
    renderUsers();
    updatePagination();
}

// Pagination
function updatePagination() {
    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;
    
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage >= totalPages || totalPages === 0;
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        renderUsers();
        updatePagination();
    }
}

// Handle items per page change
function handleItemsPerPageChange(event) {
    itemsPerPage = parseInt(event.target.value, 10);
    currentPage = 1; // Reset to first page
    renderUsers();
    updatePagination();
}

// Open modal for add/edit
function openModal(userId = null) {
    editingUserId = userId;
    
    if (userId) {
        modalTitle.textContent = 'Edit User';
        const user = users.find(u => u.id === userId);
        if (user) {
            document.getElementById('userName').value = user.name;
            document.getElementById('userEmail').value = user.email;
            document.getElementById('userPhone').value = user.phone;
            document.getElementById('userUsername').value = user.username || '';
            document.getElementById('userWebsite').value = user.website || '';
        }
    } else {
        modalTitle.textContent = 'Add New User';
        userForm.reset();
    }
    
    userModal.style.display = 'block';
}

// Close modal
function closeModalWindow() {
    userModal.style.display = 'none';
    userForm.reset();
    editingUserId = null;
}

// Handle form submit
async function handleFormSubmit(event) {
    event.preventDefault();
    
    const formData = {
        name: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        phone: document.getElementById('userPhone').value,
        username: document.getElementById('userUsername').value,
        website: document.getElementById('userWebsite').value
    };
    
    try {
        if (editingUserId) {
            await updateUser(editingUserId, formData);
        } else {
            await createUser(formData);
        }
        closeModalWindow();
    } catch (error) {
        showError('Failed to save user: ' + error.message);
        console.error('Error saving user:', error);
    }
}

// Create new user
async function createUser(userData) {
    try {
        showError(''); // Clear any previous errors
        
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const newUser = await response.json();
        
        // Generate a temporary ID for local display (API returns id: 11, but we'll use a higher number)
        newUser.id = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
        
        // Add to local state
        users.push(newUser);
        filteredUsers = [...users];
        
        // Reset search if active
        if (searchInput.value.trim() !== '') {
            searchInput.value = '';
            filteredUsers = [...users];
        }
        
        // Go to last page to show new user
        const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
        currentPage = totalPages;
        
        renderUsers();
        updatePagination();
    } catch (error) {
        throw new Error('Failed to create user: ' + error.message);
    }
}

// Update existing user
async function updateUser(userId, userData) {
    try {
        showError(''); // Clear any previous errors
        
        const response = await fetch(`${API_BASE_URL}/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ ...userData, id: userId })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const updatedUser = await response.json();
        
        // Update local state
        const index = users.findIndex(u => u.id === userId);
        if (index !== -1) {
            users[index] = { ...users[index], ...updatedUser };
            filteredUsers = [...users];
            
            // Maintain search filter if active
            const searchTerm = searchInput.value.toLowerCase().trim();
            if (searchTerm !== '') {
                filteredUsers = users.filter(user => 
                    user.name.toLowerCase().includes(searchTerm)
                );
            }
            
            renderUsers();
            updatePagination();
        }
    } catch (error) {
        throw new Error('Failed to update user: ' + error.message);
    }
}

// Delete user
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) {
        return;
    }
    
    try {
        showError(''); // Clear any previous errors
        
        const response = await fetch(`${API_BASE_URL}/${userId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Remove from local state
        users = users.filter(u => u.id !== userId);
        filteredUsers = filteredUsers.filter(u => u.id !== userId);
        
        // Adjust page if needed
        const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
        if (currentPage > totalPages && totalPages > 0) {
            currentPage = totalPages;
        } else if (totalPages === 0) {
            currentPage = 1;
        }
        
        renderUsers();
        updatePagination();
    } catch (error) {
        showError('Failed to delete user: ' + error.message);
        console.error('Error deleting user:', error);
    }
}

// Edit user (called from onclick in table)
function editUser(userId) {
    openModal(userId);
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = message ? 'block' : 'none';
    
    if (message) {
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);


// Configuration
const API_BASE_URL = window.location.origin;

// DOM Elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');
const loadingOverlay = document.getElementById('loading');
const toastContainer = document.getElementById('toast-container');

// Forms
const addSchoolForm = document.getElementById('add-school-form');
const findSchoolsBtn = document.getElementById('find-schools-btn');
const getLocationBtn = document.getElementById('get-location-btn');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeForms();
    loadSchoolCount();
});

// Navigation functionality
function initializeNavigation() {
    // Mobile menu toggle
    navToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        navToggle.classList.toggle('active');
    });

    // Navigation link clicks
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = link.getAttribute('data-section');
            showSection(targetSection);
            
            // Close mobile menu
            navMenu.classList.remove('active');
            navToggle.classList.remove('active');
        });
    });
}

// Show specific section
function showSection(sectionId) {
    // Hide all sections
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active class from all nav links
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Add active class to corresponding nav link
    const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
}

// Initialize forms
function initializeForms() {
    // Add school form
    if (addSchoolForm) {
        addSchoolForm.addEventListener('submit', handleAddSchool);
    }
    
    // Find schools button
    if (findSchoolsBtn) {
        findSchoolsBtn.addEventListener('click', handleFindSchools);
    }
    
    // Get location button
    if (getLocationBtn) {
        getLocationBtn.addEventListener('click', getCurrentLocation);
    }
}

// Handle add school form submission
async function handleAddSchool(e) {
    e.preventDefault();
    
    const formData = new FormData(addSchoolForm);
    const schoolData = {
        name: formData.get('name').trim(),
        address: formData.get('address').trim(),
        latitude: parseFloat(formData.get('latitude')),
        longitude: parseFloat(formData.get('longitude'))
    };
    
    // Validate form data
    if (!validateSchoolData(schoolData)) {
        return;
    }
    
    try {
        showLoading(true);
        
        const response = await fetch(`${API_BASE_URL}/addSchool`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(schoolData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast('School added successfully!', 'success');
            addSchoolForm.reset();
            showResult('add-result', 'School added successfully!', 'success');
            loadSchoolCount(); // Update counter
        } else {
            throw new Error(result.error || 'Failed to add school');
        }
        
    } catch (error) {
        console.error('Error adding school:', error);
        showToast(error.message, 'error');
        showResult('add-result', error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Validate school data
function validateSchoolData(data) {
    const errors = [];
    
    if (!data.name || data.name.length < 2) {
        errors.push('School name must be at least 2 characters long');
    }
    
    if (!data.address || data.address.length < 5) {
        errors.push('Address must be at least 5 characters long');
    }
    
    if (isNaN(data.latitude) || data.latitude < -90 || data.latitude > 90) {
        errors.push('Latitude must be a number between -90 and 90');
    }
    
    if (isNaN(data.longitude) || data.longitude < -180 || data.longitude > 180) {
        errors.push('Longitude must be a number between -180 and 180');
    }
    
    if (errors.length > 0) {
        showToast(errors.join('. '), 'error');
        showResult('add-result', errors.join('. '), 'error');
        return false;
    }
    
    return true;
}

// Handle find schools
async function handleFindSchools() {
    const latitude = parseFloat(document.getElementById('user-latitude').value);
    const longitude = parseFloat(document.getElementById('user-longitude').value);
    
    if (isNaN(latitude) || isNaN(longitude)) {
        showToast('Please enter valid latitude and longitude', 'error');
        return;
    }
    
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        showToast('Please enter valid coordinate ranges', 'error');
        return;
    }
    
    try {
        showLoading(true);
        
        const response = await fetch(`${API_BASE_URL}/listSchools?latitude=${latitude}&longitude=${longitude}`);
        const result = await response.json();
        
        if (response.ok) {
            displaySchools(result);
            showToast(`Found ${result.totalSchools} schools`, 'success');
        } else {
            throw new Error(result.error || 'Failed to fetch schools');
        }
        
    } catch (error) {
        console.error('Error fetching schools:', error);
        showToast(error.message, 'error');
        showResult('search-result', error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Display schools in grid
function displaySchools(data) {
    const schoolsGrid = document.getElementById('schools-results');
    const searchResult = document.getElementById('search-result');
    
    if (data.schools.length === 0) {
        schoolsGrid.innerHTML = '';
        showResult('search-result', 'No schools found', 'error');
        return;
    }
    
    searchResult.style.display = 'none';
    
    const schoolsHTML = data.schools.map(school => `
        <div class="school-card">
            <div class="school-name">
                <i class="fas fa-school"></i>
                ${escapeHtml(school.name)}
            </div>
            <div class="school-address">
                <i class="fas fa-map-marker-alt"></i>
                ${escapeHtml(school.address)}
            </div>
            <div class="school-distance">
                <i class="fas fa-route"></i>
                ${school.distance} km away
            </div>
            <div class="school-coordinates">
                <span><i class="fas fa-globe"></i> Lat: ${school.latitude}</span>
                <span><i class="fas fa-globe"></i> Lng: ${school.longitude}</span>
            </div>
        </div>
    `).join('');
    
    schoolsGrid.innerHTML = schoolsHTML;
}

// Get current location
function getCurrentLocation() {
    if (!navigator.geolocation) {
        showToast('Geolocation is not supported by this browser', 'error');
        return;
    }
    
    showLoading(true);
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            document.getElementById('user-latitude').value = position.coords.latitude.toFixed(6);
            document.getElementById('user-longitude').value = position.coords.longitude.toFixed(6);
            showToast('Location detected successfully!', 'success');
            showLoading(false);
        },
        (error) => {
            let message = 'Unable to get your location';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    message = 'Location access denied by user';
                    break;
                case error.POSITION_UNAVAILABLE:
                    message = 'Location information unavailable';
                    break;
                case error.TIMEOUT:
                    message = 'Location request timed out';
                    break;
            }
            showToast(message, 'error');
            showLoading(false);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

// Load school count for homepage
async function loadSchoolCount() {
    try {
        // Use a default location to get all schools
        const response = await fetch(`${API_BASE_URL}/listSchools?latitude=28.6139&longitude=77.2090`);
        const result = await response.json();
        
        if (response.ok) {
            const totalSchoolsElement = document.getElementById('total-schools');
            if (totalSchoolsElement) {
                totalSchoolsElement.textContent = result.totalSchools;
            }
        }
    } catch (error) {
        console.error('Error loading school count:', error);
    }
}

// Utility functions
function showLoading(show) {
    if (loadingOverlay) {
        loadingOverlay.style.display = show ? 'flex' : 'none';
    }
}

function showResult(elementId, message, type) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.className = `result-message ${type}`;
        element.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'fas fa-check-circle' : 
                 type === 'error' ? 'fas fa-exclamation-circle' : 
                 'fas fa-info-circle';
    
    toast.innerHTML = `
        <i class="${icon}"></i>
        <span>${escapeHtml(message)}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Remove toast after 4 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 4000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Global function for button clicks
window.showSection = showSection;

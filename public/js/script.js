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

// Map elements
const showAllSchoolsBtn = document.getElementById('show-all-schools');
const findNearestBtn = document.getElementById('find-nearest');
const clearMapBtn = document.getElementById('clear-map');

// Map variables
let map = null;
let userMarker = null;
let schoolMarkers = [];
let userLocation = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeForms();
    initializeMap();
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

// Initialize map
function initializeMap() {
    // Initialize the map centered on Delhi
    map = L.map('school-map').setView([28.6139, 77.2090], 10);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);
    
    // Initialize map controls
    if (showAllSchoolsBtn) {
        showAllSchoolsBtn.addEventListener('click', showAllSchoolsOnMap);
    }
    
    if (findNearestBtn) {
        findNearestBtn.addEventListener('click', findNearestSchoolOnMap);
    }
    
    if (clearMapBtn) {
        clearMapBtn.addEventListener('click', clearMap);
    }
}

// Show all schools on map
async function showAllSchoolsOnMap() {
    try {
        showLoading(true);
        
        // Use default location to get all schools
        const response = await fetch(`${API_BASE_URL}/listSchools?latitude=28.6139&longitude=77.2090`);
        const result = await response.json();
        
        if (response.ok) {
            clearSchoolMarkers();
            
            result.schools.forEach(school => {
                addSchoolMarker(school);
            });
            
            // Fit map to show all markers
            if (schoolMarkers.length > 0) {
                const group = new L.featureGroup(schoolMarkers);
                map.fitBounds(group.getBounds().pad(0.1));
            }
            
            updateMapInfo(result.schools.length, 'All schools loaded');
            showToast(`${result.schools.length} schools displayed on map`, 'success');
        } else {
            throw new Error(result.error || 'Failed to fetch schools');
        }
    } catch (error) {
        console.error('Error loading schools on map:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Find nearest school on map
function findNearestSchoolOnMap() {
    if (!navigator.geolocation) {
        showToast('Geolocation is not supported by this browser', 'error');
        return;
    }
    
    showLoading(true);
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            
            try {
                const response = await fetch(`${API_BASE_URL}/listSchools?latitude=${userLocation.lat}&longitude=${userLocation.lng}`);
                const result = await response.json();
                
                if (response.ok) {
                    clearMap();
                    
                    // Add user location marker
                    addUserMarker(userLocation.lat, userLocation.lng);
                    
                    // Add school markers with distance
                    result.schools.forEach((school, index) => {
                        addSchoolMarker(school, index === 0); // Mark first as nearest
                    });
                    
                    // Fit map to show user and nearest schools
                    const allMarkers = [userMarker, ...schoolMarkers.slice(0, 3)]; // Show top 3
                    const group = new L.featureGroup(allMarkers);
                    map.fitBounds(group.getBounds().pad(0.2));
                    
                    updateMapInfo(result.schools.length, `Your location: ${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`);
                    showToast(`Found ${result.schools.length} schools. Nearest is ${result.schools[0].distance}km away`, 'success');
                } else {
                    throw new Error(result.error || 'Failed to fetch schools');
                }
            } catch (error) {
                console.error('Error finding nearest schools:', error);
                showToast(error.message, 'error');
            } finally {
                showLoading(false);
            }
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
        }
    );
}

// Add school marker to map
function addSchoolMarker(school, isNearest = false) {
    const markerColor = isNearest ? '#10b981' : '#4f46e5'; // Green for nearest, blue for others
    
    const customIcon = L.divIcon({
        html: `<div style="background-color: ${markerColor}; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
        popupAnchor: [0, -10],
        className: 'custom-marker'
    });
    
    const marker = L.marker([school.latitude, school.longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(`
            <div class="popup-school-name">${escapeHtml(school.name)}</div>
            <div class="popup-school-address">
                <i class="fas fa-map-marker-alt"></i>
                ${escapeHtml(school.address)}
            </div>
            ${school.distance !== undefined ? `
                <div class="popup-school-distance">
                    <i class="fas fa-route"></i>
                    ${school.distance} km away
                </div>
            ` : ''}
        `);
    
    schoolMarkers.push(marker);
    return marker;
}

// Add user location marker
function addUserMarker(lat, lng) {
    if (userMarker) {
        map.removeLayer(userMarker);
    }
    
    const userIcon = L.divIcon({
        html: `<div style="background-color: #06b6d4; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        popupAnchor: [0, -8],
        className: 'user-marker'
    });
    
    userMarker = L.marker([lat, lng], { icon: userIcon })
        .addTo(map)
        .bindPopup('<div class="popup-school-name">Your Location</div>');
    
    return userMarker;
}

// Clear all school markers
function clearSchoolMarkers() {
    schoolMarkers.forEach(marker => {
        map.removeLayer(marker);
    });
    schoolMarkers = [];
}

// Clear entire map
function clearMap() {
    clearSchoolMarkers();
    if (userMarker) {
        map.removeLayer(userMarker);
        userMarker = null;
    }
    updateMapInfo(0, 'Location not set');
    showToast('Map cleared', 'success');
}

// Update map info display
function updateMapInfo(schoolCount, locationStatus) {
    const schoolsOnMapElement = document.getElementById('schools-on-map');
    const userLocationStatusElement = document.getElementById('user-location-status');
    
    if (schoolsOnMapElement) {
        schoolsOnMapElement.textContent = schoolCount;
    }
    
    if (userLocationStatusElement) {
        userLocationStatusElement.textContent = locationStatus;
    }
}

// Global function for button clicks
window.showSection = showSection;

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
let map;
let userMarker;
let schoolMarkers = [];
let nearestSchoolMarker;
let googleMapsApiKey = '';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeForms();
    initializeMapControls();
    loadGoogleMapsConfig();
});

// Initialize map control buttons
function initializeMapControls() {
    const showAllBtn = document.getElementById('show-all-schools');
    const findNearestBtn = document.getElementById('find-nearest');
    const clearMapBtn = document.getElementById('clear-map');
    
    if (showAllBtn) {
        showAllBtn.addEventListener('click', showAllSchools);
    }
    
    if (findNearestBtn) {
        findNearestBtn.addEventListener('click', findNearestSchool);
    }
    
    if (clearMapBtn) {
        clearMapBtn.addEventListener('click', clearMap);
    }
}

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
            
            // Remove active class from all links
            navLinks.forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            link.classList.add('active');
            
            // Get target section
            const targetSection = link.getAttribute('data-section');
            
            // Show target section
            showSection(targetSection);
            
            // Initialize map if map view is shown and not already initialized
            if (targetSection === 'map-view' && googleMapsApiKey && !map) {
                setTimeout(() => {
                    initMap();
                }, 100);
            }
            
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

// Fetch Google Maps API key and load Google Maps dynamically
async function loadGoogleMapsConfig() {
    try {
        const response = await fetch('/api/config');
        const config = await response.json();
        googleMapsApiKey = config.googleMapsApiKey;
        
        if (!googleMapsApiKey) {
            updateMapInfo('⚠️ Google Maps API key not configured. Please add GOOGLE_MAPS_API_KEY to your .env file.');
            return;
        }
        
        // Load Google Maps script dynamically with proper async loading
        loadGoogleMapsScript();
    } catch (error) {
        console.error('Error loading config:', error);
        updateMapInfo('Error loading Google Maps configuration.');
    }
}

// Load Google Maps script dynamically
function loadGoogleMapsScript() {
    // Remove existing script if any
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
        existingScript.remove();
    }
    
    // Create new script element with proper async loading
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${googleMapsApiKey}&libraries=geometry&loading=async&callback=initMap`;
    script.async = true;
    script.defer = true;
    
    // Handle script loading errors
    script.onerror = function() {
        updateMapInfo('Error loading Google Maps. Please check your API key and internet connection.');
    };
    
    document.head.appendChild(script);
}

// Initialize Google Map
function initMap() {
    if (!googleMapsApiKey) {
        updateMapInfo('Google Maps API key not available. Please configure your API key.');
        return;
    }
    
    // Check if map container exists (correct ID: school-map)
    const mapElement = document.getElementById('school-map');
    if (!mapElement) {
        console.log('Map container not found, will initialize when map view is shown');
        return;
    }
    
    map = new google.maps.Map(mapElement, {
        center: { lat: 28.6139, lng: 77.2090 }, // Default to Delhi
        zoom: 10,
        mapTypeId: google.maps.MapTypeId.ROADMAP
    });
    
    updateMapInfo('Google Maps initialized. Use controls below to interact.');
}

// Show all schools on map
async function showAllSchools() {
    try {
        const response = await fetch('/listSchools?latitude=28.6139&longitude=77.2090');
        const data = await response.json();
        
        if (data.success && data.schools) {
            clearMap();
            
            const bounds = new google.maps.LatLngBounds();
            
            data.schools.forEach(school => {
                const position = { lat: school.latitude, lng: school.longitude };
                
                const marker = new google.maps.Marker({
                    position: position,
                    map: map,
                    title: school.name,
                    icon: {
                        url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
                        scaledSize: new google.maps.Size(32, 32)
                    }
                });
                
                const infoWindow = new google.maps.InfoWindow({
                    content: `
                        <div class="map-popup">
                            <h3>${school.name}</h3>
                            <p><i class="fas fa-map-marker-alt"></i> ${school.address}</p>
                            <p><i class="fas fa-ruler"></i> Distance: ${school.distance ? school.distance.toFixed(2) + ' km' : 'N/A'}</p>
                        </div>
                    `
                });
                
                marker.addListener('click', () => {
                    infoWindow.open(map, marker);
                });
                
                schoolMarkers.push(marker);
                bounds.extend(position);
            });
            
            // Fit map to show all markers
            if (schoolMarkers.length > 0) {
                map.fitBounds(bounds);
            }
            
            updateMapInfo(`Showing ${data.schools.length} schools on the map.`);
        }
    } catch (error) {
        console.error('Error showing schools:', error);
        updateMapInfo('Error loading schools on map.');
    }
}

// Find nearest school using geolocation
function findNearestSchool() {
    if (!navigator.geolocation) {
        updateMapInfo('Geolocation is not supported by this browser.');
        return;
    }
    
    updateMapInfo('Getting your location...');
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        
        try {
            const response = await fetch(`/listSchools?latitude=${userLat}&longitude=${userLng}`);
            const data = await response.json();
            
            if (data.success && data.schools && data.schools.length > 0) {
                clearMap();
                
                // Add user location marker
                const userPosition = { lat: userLat, lng: userLng };
                userMarker = new google.maps.Marker({
                    position: userPosition,
                    map: map,
                    title: 'Your Location',
                    icon: {
                        url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
                        scaledSize: new google.maps.Size(32, 32)
                    }
                });
                
                const userInfoWindow = new google.maps.InfoWindow({
                    content: '<div class="map-popup"><h3>Your Location</h3></div>'
                });
                
                userMarker.addListener('click', () => {
                    userInfoWindow.open(map, userMarker);
                });
                
                // Add nearest school marker
                const nearestSchool = data.schools[0];
                const schoolPosition = { lat: nearestSchool.latitude, lng: nearestSchool.longitude };
                nearestSchoolMarker = new google.maps.Marker({
                    position: schoolPosition,
                    map: map,
                    title: nearestSchool.name,
                    icon: {
                        url: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
                        scaledSize: new google.maps.Size(32, 32)
                    }
                });
                
                const schoolInfoWindow = new google.maps.InfoWindow({
                    content: `
                        <div class="map-popup">
                            <h3>🎯 Nearest School</h3>
                            <h4>${nearestSchool.name}</h4>
                            <p><i class="fas fa-map-marker-alt"></i> ${nearestSchool.address}</p>
                            <p><i class="fas fa-ruler"></i> Distance: ${nearestSchool.distance.toFixed(2)} km</p>
                        </div>
                    `
                });
                
                nearestSchoolMarker.addListener('click', () => {
                    schoolInfoWindow.open(map, nearestSchoolMarker);
                });
                
                // Fit map to show both markers
                const bounds = new google.maps.LatLngBounds();
                bounds.extend(userPosition);
                bounds.extend(schoolPosition);
                map.fitBounds(bounds);
                
                updateMapInfo(`Found nearest school: ${nearestSchool.name} (${nearestSchool.distance.toFixed(2)} km away)`);
            } else {
                updateMapInfo('No schools found in the database.');
            }
        } catch (error) {
            console.error('Error finding nearest school:', error);
            updateMapInfo('Error finding nearest school.');
        }
    }, (error) => {
        console.error('Geolocation error:', error);
        updateMapInfo('Error getting your location. Please check location permissions.');
    });
}

// Clear all markers from map
function clearMap() {
    if (userMarker) {
        userMarker.setMap(null);
        userMarker = null;
    }
    
    schoolMarkers.forEach(marker => {
        marker.setMap(null);
    });
    schoolMarkers = [];
    
    if (nearestSchoolMarker) {
        nearestSchoolMarker.setMap(null);
        nearestSchoolMarker = null;
    }
    
    updateMapInfo('Map cleared.');
}

// Update map info display
function updateMapInfo(message) {
    const mapInfoElement = document.getElementById('map-info');
    if (mapInfoElement) {
        mapInfoElement.textContent = message;
    }
}

// Global function for Google Maps callback
window.initMap = initMap;

// Global function for button clicks
window.showSection = showSection;

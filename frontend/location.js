
// ======================================
// KENYAN DELIVERY LOCATION SELECTOR
// ======================================

// Get the delivery location dropdown elements
const countySelect = document.getElementById("delivery-county");
const subcountySelect = document.getElementById("delivery-subcounty");
const wardSelect = document.getElementById("delivery-ward");

// Store the location records
let counties = [];
let subcounties = [];
let wards = [];
// ======================================
// 1. LOAD LOCATION DATA
// ======================================

async function loadKenyaLocations() {

    try {

        const response = await fetch("./data/kenya-locations.json");

        if (!response.ok) {
            throw new Error("Unable to load Kenyan location data.");
        }

        const locations = await response.json();

        counties = locations.data.county;
        subcounties = locations.data.subcounty;
        wards = locations.data.ward;

        // Populate the county dropdown
        populateCounties();

        console.log("Kenyan location data loaded successfully.");
        console.log("Counties:", counties.length);
        console.log("Sub-counties:", subcounties.length);
        console.log("Wards:", wards.length);

    } catch (error) {

        console.error("Location loading error:", error);

        alert("Unable to load delivery locations. Please refresh the page.");

    }

}

// ======================================
// 2. POPULATE COUNTY DROPDOWN
// ======================================

function populateCounties() {

    const sortedCounties = [...counties].sort(
        (a, b) => a.name_en.localeCompare(b.name_en)
    );

    sortedCounties.forEach(county => {

        const option = new Option(
            county.name_en,
            county.id
        );

        countySelect.add(option);

    });

}

// ======================================
// 3. POPULATE SUB-COUNTIES
// ======================================

function populateSubcounties(countyId) {

    subcountySelect.innerHTML =
        '<option value="">Select Sub-County</option>';

    wardSelect.innerHTML =
        '<option value="">Select Ward</option>';

    subcountySelect.disabled = true;
    wardSelect.disabled = true;

    const filteredSubcounties = subcounties
        .filter(subcounty => subcounty.parent_id === countyId)
        .sort((a, b) => a.name_en.localeCompare(b.name_en));

    filteredSubcounties.forEach(subcounty => {

        const option = new Option(
            subcounty.name_en,
            subcounty.id
        );

        subcountySelect.add(option);

    });

    subcountySelect.disabled = filteredSubcounties.length === 0;

}

// ======================================
// 4. POPULATE WARDS
// ======================================

function populateWards(subcountyId) {

    wardSelect.innerHTML =
        '<option value="">Select Ward</option>';

    wardSelect.disabled = true;

    const filteredWards = wards
        .filter(ward => ward.parent_id === subcountyId)
        .sort((a, b) => a.name_en.localeCompare(b.name_en));

    filteredWards.forEach(ward => {

        const option = new Option(
            ward.name_en,
            ward.id
        );

        wardSelect.add(option);

    });

    wardSelect.disabled = filteredWards.length === 0;

}

// ======================================
// 5. COUNTY CHANGE EVENT
// ======================================

countySelect.addEventListener("change", function() {

    const selectedCountyId = this.value;

    if (selectedCountyId) {

        populateSubcounties(selectedCountyId);

    } else {

        subcountySelect.innerHTML =
            '<option value="">Select Sub-County</option>';

        wardSelect.innerHTML =
            '<option value="">Select Ward</option>';

        subcountySelect.disabled = true;
        wardSelect.disabled = true;

    }

});

// ======================================
// 6. SUB-COUNTY CHANGE EVENT
// ======================================

subcountySelect.addEventListener("change", function() {

    const selectedSubcountyId = this.value;

    if (selectedSubcountyId) {

        populateWards(selectedSubcountyId);

    } else {

        wardSelect.innerHTML =
            '<option value="">Select Ward</option>';

        wardSelect.disabled = true;

    }

});

// ======================================
// 7. INITIALIZE LOCATION SELECTOR
// ======================================

loadKenyaLocations();

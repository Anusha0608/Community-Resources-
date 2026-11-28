// These arrays start empty. They hold the website's data while it is open.
var resources = [];
var bookings = [];

var currentName = "";
var currentRole = "";
var currentPage = "Browse";
var resourceFormOpen = false;
var bookingResourceNumber = null;

var app = document.getElementById("app");
var roleSwitch = document.getElementById("roleSwitch");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}


// Show the sign-in screen
function showLogin() {
  roleSwitch.innerHTML = "";

  app.innerHTML =
    '<section class="card">' +
      '<h1>Welcome to Commonplace</h1>' +
      '<p>Sign in as a User or Administrator.</p>' +
      '<form id="loginForm">' +
        '<label for="name">Your name</label>' +
        '<input id="name" required placeholder="Enter your name">' +
        '<label for="role">Sign in as</label>' +
        '<select id="role">' +
          '<option value="User">User</option>' +
          '<option value="Administrator">Administrator</option>' +
        '</select>' +
        '<button class="btn primary" style="margin-top:18px">Continue</button>' +
      '</form>' +
    '</section>';

  document.getElementById("loginForm").onsubmit = function(event) {
    event.preventDefault();

    currentName = document.getElementById("name").value;
    currentRole = document.getElementById("role").value;

    if (currentRole === "User") {
      currentPage = "Browse";
    } else {
      currentPage = "Resources";
    }

    showPage();
  };
}


// Show the correct page for the signed-in role
function showPage() {
  if (currentRole === "") {
    showLogin();
    return;
  }

  roleSwitch.innerHTML =
    '<span class="muted">Signed in as ' + escapeHtml(currentName) + ' (' + escapeHtml(currentRole) + ')</span> ' +
    '<button class="btn ghost" onclick="logOut()">Log out</button>';

  var pageButtons = "";

  if (currentRole === "User") {
    pageButtons =
      '<button class="nav-button" onclick="openPage(\'Browse\')">Browse</button>' +
      '<button class="nav-button" onclick="openPage(\'My bookings\')">My bookings</button>';
  } else {
    pageButtons =
      '<button class="nav-button" onclick="openPage(\'Resources\')">Resources</button>' +
      '<button class="nav-button" onclick="openPage(\'Requests\')">Booking requests</button>';
  }

  var pageContent = "";

  if (currentRole === "User" && currentPage === "Browse") {
    pageContent = showResourcesForUser();
  }

  if (currentRole === "User" && currentPage === "My bookings") {
    pageContent = showUserBookings();
  }

  if (currentRole === "Administrator" && currentPage === "Resources") {
    pageContent = showResourcesForAdmin();
  }

  if (currentRole === "Administrator" && currentPage === "Requests") {
    pageContent = showRequests();
  }

  app.innerHTML =
    '<div class="welcome">' +
      '<div>' +
        '<h1>Commonplace</h1>' +
        '<p>Signed in as ' + currentRole + '.</p>' +
      '</div>' +
    '</div>' +
    '<nav class="nav">' + pageButtons + '</nav>' +
    pageContent;

  var resourceForm = document.getElementById("resourceForm");
  if (resourceForm) {
    resourceForm.onsubmit = saveResource;
  }

  var bookingForm = document.getElementById("bookingForm");
  if (bookingForm) {
    bookingForm.onsubmit = saveBookingRequest;
  }
}


// Change the page when a navigation button is clicked
function openPage(pageName) {
  currentPage = pageName;
  showPage();
}


// Let the user sign out
function logOut() {
  currentName = "";
  currentRole = "";
  currentPage = "Browse";
  resourceFormOpen = false;
  bookingResourceNumber = null;
  showLogin();
}


// Show resources to a User
function showResourcesForUser() {
  var html = "<h2>Available resources</h2>";
  var foundResource = false;

  if (resources.length === 0) {
    return html + '<section class="card empty">No resources have been added yet.</section>';
  }

  for (var i = 0; i < resources.length; i++) {
    var resource = resources[i];

    if (resource.available === true) {
      if (foundResource === false) {
        html += '<div class="grid">';
        foundResource = true;
      }

      html +=
        '<section class="card">' +
          '<div class="resource-icon">' + escapeHtml(resource.icon) + '</div>' +
          '<h3>' + escapeHtml(resource.name) + '</h3>' +
          '<p>' + escapeHtml(resource.type) + ' · ' + escapeHtml(resource.location) + '</p>' +
          '<div class="resource-meta">' +
            escapeHtml(resource.capacity) + '<br>' + escapeHtml(resource.rules) +
          '</div>' +
          '<p><strong>Cost:</strong> ' + formatCost(resource.costPerHour) + ' per hour</p>' +
          '<p><strong>Available:</strong> ' + escapeHtml(resource.availableFrom) + ' to ' +
            escapeHtml(resource.availableUntil) + '<br>' +
            escapeHtml(resource.openingTime) + '–' + escapeHtml(resource.closingTime) + '</p>' +
          '<button class="btn primary" onclick="requestBooking(' + i + ')">' +
            'Request booking' +
          '</button>' +
        '</section>';
    }
  }

  if (foundResource === false) {
    return html + '<section class="card empty">No resources are currently available.</section>';
  }

  html += '</div>';

  if (bookingResourceNumber !== null && resources[bookingResourceNumber]) {
    html += showBookingForm(bookingResourceNumber);
  }

  return html;
}


// Show the Administrator's resources and add-resource button
function showResourcesForAdmin() {
  var html =
    '<div class="row">' +
      '<h2>Resources</h2>' +
      '<button class="btn primary" onclick="addResource()">' +
        (resourceFormOpen ? 'Cancel' : 'Add resource') +
      '</button>' +
    '</div>';

  if (resourceFormOpen) {
    html +=
      '<section class="card form-card">' +
        '<h3>Add a resource</h3>' +
        '<form id="resourceForm">' +
          '<div class="form-grid">' +
            '<label>Resource name<input id="resourceName" required maxlength="80" placeholder="e.g. Community Hall"></label>' +
            '<label>Resource type<input id="resourceType" required maxlength="60" placeholder="e.g. Meeting room"></label>' +
            '<label>Location<input id="resourceLocation" required maxlength="100" placeholder="Building or address"></label>' +
            '<label>Capacity<input id="resourceCapacity" required maxlength="60" placeholder="e.g. 20 people"></label>' +
            '<label>Cost per hour (local currency)' +
              '<input id="resourceCost" type="number" min="0" step="0.01" required value="0"></label>' +
            '<label>Available from<input id="resourceAvailableFrom" type="date" required></label>' +
            '<label>Available until<input id="resourceAvailableUntil" type="date" required></label>' +
            '<label>Opens at<input id="resourceOpeningTime" type="time" required></label>' +
            '<label>Closes at<input id="resourceClosingTime" type="time" required></label>' +
            '<label class="full">Usage rules or description' +
              '<textarea id="resourceRules" maxlength="300" placeholder="Optional details for users"></textarea></label>' +
          '</div>' +
          '<div class="form-actions">' +
            '<button class="btn primary" type="submit">Save resource</button>' +
            '<button class="btn ghost" type="button" onclick="addResource()">Cancel</button>' +
          '</div>' +
        '</form>' +
      '</section>';
  }

  if (resources.length === 0) {
    return html + '<section class="card empty">No resources yet. Add one to get started.</section>';
  }

  html += '<div class="grid">';

  for (var i = 0; i < resources.length; i++) {
    var resource = resources[i];

    html +=
      '<section class="card">' +
        '<div class="resource-icon">' + escapeHtml(resource.icon) + '</div>' +
        '<h3>' + escapeHtml(resource.name) + '</h3>' +
        '<p>' + escapeHtml(resource.type) + ' · ' + escapeHtml(resource.location) + '</p>' +
        '<div class="resource-meta">' +
          escapeHtml(resource.capacity) + '<br>' + escapeHtml(resource.rules) +
        '</div>' +
        '<p><strong>Cost:</strong> ' + formatCost(resource.costPerHour) + ' per hour</p>' +
        '<p><strong>Available:</strong> ' + escapeHtml(resource.availableFrom) + ' to ' +
          escapeHtml(resource.availableUntil) + '<br>' +
          escapeHtml(resource.openingTime) + '–' + escapeHtml(resource.closingTime) + '</p>' +
        '<button class="btn secondary" onclick="changeAvailability(' + i + ')">' +
          'Change availability' +
        '</button>' +
        ' <button class="btn danger" onclick="deleteResource(' + i + ')">Delete resource</button>' +
      '</section>';
  }

  html += '</div>';
  return html;
}


// Open or close the resource form
function addResource() {
  resourceFormOpen = !resourceFormOpen;
  showPage();
}


function saveResource(event) {
  event.preventDefault();

  var name = document.getElementById("resourceName").value.trim();
  var type = document.getElementById("resourceType").value.trim();
  var location = document.getElementById("resourceLocation").value.trim();
  var capacity = document.getElementById("resourceCapacity").value.trim();
  var costPerHour = Number(document.getElementById("resourceCost").value);
  var availableFrom = document.getElementById("resourceAvailableFrom").value;
  var availableUntil = document.getElementById("resourceAvailableUntil").value;
  var openingTime = document.getElementById("resourceOpeningTime").value;
  var closingTime = document.getElementById("resourceClosingTime").value;
  var rules = document.getElementById("resourceRules").value.trim() || "No rules added";

  if (!name || !type || !location || !capacity || !availableFrom || !availableUntil ||
      !openingTime || !closingTime || !Number.isFinite(costPerHour) || costPerHour < 0) {
    alert("Please complete all required fields and enter a valid non-negative cost.");
    return;
  }

  if (availableUntil < availableFrom) {
    alert("The available-until date must be on or after the available-from date.");
    return;
  }

  if (closingTime <= openingTime) {
    alert("The closing time must be later than the opening time.");
    return;
  }

  resources.push({
    name: name,
    type: type,
    location: location,
    capacity: capacity,
    rules: rules,
    icon: "📦",
    costPerHour: costPerHour,
    availableFrom: availableFrom,
    availableUntil: availableUntil,
    openingTime: openingTime,
    closingTime: closingTime,
    available: true
  });

  resourceFormOpen = false;
  showPage();
}


// Let the Administrator mark a resource available or unavailable
function changeAvailability(resourceNumber) {
  if (resources[resourceNumber].available === true) {
    resources[resourceNumber].available = false;
  } else {
    resources[resourceNumber].available = true;
  }

  showPage();
}


// Delete a resource and its associated bookings
function deleteResource(resourceNumber) {
  if (resourceNumber < 0 || resourceNumber >= resources.length) return;
  if (!confirm("Delete this resource and all of its booking requests?")) return;

  resources.splice(resourceNumber, 1);

  for (var i = bookings.length - 1; i >= 0; i--) {
    if (bookings[i].resourceNumber === resourceNumber) {
      bookings.splice(i, 1);
    } else if (bookings[i].resourceNumber > resourceNumber) {
      bookings[i].resourceNumber--;
    }
  }

  showPage();
}


function showBookingForm(resourceNumber) {
  var resource = resources[resourceNumber];

  return '<section class="card form-card">' +
    '<h3>Request ' + escapeHtml(resource.name) + '</h3>' +
    '<p><strong>Cost:</strong> ' + formatCost(resource.costPerHour) + ' per hour (set by the administrator)</p>' +
    '<p>Available ' + escapeHtml(resource.availableFrom) + ' to ' +
      escapeHtml(resource.availableUntil) + ', ' + escapeHtml(resource.openingTime) + '–' +
      escapeHtml(resource.closingTime) + '.</p>' +
    '<form id="bookingForm">' +
      '<div class="form-grid">' +
        '<label>Resource<input type="text" value="' + escapeHtml(resource.name) + '" readonly></label>' +
        '<label>Booking date<input id="bookingDate" type="date" min="' +
          escapeHtml(resource.availableFrom) + '" max="' + escapeHtml(resource.availableUntil) + '" required></label>' +
        '<label>Start time<input id="bookingStartTime" type="time" min="' +
          escapeHtml(resource.openingTime) + '" max="' + escapeHtml(resource.closingTime) + '" required></label>' +
        '<label>End time<input id="bookingEndTime" type="time" min="' +
          escapeHtml(resource.openingTime) + '" max="' + escapeHtml(resource.closingTime) + '" required></label>' +
        '<label class="full">Purpose<textarea id="bookingPurpose" maxlength="300" required ' +
          'placeholder="What will you use it for?"></textarea></label>' +
      '</div>' +
      '<div class="form-actions">' +
        '<button class="btn primary" type="submit">Send booking request</button>' +
        '<button class="btn ghost" type="button" onclick="cancelBookingRequest()">Cancel</button>' +
      '</div>' +
    '</form>' +
  '</section>';
}


// Open a booking form for the selected resource
function requestBooking(resourceNumber) {
  if (resourceNumber < 0 || resourceNumber >= resources.length ||
      resources[resourceNumber].available !== true) return;

  bookingResourceNumber = resourceNumber;
  showPage();
}


function cancelBookingRequest() {
  bookingResourceNumber = null;
  showPage();
}


function saveBookingRequest(event) {
  event.preventDefault();
  var resource = resources[bookingResourceNumber];
  if (!resource || resource.available !== true) {
    alert("This resource is no longer available.");
    bookingResourceNumber = null;
    showPage();
    return;
  }

  var date = document.getElementById("bookingDate").value;
  var startTime = document.getElementById("bookingStartTime").value;
  var endTime = document.getElementById("bookingEndTime").value;
  var purpose = document.getElementById("bookingPurpose").value.trim();

  if (!date || !startTime || !endTime || !purpose) {
    alert("Please complete the date, times, and purpose.");
    return;
  }

  if (date < resource.availableFrom || date > resource.availableUntil) {
    alert("Choose a date within this resource's available dates.");
    return;
  }

  if (startTime < resource.openingTime || endTime > resource.closingTime ||
      endTime <= startTime) {
    alert("Choose a time within the resource's opening hours, with the end after the start.");
    return;
  }

  bookings.push({
    resourceNumber: bookingResourceNumber,
    userName: currentName,
    date: date,
    startTime: startTime,
    endTime: endTime,
    purpose: purpose,
    costPerHour: resource.costPerHour,
    status: "Pending"
  });

  bookingResourceNumber = null;
  showPage();
}


// Show this User's bookings
function showUserBookings() {
  var html = "<h2>My bookings</h2>";
  var foundBooking = false;

  for (var i = 0; i < bookings.length; i++) {
    var booking = bookings[i];

    if (booking.userName === currentName) {
      foundBooking = true;

      html +=
        '<section class="card" style="margin-bottom:12px">' +
          '<h3>' + escapeHtml(resources[booking.resourceNumber].name) + '</h3>' +
          '<p>' + escapeHtml(booking.date) + ' · ' + escapeHtml(booking.startTime) + '–' +
            escapeHtml(booking.endTime) + '</p>' +
          '<p>Purpose: ' + escapeHtml(booking.purpose) + '</p>' +
          '<p>Cost at request time: ' + formatCost(booking.costPerHour) + ' per hour</p>' +
          '<p>Status: <strong>' + booking.status + '</strong></p>' +
        '</section>';
    }
  }

  if (foundBooking === false) {
    html += '<section class="card empty">You have no bookings yet.</section>';
  }

  return html;
}


// Show pending requests to the Administrator
function showRequests() {
  var html = "<h2>Booking requests</h2>";
  var foundRequest = false;

  for (var i = 0; i < bookings.length; i++) {
    var booking = bookings[i];

    if (booking.status === "Pending") {
      foundRequest = true;

      html +=
        '<section class="card" style="margin-bottom:12px">' +
          '<h3>' + escapeHtml(resources[booking.resourceNumber].name) + '</h3>' +
          '<p>Requested by: ' + escapeHtml(booking.userName) + '</p>' +
          '<p>Date: ' + escapeHtml(booking.date) + '</p>' +
          '<p>Time: ' + escapeHtml(booking.startTime) + '–' + escapeHtml(booking.endTime) + '</p>' +
          '<p>Purpose: ' + escapeHtml(booking.purpose) + '</p>' +
          '<p>Cost at request time: ' + formatCost(booking.costPerHour) + ' per hour</p>' +
          '<button class="btn secondary" onclick="approveBooking(' + i + ')">Approve</button> ' +
          '<button class="btn danger" onclick="deleteBookingRequest(' + i + ')">Delete request</button>' +
        '</section>';
    }
  }

  if (foundRequest === false) {
    html += '<section class="card empty">There are no pending requests.</section>';
  }

  return html;
}


// Approve a booking, unless it overlaps another approved booking
function approveBooking(bookingNumber) {
  var bookingToApprove = bookings[bookingNumber];

  for (var i = 0; i < bookings.length; i++) {
    var otherBooking = bookings[i];

    if (
      i !== bookingNumber &&
      otherBooking.resourceNumber === bookingToApprove.resourceNumber &&
      otherBooking.date === bookingToApprove.date &&
      otherBooking.status === "Approved"
    ) {
      var newStart = bookingToApprove.startTime;
      var newEnd = bookingToApprove.endTime;
      var oldStart = otherBooking.startTime;
      var oldEnd = otherBooking.endTime;

      if (newStart < oldEnd && newEnd > oldStart) {
        alert("This time overlaps another approved booking.");
        return;
      }
    }
  }

  bookingToApprove.status = "Approved";
  showPage();
}


// Delete a booking request
function deleteBookingRequest(bookingNumber) {
  if (bookingNumber < 0 || bookingNumber >= bookings.length) return;
  if (!confirm("Delete this booking request?")) return;

  bookings.splice(bookingNumber, 1);
  showPage();
}


function formatCost(cost) {
  var amount = Number(cost);
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
}


// Start by showing the login screen
showLogin();

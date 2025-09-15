
document.addEventListener("DOMContentLoaded", () => {
  const bookingForm = document.getElementById("bookingForm");

  bookingForm.addEventListener("submit", async function (e) {
    e.preventDefault(); // Prevent default page reload

    // Validate date fields
    const checkinInput = document.getElementById("checkin");
    const checkoutInput = document.getElementById("checkout");

    if (!checkinInput.value || !checkoutInput.value) {
      alert("Please select both check-in and check-out dates.");
      return;
    }

    try {
      // Check if user is logged in
      const authCheck = await fetch("/auth/check");
      const { loggedIn } = await authCheck.json();

      if (!loggedIn) {
        // Open login modal if not logged in
        const loginModal = new bootstrap.Modal(document.getElementById("loginModal"));
        loginModal.show();
        return;
      }

      // Prepare form data
      const formData = new FormData(bookingForm);

      // Send to server
      const res = await fetch(bookingForm.action, {
        method: "POST",
        body: new URLSearchParams(formData),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        }
      });

      if (res.ok) {
        alert("Item added to cart!");
      } else {
        const text = await res.text();
        console.error("Error adding to cart:", text);
        alert("Error adding to cart.");
      }

    } catch (err) {
      console.error("Request failed:", err);
      alert("Something went wrong. Please try again.");
    }
  });
});


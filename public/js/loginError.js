  document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const loginError = document.getElementById("loginError");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(loginForm);
      const data = {
        username: formData.get("username"),
        password: formData.get("password")
      };

      try {
        const response = await fetch("/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
          const pendingHotelId = sessionStorage.getItem("wishlistPending");

          if (pendingHotelId) {
            setTimeout(async () => {
              try {
                const wishlistResponse = await fetch("/wishlist/toggle", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                  },
                  body: JSON.stringify({ hotelId: pendingHotelId })
                });

                if (wishlistResponse.ok) {
                  sessionStorage.removeItem("wishlistPending");
                }

                location.reload(); // Refresh to update heart icon
              } catch (wishlistErr) {
                console.error("Wishlist retry failed:", wishlistErr);
                location.reload();
              }
            }, 150); // ✅ Slight delay
          } else {
            location.reload(); // No pending action, just login
          }
        } else {
          loginError.innerText = result.message || "Invalid login";
          loginError.style.display = "block";
        }
      } catch (err) {
        loginError.innerText = "Something went wrong. Try again.";
        loginError.style.display = "block";
      }
    });
  }
});

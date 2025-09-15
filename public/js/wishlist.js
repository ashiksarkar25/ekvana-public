document.addEventListener("DOMContentLoaded", () => {
  const buttons = document.querySelectorAll(".wishlist-btn");

  for (let btn of buttons) {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const hotelId = btn.dataset.hotelId;

      try {
        const response = await fetch("/wishlist/toggle", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json" // Marks it as AJAX
          },
          body: JSON.stringify({ hotelId })
        });

        if (response.status === 401) {
          // Save for post-login retry
          sessionStorage.setItem("wishlistPending", hotelId);

          const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
          loginModal.show();
          return;
        }

        const result = await response.json();

        if (result.success) {
          const icon = btn.querySelector("i");

          if (result.added) {
            icon.classList.remove("fa-regular");
            icon.classList.add("fa-solid", "text-danger");
          } else {
            icon.classList.remove("fa-solid", "text-danger");
            icon.classList.add("fa-regular");
          }
        }
      } catch (error) {
        console.error("Wishlist toggle failed:", error);
      }
    });
  }
});

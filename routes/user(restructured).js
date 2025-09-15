 const express= require("express");
 const router= express.Router();
 const wrapAsync= require("../utils/wrapAsync.js");
 const User=require("../models/user.js");
 const passport= require("passport");
 const {saveRedirectUrl}= require("../middleware.js")
 const {isLoggedIn}= require("../middleware.js");

const userController= require("../controllers/user_ctrl.js");
const { handleLogin } = require("../middleware");
const moment = require("moment-timezone");



// Save timezone
router.post("/set-timezone", isLoggedIn, wrapAsync(userController.timezone));


 //SIGNUP
router.get("/signup", userController.renderSignupForm);

router.post("/signup", wrapAsync(userController.signup));


//LOGIN
router.get("/login", userController.renderLoginForm);

router.post(
  "/login",
  // saveRedirectUrl,
  handleLogin,             // Handles both normal and AJAX login
  wrapAsync(userController.login) // This runs after successful login
);


//LOGOUT
router.get("/logout", userController.logout);


// Mark all notifications as read
router.post("/notifications/mark-read", isLoggedIn, wrapAsync(userController.readNotification));




module.exports=router;
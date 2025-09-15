 
 const User=require("../models/user.js");
 const moment = require("moment-timezone");


//SET TIMEZONE
module.exports.timezone= async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not logged in" });
    }

    const { timezone } = req.body;

    //Validate timezone value
    if (!moment.tz.zone(timezone)) {
      return res.status(400).json({ error: "Invalid timezone" });
    }

    // Save in User model
    req.user.timezone = timezone;
    await req.user.save();

    res.json({ success: true });
  } catch (err) {
    console.error("Timezone save error:", err);
    res.status(500).json({ error: "Server error" });
  }
};



//SIGNUP
module.exports.renderSignupForm=(req,res)=>{
       res.render("users/signup.ejs");
};

module.exports.signup=async(req,res)=>{
       try{
       let{username,name, email, password}= req.body;
       const newUser= new User({username, name, email});
       console.log(req.body);
       const registeredUser= await User.register(newUser, password);
       console.log(registeredUser);
       req.login(registeredUser,(err)=>{
              if(err)
                   return next(err);
                   req.flash("success", "Welcome to Ekvana");
              res.redirect("/listings");
       });
       
       } catch(e){
          req.flash("error", e.message);  
          res.redirect("/signup"); 
       }
};



//LOGIN
module.exports.renderLoginForm=(req,res)=>{
    res.render("users/login.ejs");   
};


module.exports.login = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("cart.hotelId");

    // Sync cart
    req.session.cart = (user.cart || []).map(item => {
      if (!item.hotelId) return null;
      return {
        hotelId: item.hotelId._id,
        title: item.hotelId.Title,
        image: item.hotelId.Image?.url || "https://via.placeholder.com/150",
        price: item.hotelId.Price,
        startDate: item.startDate,
        endDate: item.endDate,
        rooms: item.rooms,
        guests: item.guests
      };
    }).filter(item => item !== null);

    // Sync wishlist
    req.session.wishlist = user.wishlist || [];

    // If AJAX login request (modal form)
    if (req.headers.accept.includes("application/json")) {
      return res.status(200).json({ success: true });
    }

    // Normal browser login flow
    req.flash("success", "You've logged in to Ekvana");
    const redirectUrl = req.session.redirectUrl || "/listings";
    delete req.session.redirectUrl;

    res.redirect(redirectUrl);

  } catch (err) {
    console.error("Cart restore failed:", err);

    // If AJAX request
    if (req.headers.accept.includes("application/json")) {
      return res.status(500).json({ success: false, message: "Login succeeded but cart restore failed." });
    }

    // Normal browser fallback
    req.flash("error", "Could not restore your cart.");
    res.redirect("/listings");
  }
};



//LOGOUT
module.exports.logout = async (req, res, next) => {
  try {
    if (req.user && req.session.cart) {
      await User.updateOne(
        { _id: req.user._id },
        { cart: req.session.cart.map(item => ({
                                                 hotelId: item.hotelId,
                                                 startDate: item.startDate,
                                                 endDate: item.endDate,
                                                 rooms: item.rooms,
                                                 guests: item.guests
                                          }))
              },
        { runValidators: false } // 🛠️ skip validation
      );
    }

    req.logout(err => {
      if (err) return next(err);
      req.flash("success", "You're logged out");
      res.redirect("/listings");
    });

  } catch (err) {
    next(err);
  }
};



//READ(MARK) NOTIFICATION
module.exports.readNotification = async (req, res) => {
  const user = await User.findById(req.user._id);
  user.notifications.forEach(n => n.read = true);
  await user.save();
  res.sendStatus(200);
};
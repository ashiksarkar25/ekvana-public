if(process.env.NODE_ENV!="production"){
require('dotenv').config();
}


const express= require("express");
const app= express();
const mongoose = require("mongoose");
const path= require("path");
const methodOverride= require("method-override");
const ejsMate=require("ejs-mate");
const ExpressError= require("./utils/ExpressError.js");
const session=require("express-session");
const MongoStore = require('connect-mongo');
const flash= require("connect-flash");
const passport=require("passport");
const LocalStrategy=require("passport-local");
const User=require("./models/user.js");
const {sessionSync} = require("./middleware.js");

const listingRouter= require("./routes/listing(restructured).js"); //our listing routes are defined here
const reviewRouter= require("./routes/review(restructured).js"); //our review routes are defined here
const userRouter= require("./routes/user(restructured).js"); //our listing routes are defined here
const bookingRouter = require("./routes/booking(restructured).js");
const cartRouter = require("./routes/cart");
const wishlistRouter = require("./routes/wishlist"); 
const paymentRouter = require('./routes/payment');
const adminRoutes = require("./routes/admin");

const listingsController = require("./controllers/listing_ctrl");

const port = process.env.PORT || 8080;



app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({extended:true}));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));
app.use(express.json());


app.locals.formatINR = function (amount) {
  return amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0
  });
};



const dbUrl= process.env.ATLASDB_URL;

main()
.then(()=>{
       console.log("connected to DB");
})
.catch(err=>{
       console.log(err);
});

async function main(){
await mongoose.connect(dbUrl);
};


const store= MongoStore.create({
       mongoUrl:dbUrl,
       crypto: {
              secret: process.env.SECRET
       },
       touchAfter: 24 * 3600 // in seconds,= 24hr x 3600sec
})

store.on("error", ()=>{
       console.log("ERROR IN MONGO SESSION", err);
});

const sessionOption={
       store,
       secret: process.env.SECRET,
       resave: false,
       saveUninitialized: true
};

// app.get("/", (req, res)=>{
//        res.send("In the root path");
// });


app.use(session(sessionOption));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));


// use static serialize and deserialize of model for passport session support
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());


app.use(sessionSync);

// ✅ Add this middleware here
app.use((req, res, next) => {
  res.locals.currentUser = req.user || null;
  next();
});
       
// app.get("/demouser", async (req,res)=>{
//        let fakeUser= new User({
//               email:"abc@gmail.com",
//               username: "fakeuser1"
//        });
//        let registeredUser= await User.register(fakeUser, "helloJS"); //"helloJS" is the password of this user
//        res.send(registeredUser);
// })

app.get('/auth/check', (req, res) => {
  res.json({ loggedIn: req.isAuthenticated() });
});



// ✅ Home page shows listings directly
app.get("/", listingsController.index);

// app.get("/listings", (req, res) => {
//   res.redirect("/");
// });


app.use("/listings", listingRouter); //  "listingRouter" is defined upper
app.use("/listings/:id/reviews", reviewRouter);  //"reviewrouter" is defined upper
app.use("/", userRouter);
app.use(bookingRouter);
app.use( cartRouter); 
app.use("/", wishlistRouter);
app.use('/payment', paymentRouter);
app.use("/admin", adminRoutes);


//--***this is required to handle error for unmatched routes, i just desabled for for getting errors, i will fix it later--- 
// app.all("*",(req, res, next)=>{
//        next(new ExpressError(404, "Page Not Found!!"));
// });



// app.get("/testListing", async (req, res)=>{
//        let sampleListing= new Listing({
//               Title: "Hotel Window",
//               Description: "Nearby sea beach",
//               Price: 5000,
//               Location:"Goa",
//               Country: "India"
//        });
//        await sampleListing.save();
//        console.log(" Sample listing has been saved");
//        res.send("successful testListing");
// })


app.use((err, req, res, next)=>{
       let {statusCode=500, message="something Went Wrong!"}= err;
       res.status(statusCode).render("error.ejs", {message});
       //   res.status(statusCode).send(message);
});
     

app.listen(port, () => {
  console.log(`App is listening on port ${port}`);
});